package com.projectsale.api.promotion.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.PromotionUsage;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@DataJpaTest(properties = {
    "spring.flyway.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(PromotionUsageService.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers
class PromotionUsageServiceIntegrationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_usage_test")
          .withUsername("test")
          .withPassword("test");

  @DynamicPropertySource
  static void configureDatasource(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
    registry.add("spring.datasource.username", MYSQL::getUsername);
    registry.add("spring.datasource.password", MYSQL::getPassword);
  }

  @Autowired
  private PromotionUsageService promotionUsageService;

  @Autowired
  private JdbcTemplate jdbcTemplate;

  private final List<Long> createdOrderIds = new ArrayList<>();
  private final List<Long> createdUserIds = new ArrayList<>();
  private final List<Long> createdPromotionIds = new ArrayList<>();

  @AfterEach
  void cleanUp() {
    for (Long orderId : createdOrderIds) {
      jdbcTemplate.update("DELETE FROM promotion_usages WHERE order_id = ?", orderId);
      jdbcTemplate.update("DELETE FROM orders WHERE id = ?", orderId);
    }
    for (Long promoId : createdPromotionIds) {
      jdbcTemplate.update("DELETE FROM promotion_usages WHERE promotion_id = ?", promoId);
      jdbcTemplate.update("DELETE FROM promotions WHERE id = ?", promoId);
    }
    for (Long userId : createdUserIds) {
      jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
    }
    createdOrderIds.clear();
    createdPromotionIds.clear();
    createdUserIds.clear();
  }

  @Test
  void reserveConfirmAndReleaseAreIdempotentAndNeverUnderflowUsedCount() {
    Long promoId = insertPromotion("IDEMPOTENT10", 5, 0, null);
    Long userId = insertUser();
    Long orderId = insertOrder(userId, promoId);

    PromotionUsage first = promotionUsageService.reserveForOrder(promoId, userId, orderId, 200000L);
    PromotionUsage duplicate =
        promotionUsageService.reserveForOrder(promoId, userId, orderId, 200000L);

    assertThat(first.getPublicId()).isEqualTo(duplicate.getPublicId());
    assertThat(usedCountOf(promoId)).isEqualTo(1);
    assertThat(usageStatusOf(orderId)).isEqualTo("RESERVED");

    assertThat(promotionUsageService.confirmForOrder(orderId)).isTrue();
    assertThat(promotionUsageService.confirmForOrder(orderId)).isFalse();
    assertThat(usageStatusOf(orderId)).isEqualTo("USED");
    assertThat(usedCountOf(promoId)).isEqualTo(1);

    assertThat(promotionUsageService.releaseForOrder(orderId)).isTrue();
    assertThat(promotionUsageService.releaseForOrder(orderId)).isFalse();
    assertThat(usageStatusOf(orderId)).isEqualTo("RELEASED");
    assertThat(usedCountOf(promoId)).isZero();

    Long orderZeroTest = insertOrder(userId, promoId);
    promotionUsageService.reserveForOrder(promoId, userId, orderZeroTest, 100000L);
    jdbcTemplate.update("UPDATE promotions SET used_count = 0 WHERE id = ?", promoId);
    assertThat(promotionUsageService.releaseForOrder(orderZeroTest)).isTrue();
    assertThat(usedCountOf(promoId)).isZero();
  }

  @Test
  void concurrentReserveForLastGlobalUsageSlotAllowsExactlyOneWinner() throws Exception {
    Long promoId = insertPromotion("LASTSLOT10", 10, 9, null);
    List<Long> userIds = new ArrayList<>();
    List<Long> orderIds = new ArrayList<>();
    for (int i = 0; i < 5; i++) {
      Long userId = insertUser();
      userIds.add(userId);
      orderIds.add(insertOrder(userId, promoId));
    }

    CountDownLatch ready = new CountDownLatch(5);
    CountDownLatch start = new CountDownLatch(1);
    int successes = 0;
    int limitErrors = 0;

    try (ExecutorService executor = Executors.newFixedThreadPool(5)) {
      List<Future<PromotionUsage>> futures = new ArrayList<>();
      for (int i = 0; i < 5; i++) {
        Long userId = userIds.get(i);
        Long orderId = orderIds.get(i);
        futures.add(executor.submit(() -> {
          ready.countDown();
          start.await();
          return promotionUsageService.reserveForOrder(promoId, userId, orderId, 200000L);
        }));
      }
      ready.await();
      start.countDown();

      for (Future<PromotionUsage> future : futures) {
        try {
          assertThat(future.get()).isNotNull();
          successes++;
        } catch (ExecutionException ex) {
          assertThat(ex.getCause()).isInstanceOfSatisfying(AppException.class,
              appEx -> assertThat(appEx.errorCode()).isEqualTo(ErrorCode.PROMOTION_USAGE_LIMIT_REACHED));
          limitErrors++;
        }
      }
    }

    assertThat(successes).isEqualTo(1);
    assertThat(limitErrors).isEqualTo(4);
    assertThat(usedCountOf(promoId)).isEqualTo(10);
    Integer reservedRows = jdbcTemplate.queryForObject(
        "SELECT COUNT(*) FROM promotion_usages WHERE promotion_id = ? AND status = 'RESERVED'",
        Integer.class, promoId);
    assertThat(reservedRows).isEqualTo(1);
  }

  @Test
  void concurrentReserveForSameUserWithPerUserLimitOneAllowsExactlyOneWinner() throws Exception {
    Long promoId = insertPromotion("ONEPERUSER", null, 0, 1);
    Long userId = insertUser();
    List<Long> orderIds = new ArrayList<>();
    for (int i = 0; i < 5; i++) {
      orderIds.add(insertOrder(userId, promoId));
    }

    CountDownLatch ready = new CountDownLatch(5);
    CountDownLatch start = new CountDownLatch(1);
    int successes = 0;
    int userLimitErrors = 0;

    try (ExecutorService executor = Executors.newFixedThreadPool(5)) {
      List<Future<PromotionUsage>> futures = new ArrayList<>();
      for (int i = 0; i < 5; i++) {
        Long orderId = orderIds.get(i);
        futures.add(executor.submit(() -> {
          ready.countDown();
          start.await();
          return promotionUsageService.reserveForOrder(promoId, userId, orderId, 150000L);
        }));
      }
      ready.await();
      start.countDown();

      for (Future<PromotionUsage> future : futures) {
        try {
          assertThat(future.get()).isNotNull();
          successes++;
        } catch (ExecutionException ex) {
          assertThat(ex.getCause()).isInstanceOfSatisfying(AppException.class,
              appEx -> assertThat(appEx.errorCode()).isEqualTo(ErrorCode.PROMOTION_USER_LIMIT_REACHED));
          userLimitErrors++;
        }
      }
    }

    assertThat(successes).isEqualTo(1);
    assertThat(userLimitErrors).isEqualTo(4);
    assertThat(usedCountOf(promoId)).isEqualTo(1);
    Integer activeUsages = jdbcTemplate.queryForObject(
        "SELECT COUNT(*) FROM promotion_usages WHERE promotion_id = ? AND user_id = ? AND status IN ('RESERVED','USED')",
        Integer.class, promoId, userId);
    assertThat(activeUsages).isEqualTo(1);
  }

  private Long insertPromotion(String codePrefix, Integer usageLimit, int usedCount, Integer perUserLimit) {
    String code = codePrefix + "_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    jdbcTemplate.update("""
        INSERT INTO promotions
          (public_id, code, name, type, value, min_value, usage_limit, used_count, per_user_limit,
           start_at, end_at, status, scope_type, visibility, version)
        VALUES (?, ?, ?, 'AMOUNT', 200000, 0, ?, ?, ?, '2026-01-01 00:00:00', '2099-12-31 00:00:00',
                'ACTIVE', 'ALL', 'PUBLIC', 0)
        """,
        UUID.randomUUID().toString(), code, code, usageLimit, usedCount, perUserLimit);
    Long id = jdbcTemplate.queryForObject("SELECT id FROM promotions WHERE code = ?", Long.class, code);
    createdPromotionIds.add(id);
    return id;
  }

  private Long insertUser() {
    String email = "usage-" + UUID.randomUUID() + "@example.com";
    jdbcTemplate.update("""
        INSERT INTO users (public_id, email, password_hash, full_name, role, provider, status)
        VALUES (?, ?, 'hash', 'Usage Tester', 'USER', 'LOCAL', 'ACTIVE')
        """, UUID.randomUUID().toString(), email);
    Long id = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    createdUserIds.add(id);
    return id;
  }

  private Long insertOrder(Long userId, Long promotionId) {
    String orderCode = "ORD-" + UUID.randomUUID().toString().substring(0, 12);
    jdbcTemplate.update("""
        INSERT INTO orders
          (public_id, user_id, order_code, promotion_id, subtotal, discount_amount, shipping_fee, total, shipping_address, status)
        VALUES (?, ?, ?, ?, 1000000, 200000, 0, 800000, '123 Đường Test', 'PENDING')
        """, UUID.randomUUID().toString(), userId, orderCode, promotionId);
    Long id = jdbcTemplate.queryForObject("SELECT id FROM orders WHERE order_code = ?", Long.class, orderCode);
    createdOrderIds.add(id);
    return id;
  }

  private int usedCountOf(Long promoId) {
    Integer count = jdbcTemplate.queryForObject(
        "SELECT used_count FROM promotions WHERE id = ?", Integer.class, promoId);
    return count == null ? 0 : count;
  }

  private String usageStatusOf(Long orderId) {
    return jdbcTemplate.queryForObject(
        "SELECT status FROM promotion_usages WHERE order_id = ?", String.class, orderId);
  }
}
