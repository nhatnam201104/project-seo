package com.projectsale.api.promotion.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.projectsale.api.promotion.dto.PromotionRequest;
import com.projectsale.api.promotion.dto.PromotionResponse;
import com.projectsale.api.promotion.mapper.PromotionMapper;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.enums.PromotionEffectiveStatusEnum;
import com.projectsale.enums.PromotionScopeTypeEnum;
import com.projectsale.enums.PromotionTargetTypeEnum;
import com.projectsale.enums.PromotionTypeEnum;
import com.projectsale.enums.PromotionVisibilityEnum;
import com.projectsale.enums.StatusEnum;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@DataJpaTest(properties = {
    "spring.flyway.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({PromotionService.class, PromotionMapper.class})
@Testcontainers
class PromotionServiceTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_promotion_service_test")
          .withUsername("test")
          .withPassword("test");

  @DynamicPropertySource
  static void configureDatasource(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
    registry.add("spring.datasource.username", MYSQL::getUsername);
    registry.add("spring.datasource.password", MYSQL::getPassword);
  }

  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private PromotionService promotionService;

  @Autowired
  private JdbcTemplate jdbcTemplate;

  @Autowired
  private EntityManager entityManager;

  @Test
  void createNormalizesCodeResolvesCategoryTargetAndComputesEffectiveStatus() {
    UUID gongKinhId = UUID.fromString(jdbcTemplate.queryForObject(
        "SELECT public_id FROM categories WHERE slug = 'gong-kinh'", String.class));
    Instant now = Instant.now();

    PromotionRequest.SavePromotion request = saveRequest(
        " titan15 ",
        "Ưu đãi gọng Titan",
        "Giảm 15% cho danh mục gọng kính",
        PromotionTypeEnum.PERCENT,
        new BigDecimal("15"),
        200000L,
        500000L,
        100,
        1,
        now.minus(1, ChronoUnit.DAYS),
        now.plus(7, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.CATEGORY,
        List.of(gongKinhId),
        null);

    PromotionResponse.Detail created = promotionService.create(request);

    assertThat(created.code()).isEqualTo("TITAN15");
    assertThat(created.effectiveStatus()).isEqualTo(PromotionEffectiveStatusEnum.ACTIVE);
    assertThat(created.version()).isZero();
    assertThat(created.targetCount()).isEqualTo(1);
    assertThat(created.targets()).singleElement().satisfies(target -> {
      assertThat(target.id()).isEqualTo(gongKinhId);
      assertThat(target.type()).isEqualTo(PromotionTargetTypeEnum.CATEGORY);
      assertThat(target.slug()).isEqualTo("gong-kinh");
      assertThat(target.name()).isNotBlank();
    });

    PromotionResponse.Detail scheduled = promotionService.create(saveRequest(
        "NEXTWEEK20",
        "Sắp diễn ra",
        null,
        PromotionTypeEnum.PERCENT,
        new BigDecimal("20"),
        100000L,
        0L,
        50,
        1,
        now.plus(2, ChronoUnit.DAYS),
        now.plus(10, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null));
    assertThat(scheduled.effectiveStatus()).isEqualTo(PromotionEffectiveStatusEnum.SCHEDULED);

    PromotionResponse.Detail expired = promotionService.create(saveRequest(
        "OLD10",
        "Đã hết hạn",
        null,
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("50000"),
        null,
        0L,
        null,
        null,
        now.minus(10, ChronoUnit.DAYS),
        now.minus(2, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PRIVATE,
        PromotionScopeTypeEnum.ALL,
        null,
        null));
    assertThat(expired.effectiveStatus()).isEqualTo(PromotionEffectiveStatusEnum.EXPIRED);
  }

  @Test
  void createRejectsDuplicateCodeInvalidBusinessConstraintsAndMissingTargetsAtomically() {
    Instant now = Instant.now();
    Instant start = now.minus(1, ChronoUnit.DAYS);
    Instant end = now.plus(5, ChronoUnit.DAYS);

    assertThatThrownBy(() -> promotionService.create(saveRequest(
        "sale10",
        "Trùng mã",
        null,
        PromotionTypeEnum.PERCENT,
        BigDecimal.TEN,
        100000L,
        0L,
        10,
        1,
        start,
        end,
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null)))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_CODE_CONFLICT);
          assertThat(ex.getMessage()).isEqualTo("Mã voucher đã tồn tại");
        });

    UUID randomBrand = UUID.fromString(jdbcTemplate.queryForObject(
        "SELECT public_id FROM brands LIMIT 1", String.class));

    List<PromotionRequest.SavePromotion> invalidPayloads = List.of(
        saveRequest("BADTIME", "Bad", null, PromotionTypeEnum.PERCENT, BigDecimal.TEN, 100000L, 0L,
            10, 1, end, start, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(), null),
        saveRequest("OVER100", "Bad", null, PromotionTypeEnum.PERCENT, new BigDecimal("150"),
            100000L, 0L, 10, 1, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(), null),
        saveRequest("ZEROMAX", "Bad", null, PromotionTypeEnum.PERCENT, BigDecimal.TEN, 0L, 0L,
            10, 1, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(), null),
        saveRequest("EMPTYBRAND", "Bad", null, PromotionTypeEnum.PERCENT, BigDecimal.TEN, 100000L, 0L,
            10, 1, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.BRAND, List.of(), null),
        saveRequest("ALLTARGETS", "Bad", null, PromotionTypeEnum.PERCENT, BigDecimal.TEN, 100000L, 0L,
            10, 1, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(randomBrand), null),
        saveRequest("AMOUNTMAX", "Bad", null, PromotionTypeEnum.AMOUNT, new BigDecimal("50000"),
            20000L, 0L, 10, 1, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(), null),
        saveRequest("PERUSERGT", "Bad", null, PromotionTypeEnum.PERCENT, BigDecimal.TEN, 100000L, 0L,
            5, 6, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(), null),
        saveRequest("ab", "Bad", null, PromotionTypeEnum.PERCENT, BigDecimal.TEN, 100000L, 0L,
            5, 1, start, end, StatusEnum.ACTIVE, PromotionVisibilityEnum.PUBLIC,
            PromotionScopeTypeEnum.ALL, List.of(), null));

    for (PromotionRequest.SavePromotion bad : invalidPayloads) {
      assertThatThrownBy(() -> promotionService.create(bad))
          .isInstanceOfSatisfying(AppException.class, ex -> {
            assertThat(ex.errorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR);
            assertThat(ex.getMessage()).isEqualTo("Dữ liệu không hợp lệ");
          });
    }

    assertThatThrownBy(() -> promotionService.create(saveRequest(
        "MISSINGPROD",
        "Missing target",
        null,
        PromotionTypeEnum.PERCENT,
        BigDecimal.TEN,
        100000L,
        0L,
        10,
        1,
        start,
        end,
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.PRODUCT,
        List.of(UUID.randomUUID()),
        null)))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_TARGET_NOT_FOUND);
          assertThat(ex.getMessage()).isEqualTo("Không tìm thấy đối tượng áp dụng của voucher");
        });

    Integer missingCount = jdbcTemplate.queryForObject(
        "SELECT COUNT(*) FROM promotions WHERE code = 'MISSINGPROD'", Integer.class);
    assertThat(missingCount).isZero();
  }

  @Test
  void updateEnforcesImmutableFieldsWhenUsedUsageLimitFloorAndOptimisticLock() {
    UUID sale10Id = UUID.fromString("eeeeeeee-eeee-4eee-8eee-000000000001");
    jdbcTemplate.update("UPDATE promotions SET used_count = 14 WHERE public_id = ?", sale10Id.toString());
    entityManager.flush();
    entityManager.clear();

    PromotionResponse.Detail current = promotionService.getById(sale10Id);

    assertThatThrownBy(() -> promotionService.update(sale10Id, saveRequest(
        "NEWCODE",
        current.name(),
        current.description(),
        current.type(),
        current.value(),
        current.maxDiscount(),
        current.minValue(),
        current.usageLimit(),
        current.perUserLimit(),
        current.startAt(),
        current.endAt(),
        current.status(),
        current.visibility(),
        current.scopeType(),
        List.of(),
        current.version())))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_IMMUTABLE_FIELD);
          assertThat(ex.getMessage())
              .isEqualTo("Không thể đổi mã hoặc loại giảm của voucher đã phát sinh lượt dùng");
        });

    assertThatThrownBy(() -> promotionService.update(sale10Id, saveRequest(
        current.code(),
        current.name(),
        current.description(),
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("50000"),
        null,
        current.minValue(),
        current.usageLimit(),
        current.perUserLimit(),
        current.startAt(),
        current.endAt(),
        current.status(),
        current.visibility(),
        current.scopeType(),
        List.of(),
        current.version())))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_IMMUTABLE_FIELD);
          assertThat(ex.getMessage())
              .isEqualTo("Không thể đổi mã hoặc loại giảm của voucher đã phát sinh lượt dùng");
        });

    assertThatThrownBy(() -> promotionService.update(sale10Id, saveRequest(
        current.code(),
        current.name(),
        current.description(),
        current.type(),
        current.value(),
        current.maxDiscount(),
        current.minValue(),
        10,
        current.perUserLimit(),
        current.startAt(),
        current.endAt(),
        current.status(),
        current.visibility(),
        current.scopeType(),
        List.of(),
        current.version())))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_USAGE_LIMIT_BELOW_USED);
          assertThat(ex.getMessage())
              .isEqualTo("Tổng lượt dùng không được nhỏ hơn số lượt đã dùng");
        });

    PromotionResponse.Detail updated = promotionService.update(sale10Id, saveRequest(
        current.code(),
        "Ưu đãi VIP cập nhật",
        current.description(),
        current.type(),
        current.value(),
        current.maxDiscount(),
        current.minValue(),
        600,
        current.perUserLimit(),
        current.startAt(),
        current.endAt().plus(2, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PRIVATE,
        current.scopeType(),
        List.of(),
        current.version()));
    entityManager.flush();

    assertThat(updated.name()).isEqualTo("Ưu đãi VIP cập nhật");
    assertThat(updated.visibility()).isEqualTo(PromotionVisibilityEnum.PRIVATE);
    assertThat(updated.version()).isEqualTo(current.version() + 1);

    assertThatThrownBy(() -> promotionService.update(sale10Id, saveRequest(
        current.code(),
        "Stale update",
        current.description(),
        current.type(),
        current.value(),
        current.maxDiscount(),
        current.minValue(),
        600,
        current.perUserLimit(),
        current.startAt(),
        current.endAt(),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        current.scopeType(),
        List.of(),
        current.version())))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_VERSION_CONFLICT);
          assertThat(ex.getMessage())
              .isEqualTo("Voucher đã được cập nhật bởi người khác, vui lòng tải lại");
        });

    PromotionResponse.Detail toggled =
        promotionService.updateStatus(sale10Id, new PromotionRequest.UpdateStatus(StatusEnum.INACTIVE));
    assertThat(toggled.status()).isEqualTo(StatusEnum.INACTIVE);
    assertThat(toggled.effectiveStatus()).isEqualTo(PromotionEffectiveStatusEnum.INACTIVE);
  }

  @Test
  void deleteSoftDeletesUnusedOrCompletedAndBlocksProcessingOrdersAndDeletedCodeRemainsReserved() {
    Instant now = Instant.now();
    PromotionResponse.Detail unused = promotionService.create(saveRequest(
        "DELFREE",
        "Xóa được",
        null,
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("50000"),
        null,
        0L,
        10,
        1,
        now.minus(1, ChronoUnit.DAYS),
        now.plus(5, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null));
    entityManager.flush();

    promotionService.delete(unused.id());
    entityManager.flush();
    entityManager.clear();

    assertThatThrownBy(() -> promotionService.getById(unused.id()))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_FOUND));

    Page<PromotionResponse.Item> afterDeleteList =
        promotionService.list("DELFREE", null, null, null, null, 0, 20);
    assertThat(afterDeleteList.getContent()).isEmpty();

    assertThatThrownBy(() -> promotionService.create(saveRequest(
        "delfree",
        "Tái tạo mã đã xóa",
        null,
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("50000"),
        null,
        0L,
        10,
        1,
        now.minus(1, ChronoUnit.DAYS),
        now.plus(5, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null)))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_CODE_CONFLICT));

    Long userId = insertTestUser();
    PromotionResponse.Detail attachedPending = promotionService.create(saveRequest(
        "LOCKORDER",
        "Đơn đang xử lý",
        null,
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("50000"),
        null,
        0L,
        10,
        1,
        now.minus(1, ChronoUnit.DAYS),
        now.plus(5, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null));
    entityManager.flush();

    Long promoDbId = jdbcTemplate.queryForObject(
        "SELECT id FROM promotions WHERE public_id = ?", Long.class, attachedPending.id().toString());
    insertTestOrder(userId, promoDbId, "PENDING");
    entityManager.clear();

    assertThatThrownBy(() -> promotionService.delete(attachedPending.id()))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_IN_USE);
          assertThat(ex.getMessage())
              .isEqualTo("Không thể xóa voucher đang gắn với đơn hàng đang xử lý");
        });

    PromotionResponse.Detail attachedCompleted = promotionService.create(saveRequest(
        "DONEORDER",
        "Đơn đã hoàn tất",
        null,
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("50000"),
        null,
        0L,
        10,
        1,
        now.minus(1, ChronoUnit.DAYS),
        now.plus(5, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null));
    entityManager.flush();

    Long completedPromoId = jdbcTemplate.queryForObject(
        "SELECT id FROM promotions WHERE public_id = ?", Long.class, attachedCompleted.id().toString());
    insertTestOrder(userId, completedPromoId, "COMPLETED");
    entityManager.clear();

    promotionService.delete(attachedCompleted.id());
    entityManager.flush();
    assertThatThrownBy(() -> promotionService.getById(attachedCompleted.id()))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_FOUND));
  }

  @Test
  void listFiltersByQueryEffectiveStatusTypeVisibilityAndRejectsInvalidFilterEnum() {
    Instant now = Instant.now();
    promotionService.create(saveRequest(
        "SALE_FUTURE",
        "Sale tương lai",
        null,
        PromotionTypeEnum.PERCENT,
        new BigDecimal("12"),
        150000L,
        0L,
        100,
        1,
        now.plus(3, ChronoUnit.DAYS),
        now.plus(10, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PUBLIC,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null));
    promotionService.create(saveRequest(
        "SALE_PRIV",
        "Sale bí mật",
        null,
        PromotionTypeEnum.PERCENT,
        new BigDecimal("12"),
        150000L,
        0L,
        100,
        1,
        now.plus(3, ChronoUnit.DAYS),
        now.plus(10, ChronoUnit.DAYS),
        StatusEnum.ACTIVE,
        PromotionVisibilityEnum.PRIVATE,
        PromotionScopeTypeEnum.ALL,
        List.of(),
        null));
    entityManager.flush();

    Page<PromotionResponse.Item> matched = promotionService.list(
        "sale", "SCHEDULED", "PERCENT", "PUBLIC", "created_at,desc", 0, 20);
    assertThat(matched.getContent())
        .extracting(PromotionResponse.Item::code)
        .containsExactly("SALE_FUTURE");

    assertThatThrownBy(() -> promotionService.list(
        null, "FOO", null, null, null, 0, 20))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR));
  }

  private Long insertTestUser() {
    String email = "promo-test-" + UUID.randomUUID() + "@example.com";
    jdbcTemplate.update("""
        INSERT INTO users (public_id, email, password_hash, full_name, role, provider, status)
        VALUES (?, ?, 'hash', 'Promo User', 'USER', 'LOCAL', 'ACTIVE')
        """, UUID.randomUUID().toString(), email);
    return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
  }

  private void insertTestOrder(Long userId, Long promotionId, String status) {
    jdbcTemplate.update("""
        INSERT INTO orders
          (public_id, user_id, order_code, promotion_id, subtotal, discount_amount, shipping_fee, total, shipping_address, status)
        VALUES (?, ?, ?, ?, 1000000, 50000, 0, 950000, '123 Đường Test', ?)
        """,
        UUID.randomUUID().toString(),
        userId,
        "ORD-" + UUID.randomUUID().toString().substring(0, 8),
        promotionId,
        status);
  }

  private static PromotionRequest.SavePromotion saveRequest(
      String code,
      String name,
      String description,
      PromotionTypeEnum type,
      BigDecimal value,
      Long maxDiscount,
      Long minValue,
      Integer usageLimit,
      Integer perUserLimit,
      Instant startAt,
      Instant endAt,
      StatusEnum status,
      PromotionVisibilityEnum visibility,
      PromotionScopeTypeEnum scopeType,
      List<UUID> targetIds,
      Integer version) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("code", code);
    body.put("name", name);
    body.put("description", description);
    body.put("type", type);
    body.put("value", value);
    body.put("max_discount", maxDiscount);
    body.put("min_value", minValue);
    body.put("usage_limit", usageLimit);
    body.put("per_user_limit", perUserLimit);
    body.put("start_at", startAt);
    body.put("end_at", endAt);
    body.put("status", status);
    body.put("visibility", visibility);
    body.put("scope_type", scopeType);
    body.put("target_ids", targetIds);
    body.put("version", version);
    return OBJECT_MAPPER.convertValue(body, PromotionRequest.SavePromotion.class);
  }
}
