package com.projectsale.api.cart.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.projectsale.api.cart.dto.CartRequest;
import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.api.cart.redis.GuestCartData;
import com.projectsale.api.cart.redis.GuestCartData.GuestCartItem;
import com.projectsale.api.cart.redis.GuestCartRedisRepository;
import com.projectsale.api.cart.service.CartService;
import com.projectsale.common.exception.RateLimitExceededException;
import com.projectsale.common.rateLimit.RateLimitAspect;
import com.projectsale.common.rateLimit.RedisRateLimiter;
import com.projectsale.common.web.ClientRequestResolver;
import com.projectsale.common.web.ProxyProperties;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.aop.aspectj.annotation.AspectJProxyFactory;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.RedisCallback;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
class CartRateLimitAndRedisIntegrationTest {

  private static final String SECRET = "k".repeat(48);
  private static final String SSR_IP = "10.0.0.5";

  @Container
  private static final GenericContainer<?> REDIS =
      new GenericContainer<>(DockerImageName.parse("redis:8.8.0-alpine"))
          .withExposedPorts(6379);

  private static LettuceConnectionFactory connectionFactory;
  private static StringRedisTemplate redisTemplate;

  private CartController controller;
  private GuestCartRedisRepository guestCartRedisRepository;

  @BeforeAll
  static void connectRedis() {
    connectionFactory = new LettuceConnectionFactory(REDIS.getHost(), REDIS.getMappedPort(6379));
    connectionFactory.afterPropertiesSet();
    connectionFactory.start();
    redisTemplate = new StringRedisTemplate(connectionFactory);
    redisTemplate.afterPropertiesSet();
  }

  @AfterAll
  static void disconnectRedis() {
    if (connectionFactory != null) {
      connectionFactory.destroy();
    }
  }

  @BeforeEach
  void setUp() {
    redisTemplate.execute((RedisCallback<Void>) connection -> {
      connection.serverCommands().flushDb();
      return null;
    });

    CartService cartService = mock(CartService.class);
    CartResponse.CartDetail emptyDetail = new CartResponse.CartDetail(
        null, null, "VND", List.of(), 0, 0, 0L, 0L, 0L, null, null, false, false, Instant.now());
    when(cartService.addItem(any(), any(), any())).thenReturn(emptyDetail);
    when(cartService.applyPromotion(any(), any(), any())).thenReturn(emptyDetail);
    when(cartService.mergeGuestCart(any(), any()))
        .thenReturn(new CartResponse.MergeResult(emptyDetail, 0, 0, 0));

    ClientRequestResolver resolver = new ClientRequestResolver(new ProxyProperties(SECRET));
    AspectJProxyFactory factory = new AspectJProxyFactory(new CartController(cartService));
    factory.setProxyTargetClass(true);
    factory.addAspect(new RateLimitAspect(new RedisRateLimiter(redisTemplate), resolver));
    controller = factory.getProxy();

    ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
    guestCartRedisRepository = new GuestCartRedisRepository(redisTemplate, objectMapper);
  }

  @AfterEach
  void cleanContexts() {
    RequestContextHolder.resetRequestAttributes();
    SecurityContextHolder.clearContext();
  }

  @Test
  void guestCartRedisRepositoryEnforcesFourteenDaySlidingTtlAndMinimalJsonOnRealRedis() {
    String token = guestCartRedisRepository.generateToken();
    assertThat(guestCartRedisRepository.findAndTouch(token)).isEmpty();
    assertThat(redisTemplate.hasKey(GuestCartRedisRepository.key(token))).isFalse();

    Instant now = Instant.parse("2026-12-01T10:30:00Z");
    GuestCartData payload = new GuestCartData(
        "SALE10",
        now,
        List.of(new GuestCartItem(UUID.randomUUID(), UUID.randomUUID(), 2, now)));
    guestCartRedisRepository.save(token, payload);

    String rawJson = redisTemplate.opsForValue().get(GuestCartRedisRepository.key(token));
    assertThat(rawJson)
        .contains("\"applied_promotion_code\":\"SALE10\"")
        .doesNotContain("\"price\"", "\"stock_qty\"");

    Long ttlSeconds = redisTemplate.getExpire(GuestCartRedisRepository.key(token), TimeUnit.SECONDS);
    assertThat(ttlSeconds).isBetween(1_209_500L, 1_209_600L);

    assertThat(guestCartRedisRepository.findAndTouch(token)).isPresent();
    guestCartRedisRepository.delete(token);
    assertThat(redisTemplate.hasKey(GuestCartRedisRepository.key(token))).isFalse();
  }

  @Test
  void addItemPromotionAndMergeEnforcePerIpRateLimitsOnRealRedis() {
    UUID variantId = UUID.randomUUID();
    bindClient("203.0.113.10");
    for (int i = 0; i < 30; i++) {
      controller.addItem(null, new CartRequest.AddItem(variantId, 1), currentRequest());
    }
    assertThatThrownBy(
        () -> controller.addItem(null, new CartRequest.AddItem(variantId, 1), currentRequest()))
        .isInstanceOfSatisfying(
            RateLimitExceededException.class,
            ex -> assertThat(ex.retryAfterSeconds()).isBetween(1L, 60L));

    bindClient("198.51.100.20");
    assertThatCode(
        () -> controller.addItem(null, new CartRequest.AddItem(variantId, 1), currentRequest()))
        .doesNotThrowAnyException();

    bindClient("203.0.113.10");
    for (int i = 0; i < 20; i++) {
      controller.applyPromotion(null, new CartRequest.ApplyPromotion("SALE10"), currentRequest());
    }
    assertThatThrownBy(
        () -> controller.applyPromotion(
            null, new CartRequest.ApplyPromotion("SALE10"), currentRequest()))
        .isInstanceOf(RateLimitExceededException.class);

    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            UUID.randomUUID(), null, List.of(new SimpleGrantedAuthority("ROLE_USER"))));
    for (int i = 0; i < 20; i++) {
      controller.mergeCart(null, null, currentRequest());
    }
    assertThatThrownBy(() -> controller.mergeCart(null, null, currentRequest()))
        .isInstanceOf(RateLimitExceededException.class);
  }

  private static void bindClient(String browserIp) {
    MockHttpServletRequest request = new MockHttpServletRequest();
    request.setRemoteAddr(SSR_IP);
    request.addHeader(ClientRequestResolver.PROXY_SECRET, SECRET);
    request.addHeader(ClientRequestResolver.FORWARDED_FOR, browserIp);
    RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
  }

  private static MockHttpServletRequest currentRequest() {
    return (MockHttpServletRequest) ((ServletRequestAttributes)
        RequestContextHolder.currentRequestAttributes()).getRequest();
  }
}
