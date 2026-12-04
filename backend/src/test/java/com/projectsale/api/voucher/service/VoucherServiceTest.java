package com.projectsale.api.voucher.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import com.projectsale.api.cart.redis.GuestCartData;
import com.projectsale.api.cart.redis.GuestCartData.GuestCartItem;
import com.projectsale.api.cart.redis.GuestCartRedisRepository;
import com.projectsale.api.cart.service.CartPromotionEvaluator;
import com.projectsale.api.promotion.mapper.PromotionMapper;
import com.projectsale.api.voucher.dto.VoucherResponse;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@DataJpaTest(properties = {
    "spring.flyway.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({VoucherService.class, PromotionMapper.class, CartPromotionEvaluator.class})
@Testcontainers
class VoucherServiceTest {

  private static final UUID SALE10_ID = UUID.fromString("eeeeeeee-eeee-4eee-8eee-000000000001");
  private static final UUID WELCOME100_ID = UUID.fromString("eeeeeeee-eeee-4eee-8eee-000000000002");
  private static final UUID GONG15_ID = UUID.fromString("eeeeeeee-eeee-4eee-8eee-000000000003");
  private static final UUID VIP200_ID = UUID.fromString("eeeeeeee-eeee-4eee-8eee-000000000004");
  private static final String GUEST_TOKEN = "550e8400-e29b-41d4-a716-446655440000";

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_voucher_service_test")
          .withUsername("test")
          .withPassword("test");

  @DynamicPropertySource
  static void configureDatasource(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
    registry.add("spring.datasource.username", MYSQL::getUsername);
    registry.add("spring.datasource.password", MYSQL::getPassword);
  }

  @Autowired
  private VoucherService voucherService;

  @Autowired
  private JdbcTemplate jdbcTemplate;

  @Autowired
  private EntityManager entityManager;

  @MockitoBean
  private GuestCartRedisRepository guestCartRedisRepository;

  @Test
  void listPublicExcludesPrivateDeletedExpiredScheduledAndExhaustedAndTracksSavedState() {
    Instant now = Instant.now();
    insertPromo("EXP_PUB", "AMOUNT", 50000, null, 0, null, null,
        now.minus(10, ChronoUnit.DAYS), now.minus(1, ChronoUnit.DAYS), "ACTIVE", "PUBLIC", null);
    insertPromo("SCH_PUB", "AMOUNT", 50000, null, 0, null, null,
        now.plus(2, ChronoUnit.DAYS), now.plus(10, ChronoUnit.DAYS), "ACTIVE", "PUBLIC", null);
    insertPromo("EXH_PUB", "AMOUNT", 50000, null, 0, 1, 1,
        now.minus(1, ChronoUnit.DAYS), now.plus(10, ChronoUnit.DAYS), "ACTIVE", "PUBLIC", null);
    insertPromo("DEL_PUB", "AMOUNT", 50000, null, 0, null, null,
        now.minus(1, ChronoUnit.DAYS), now.plus(10, ChronoUnit.DAYS), "INACTIVE", "PUBLIC", now);
    entityManager.flush();

    List<VoucherResponse.Card> anonCards = voucherService.listPublic(null);

    assertThat(anonCards)
        .extracting(VoucherResponse.Card::code)
        .contains("SALE10", "WELCOME100", "GONG15")
        .doesNotContain("VIP200", "EXP_PUB", "SCH_PUB", "EXH_PUB", "DEL_PUB");
    assertThat(anonCards).allSatisfy(card -> assertThat(card.saved()).isFalse());

    UUID memberPublicId = insertUser();
    voucherService.save(memberPublicId, SALE10_ID);
    entityManager.flush();

    List<VoucherResponse.Card> memberCards = voucherService.listPublic(memberPublicId);
    assertThat(memberCards)
        .filteredOn(card -> "SALE10".equals(card.code()))
        .singleElement()
        .satisfies(card -> assertThat(card.saved()).isTrue());
    assertThat(memberCards)
        .filteredOn(card -> "WELCOME100".equals(card.code()))
        .singleElement()
        .satisfies(card -> assertThat(card.saved()).isFalse());
  }

  @Test
  void evaluateEligibleAppliesR4AndR6AndSortsAndNeverLeaksPrivateVouchers() {
    when(guestCartRedisRepository.validateOptionalToken("bad-token"))
        .thenThrow(new AppException(ErrorCode.INVALID_CART_TOKEN));
    assertThatThrownBy(() -> voucherService.evaluateEligible(null, "bad-token"))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.INVALID_CART_TOKEN));

    when(guestCartRedisRepository.validateOptionalToken(null)).thenReturn(null);
    VoucherResponse.EligibilityResult emptyAnon = voucherService.evaluateEligible(null, null);
    assertThat(emptyAnon.subtotal()).isZero();
    assertThat(emptyAnon.appliedCode()).isNull();
    assertThat(emptyAnon.eligible()).isEmpty();
    assertThat(emptyAnon.ineligible())
        .extracting(VoucherResponse.EligibilityItem::code)
        .contains("SALE10", "WELCOME100", "GONG15")
        .doesNotContain("VIP200");
    assertThat(emptyAnon.ineligible())
        .allSatisfy(item -> assertThat(item.ineligibleReason()).isEqualTo("CART_EMPTY"));

    VariantSeed lensVariant = createTestVariantInCategory("trong-chong-anh-sang-xanh", 1_440_000L);

    when(guestCartRedisRepository.validateOptionalToken(GUEST_TOKEN)).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.of(
        new GuestCartData(null, Instant.now(),
            List.of(new GuestCartItem(UUID.randomUUID(), lensVariant.variantPublicId(), 2, Instant.now())))));

    VoucherResponse.EligibilityResult guestResult = voucherService.evaluateEligible(null, GUEST_TOKEN);
    assertThat(guestResult.subtotal()).isEqualTo(2_880_000L);
    assertThat(guestResult.eligible())
        .extracting(VoucherResponse.EligibilityItem::code)
        .containsExactly("WELCOME100");
    assertThat(guestResult.ineligible())
        .filteredOn(item -> "SALE10".equals(item.code()) || "GONG15".equals(item.code()))
        .hasSize(2)
        .allSatisfy(item -> assertThat(item.ineligibleReason()).isEqualTo("LOGIN_REQUIRED"));
    assertThat(guestResult.ineligible())
        .extracting(VoucherResponse.EligibilityItem::code)
        .doesNotContain("VIP200");

    UUID memberPublicId = insertUser();
    Long memberId = jdbcTemplate.queryForObject(
        "SELECT id FROM users WHERE public_id = ?", Long.class, memberPublicId.toString());
    Long cartId = insertCart(memberId, null);
    insertCartItem(cartId, lensVariant.variantId(), 2);
    entityManager.flush();
    entityManager.clear();

    VoucherResponse.EligibilityResult memberResult =
        voucherService.evaluateEligible(memberPublicId, GUEST_TOKEN);
    assertThat(memberResult.subtotal()).isEqualTo(2_880_000L);
    assertThat(memberResult.eligible())
        .extracting(VoucherResponse.EligibilityItem::code)
        .containsExactly("SALE10", "WELCOME100");
    assertThat(memberResult.eligible().get(0).estimatedDiscount()).isEqualTo(200_000L);
    assertThat(memberResult.eligible().get(1).estimatedDiscount()).isEqualTo(100_000L);
    assertThat(memberResult.ineligible())
        .filteredOn(item -> "GONG15".equals(item.code()))
        .singleElement()
        .satisfies(item -> {
          assertThat(item.ineligibleReason()).isEqualTo("SCOPE_NOT_MET");
          assertThat(item.missingAmount()).isNull();
        });
    assertThat(memberResult.eligible())
        .extracting(VoucherResponse.EligibilityItem::code)
        .doesNotContain("VIP200");
    assertThat(memberResult.ineligible())
        .extracting(VoucherResponse.EligibilityItem::code)
        .doesNotContain("VIP200");

    VariantSeed smallVariant = createTestVariantInCategory("trong-chong-anh-sang-xanh", 300_000L);
    jdbcTemplate.update("DELETE FROM cart_items WHERE cart_id = ?", cartId);
    insertCartItem(cartId, smallVariant.variantId(), 1);
    Long sale10DbId = jdbcTemplate.queryForObject(
        "SELECT id FROM promotions WHERE code = 'SALE10'", Long.class);
    Long orderId = insertOrder(memberId, sale10DbId);
    insertUsage(sale10DbId, memberId, orderId, "USED");
    entityManager.flush();
    entityManager.clear();

    VoucherResponse.EligibilityResult smallMemberResult =
        voucherService.evaluateEligible(memberPublicId, null);
    assertThat(smallMemberResult.subtotal()).isEqualTo(300_000L);
    assertThat(smallMemberResult.ineligible())
        .filteredOn(item -> "SALE10".equals(item.code()))
        .singleElement()
        .satisfies(item -> assertThat(item.ineligibleReason()).isEqualTo("USER_LIMIT_REACHED"));
    assertThat(smallMemberResult.ineligible())
        .filteredOn(item -> "GONG15".equals(item.code()))
        .singleElement()
        .satisfies(item -> assertThat(item.ineligibleReason()).isEqualTo("SCOPE_NOT_MET"));

    UUID min500Id = insertPromo("MIN500TEST", "AMOUNT", 50000, null, 500000L, 100, null,
        Instant.now().minus(1, ChronoUnit.DAYS), Instant.now().plus(5, ChronoUnit.DAYS),
        "ACTIVE", "PUBLIC", null);
    entityManager.flush();
    entityManager.clear();
    assertThat(min500Id).isNotNull();

    VoucherResponse.EligibilityResult missingAmountResult =
        voucherService.evaluateEligible(memberPublicId, null);
    assertThat(missingAmountResult.ineligible())
        .filteredOn(item -> "MIN500TEST".equals(item.code()))
        .singleElement()
        .satisfies(item -> {
          assertThat(item.ineligibleReason()).isEqualTo("MIN_ORDER_NOT_MET");
          assertThat(item.missingAmount()).isEqualTo(200_000L);
        });
  }

  @Test
  void saveGetWalletAndUnsaveEnforceR5OrderIdempotencyAndWalletStatus() {
    UUID memberPublicId = insertUser();
    Long memberId = jdbcTemplate.queryForObject(
        "SELECT id FROM users WHERE public_id = ?", Long.class, memberPublicId.toString());
    Instant now = Instant.now();

    assertThatThrownBy(() -> voucherService.save(memberPublicId, VIP200_ID))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_FOUND);
          assertThat(ex.getMessage()).isEqualTo("Mã giảm giá không tồn tại");
        });

    assertThatThrownBy(() -> voucherService.save(memberPublicId, UUID.randomUUID()))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_FOUND));

    UUID inactiveScheduled = insertPromo("INACT_FUT", "AMOUNT", 50000, null, 0, null, null,
        now.plus(3, ChronoUnit.DAYS), now.plus(10, ChronoUnit.DAYS), "INACTIVE", "PUBLIC", null);
    UUID notStarted = insertPromo("NOT_START", "AMOUNT", 50000, null, 0, null, null,
        now.plus(3, ChronoUnit.DAYS), now.plus(10, ChronoUnit.DAYS), "ACTIVE", "PUBLIC", null);
    UUID expired = insertPromo("EXPIRED_SAV", "AMOUNT", 50000, null, 0, null, null,
        now.minus(10, ChronoUnit.DAYS), now.minus(2, ChronoUnit.DAYS), "ACTIVE", "PUBLIC", null);
    UUID exhausted = insertPromo("EXHAUST_SAV", "AMOUNT", 50000, null, 0, 1, 1,
        now.minus(2, ChronoUnit.DAYS), now.plus(10, ChronoUnit.DAYS), "ACTIVE", "PUBLIC", null);
    UUID expiringSoon = insertPromo("SOON48H", "AMOUNT", 50000, null, 0, 10, 1,
        now.minus(1, ChronoUnit.DAYS), now.plus(24, ChronoUnit.HOURS), "ACTIVE", "PUBLIC", null);
    entityManager.flush();

    assertThatThrownBy(() -> voucherService.save(memberPublicId, inactiveScheduled))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_INACTIVE));
    assertThatThrownBy(() -> voucherService.save(memberPublicId, notStarted))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_STARTED));
    assertThatThrownBy(() -> voucherService.save(memberPublicId, expired))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_EXPIRED));
    assertThatThrownBy(() -> voucherService.save(memberPublicId, exhausted))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_USAGE_LIMIT_REACHED));

    VoucherResponse.WalletItem firstSave = voucherService.save(memberPublicId, SALE10_ID);
    VoucherResponse.WalletItem secondSave = voucherService.save(memberPublicId, SALE10_ID);
    voucherService.save(memberPublicId, expiringSoon);
    entityManager.flush();

    assertThat(firstSave.saved()).isTrue();
    assertThat(firstSave.walletStatus()).isEqualTo("USABLE");
    assertThat(firstSave.expiringSoon()).isFalse();
    assertThat(firstSave.remainingUserUses()).isEqualTo(1);
    assertThat(secondSave.code()).isEqualTo("SALE10");

    Integer savedRows = jdbcTemplate.queryForObject("""
        SELECT COUNT(*) FROM user_vouchers uv
        JOIN promotions p ON p.id = uv.promotion_id
        WHERE uv.user_id = ? AND p.public_id = ?
        """, Integer.class, memberId, SALE10_ID.toString());
    assertThat(savedRows).isEqualTo(1);

    List<VoucherResponse.WalletItem> wallet = voucherService.getWallet(memberPublicId);
    assertThat(wallet).hasSize(2);
    assertThat(wallet)
        .filteredOn(w -> "SOON48H".equals(w.code()))
        .singleElement()
        .satisfies(w -> {
          assertThat(w.walletStatus()).isEqualTo("USABLE");
          assertThat(w.expiringSoon()).isTrue();
        });

    voucherService.unsave(memberPublicId, SALE10_ID);
    voucherService.unsave(memberPublicId, SALE10_ID);
    entityManager.flush();

    assertThat(voucherService.getWallet(memberPublicId))
        .extracting(VoucherResponse.WalletItem::code)
        .doesNotContain("SALE10");
  }

  private record VariantSeed(Long variantId, UUID variantPublicId) {}

  private VariantSeed createTestVariantInCategory(String categorySlug, long price) {
    Long categoryId = jdbcTemplate.queryForObject(
        "SELECT id FROM categories WHERE slug = ?", Long.class, categorySlug);
    Long brandId = jdbcTemplate.queryForObject(
        "SELECT id FROM brands WHERE status = 'ACTIVE' LIMIT 1", Long.class);
    String suffix = UUID.randomUUID().toString().substring(0, 8);
    jdbcTemplate.update("""
        INSERT INTO products (public_id, category_id, brand_id, name, slug, min_price, status)
        VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')
        """, UUID.randomUUID().toString(), categoryId, brandId, "Test Glass " + suffix, "test-glass-" + suffix, price);
    Long productId = jdbcTemplate.queryForObject(
        "SELECT id FROM products WHERE slug = ?", Long.class, "test-glass-" + suffix);
    UUID variantPublicId = UUID.randomUUID();
    jdbcTemplate.update("""
        INSERT INTO product_variants (public_id, product_id, sku, price, stock_qty, version)
        VALUES (?, ?, ?, ?, 20, 0)
        """, variantPublicId.toString(), productId, "SKU-" + suffix, price);
    Long variantId = jdbcTemplate.queryForObject(
        "SELECT id FROM product_variants WHERE public_id = ?", Long.class, variantPublicId.toString());
    return new VariantSeed(variantId, variantPublicId);
  }

  private UUID insertPromo(
      String code,
      String type,
      long value,
      Long maxDiscount,
      long minValue,
      Integer usageLimit,
      Integer perUserLimit,
      Instant startAt,
      Instant endAt,
      String status,
      String visibility,
      Instant deletedAt) {
    UUID publicId = UUID.randomUUID();
    jdbcTemplate.update("""
        INSERT INTO promotions
          (public_id, code, name, type, value, max_discount, min_value, usage_limit, used_count, per_user_limit,
           start_at, end_at, status, scope_type, visibility, version, deleted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'ALL', ?, 0, ?)
        """,
        publicId.toString(),
        code,
        code,
        type,
        value,
        maxDiscount,
        minValue,
        usageLimit,
        perUserLimit,
        java.sql.Timestamp.from(startAt),
        java.sql.Timestamp.from(endAt),
        status,
        visibility,
        deletedAt != null ? java.sql.Timestamp.from(deletedAt) : null);
    return publicId;
  }

  private UUID insertUser() {
    UUID publicId = UUID.randomUUID();
    String email = "voucher-" + publicId + "@example.com";
    jdbcTemplate.update("""
        INSERT INTO users (public_id, email, password_hash, full_name, role, provider, status)
        VALUES (?, ?, 'hash', 'Voucher Tester', 'USER', 'LOCAL', 'ACTIVE')
        """, publicId.toString(), email);
    return publicId;
  }

  private Long insertCart(Long userId, Long appliedPromotionId) {
    UUID publicId = UUID.randomUUID();
    jdbcTemplate.update("""
        INSERT INTO carts (public_id, user_id, applied_promotion_id, created_at, updated_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6))
        """, publicId.toString(), userId, appliedPromotionId);
    return jdbcTemplate.queryForObject(
        "SELECT id FROM carts WHERE public_id = ?", Long.class, publicId.toString());
  }

  private void insertCartItem(Long cartId, Long variantId, int quantity) {
    jdbcTemplate.update("""
        INSERT INTO cart_items (public_id, cart_id, variant_id, quantity)
        VALUES (?, ?, ?, ?)
        """, UUID.randomUUID().toString(), cartId, variantId, quantity);
  }

  private Long insertOrder(Long userId, Long promotionId) {
    String orderCode = "ORD-" + UUID.randomUUID().toString().substring(0, 12);
    jdbcTemplate.update("""
        INSERT INTO orders
          (public_id, user_id, order_code, promotion_id, subtotal, discount_amount, shipping_fee, total, shipping_address, status)
        VALUES (?, ?, ?, ?, 1000000, 100000, 0, 900000, '123 Đường Test', 'COMPLETED')
        """, UUID.randomUUID().toString(), userId, orderCode, promotionId);
    return jdbcTemplate.queryForObject(
        "SELECT id FROM orders WHERE order_code = ?", Long.class, orderCode);
  }

  private void insertUsage(Long promotionId, Long userId, Long orderId, String status) {
    jdbcTemplate.update("""
        INSERT INTO promotion_usages (public_id, promotion_id, user_id, order_id, discount_amount, status)
        VALUES (?, ?, ?, ?, 100000, ?)
        """, UUID.randomUUID().toString(), promotionId, userId, orderId, status);
  }
}
