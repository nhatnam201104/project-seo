package com.projectsale.api.cart.redis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.projectsale.api.cart.redis.GuestCartData.GuestCartItem;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

class GuestCartRedisRepositoryTest {

  private static final String VALID_TOKEN = "550e8400-e29b-41d4-a716-446655440000";

  private StringRedisTemplate redisTemplate;
  private ValueOperations<String, String> valueOperations;
  private ObjectMapper objectMapper;
  private GuestCartRedisRepository repository;

  @SuppressWarnings("unchecked")
  @BeforeEach
  void setUp() {
    redisTemplate = mock(StringRedisTemplate.class);
    valueOperations = mock(ValueOperations.class);
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
    repository = new GuestCartRedisRepository(redisTemplate, objectMapper);
  }

  @Test
  void validateOptionalTokenNormalizesValidUuidV4AndRejectsInvalidValues() {
    assertThat(repository.validateOptionalToken(null)).isNull();
    assertThat(repository.validateOptionalToken("   ")).isNull();
    assertThat(repository.validateOptionalToken("  " + VALID_TOKEN.toUpperCase() + "  "))
        .isEqualTo(VALID_TOKEN);

    assertThatThrownBy(() -> repository.validateOptionalToken("invalid-token"))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.INVALID_CART_TOKEN));

    assertThatThrownBy(() -> repository.validateOptionalToken("550e8400-e29b-11d4-a716-446655440000"))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.INVALID_CART_TOKEN));
  }

  @Test
  void findAndTouchReturnsEmptyWithoutCreatingKeyOrCallingExpireWhenAbsent() {
    when(valueOperations.get(GuestCartRedisRepository.key(VALID_TOKEN))).thenReturn(null);

    Optional<GuestCartData> result = repository.findAndTouch(VALID_TOKEN);

    assertThat(result).isEmpty();
    verify(redisTemplate, never()).expire(any(), any(Duration.class));
    verify(valueOperations, never()).set(any(), any(), any(Duration.class));
  }

  @Test
  void findAndTouchRefreshesFourteenDaySlidingTtlAndDeserializesPayload() throws Exception {
    UUID itemId = UUID.randomUUID();
    UUID variantId = UUID.randomUUID();
    Instant now = Instant.parse("2026-12-01T10:30:00Z");
    GuestCartData stored = new GuestCartData(
        "SALE10", now, List.of(new GuestCartItem(itemId, variantId, 2, now)));
    String json = objectMapper.writeValueAsString(stored);
    String redisKey = GuestCartRedisRepository.key(VALID_TOKEN);
    when(valueOperations.get(redisKey)).thenReturn(json);

    Optional<GuestCartData> loaded = repository.findAndTouch(VALID_TOKEN);

    assertThat(loaded).isPresent();
    assertThat(loaded.get().appliedPromotionCode()).isEqualTo("SALE10");
    assertThat(loaded.get().items()).hasSize(1);
    assertThat(loaded.get().items().get(0).variantId()).isEqualTo(variantId);
    assertThat(loaded.get().items().get(0).quantity()).isEqualTo(2);
    verify(redisTemplate).expire(redisKey, Duration.ofDays(14));
  }

  @Test
  void savePersistsMinimalPayloadWithoutCachingPriceOrStockWithFourteenDayTtl() {
    UUID itemId = UUID.randomUUID();
    UUID variantId = UUID.randomUUID();
    Instant now = Instant.parse("2026-12-01T10:35:00Z");
    GuestCartData data = new GuestCartData(
        "SALE10", now, List.of(new GuestCartItem(itemId, variantId, 3, now)));

    repository.save(VALID_TOKEN, data);

    ArgumentCaptor<String> payloadCaptor = ArgumentCaptor.forClass(String.class);
    verify(valueOperations)
        .set(eq("cart:guest:" + VALID_TOKEN), payloadCaptor.capture(), eq(Duration.ofDays(14)));
    String serialized = payloadCaptor.getValue();
    assertThat(serialized)
        .contains("\"item_id\"", "\"variant_id\"", "\"quantity\"", "\"applied_promotion_code\"")
        .doesNotContain("\"price\"", "\"unit_price\"", "\"stock_qty\"", "\"available_stock\"");
  }

  @Test
  void deleteRemovesGuestKeyAndMapsRedisFailureToRedisError() {
    repository.delete(VALID_TOKEN);
    verify(redisTemplate).delete("cart:guest:" + VALID_TOKEN);

    when(valueOperations.get("cart:guest:" + VALID_TOKEN))
        .thenThrow(new QueryTimeoutException("timeout"));
    assertThatThrownBy(() -> repository.findAndTouch(VALID_TOKEN))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.REDIS_ERROR));
  }
}
