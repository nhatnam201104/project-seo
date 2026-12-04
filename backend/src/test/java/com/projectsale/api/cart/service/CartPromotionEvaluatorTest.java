package com.projectsale.api.cart.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Promotion;
import com.projectsale.enums.PromotionScopeTypeEnum;
import com.projectsale.enums.PromotionTypeEnum;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CartPromotionEvaluatorTest {

  private static final Instant FIXED_NOW = Instant.parse("2026-12-01T12:00:00Z");

  private CartPromotionEvaluator evaluator;

  @BeforeEach
  void setUp() {
    evaluator = new CartPromotionEvaluator(Clock.fixed(FIXED_NOW, ZoneOffset.UTC));
  }

  @Test
  void validateForApplyCalculatesPercentAndAmountDiscountsAndCapsAtSubtotal() {
    Promotion percent = stubPromotion(
        "SALE10",
        "Giảm 10%",
        PromotionTypeEnum.PERCENT,
        new BigDecimal("10.00"),
        new BigDecimal("1000000.00"),
        100,
        5,
        FIXED_NOW.minusSeconds(3600),
        FIXED_NOW.plusSeconds(3600),
        StatusEnum.ACTIVE);

    CartResponse.AppliedPromotion percentResult = evaluator.validateForApply(percent, 2580000L);
    assertThat(percentResult.code()).isEqualTo("SALE10");
    assertThat(percentResult.discountAmount()).isEqualTo(258000L);
    assertThat(percentResult.value()).isEqualByComparingTo("10");
    assertThat(percentResult.minValue()).isEqualTo(1000000L);
    assertThat(percentResult.maxDiscount()).isNull();
    assertThat(percentResult.scopeType()).isEqualTo(PromotionScopeTypeEnum.ALL);
    assertThat(percentResult.eligibleSubtotal()).isEqualTo(2580000L);

    Promotion amount = stubPromotion(
        "FLAT500",
        "Giảm 500k",
        PromotionTypeEnum.AMOUNT,
        new BigDecimal("500000.00"),
        BigDecimal.ZERO,
        null,
        0,
        null,
        null,
        StatusEnum.ACTIVE);

    assertThat(evaluator.validateForApply(amount, 300000L).discountAmount()).isEqualTo(300000L);
    assertThat(evaluator.validateForApply(amount, 900000L).discountAmount()).isEqualTo(500000L);
  }

  @Test
  void validateForApplyRejectsAllInvalidPromotionConditions() {
    Promotion inactive = stubPromotion(
        "OFF", "Off", PromotionTypeEnum.PERCENT, BigDecimal.TEN, null, null, 0, null, null,
        StatusEnum.INACTIVE);
    assertThatThrownBy(() -> evaluator.validateForApply(inactive, 2000000L))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_INACTIVE));

    Promotion notStarted = stubPromotion(
        "FUTURE", "Future", PromotionTypeEnum.PERCENT, BigDecimal.TEN, null, null, 0,
        FIXED_NOW.plusSeconds(60), FIXED_NOW.plusSeconds(3600), StatusEnum.ACTIVE);
    assertThatThrownBy(() -> evaluator.validateForApply(notStarted, 2000000L))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_STARTED));

    Promotion expired = stubPromotion(
        "OLD", "Old", PromotionTypeEnum.PERCENT, BigDecimal.TEN, null, null, 0,
        FIXED_NOW.minusSeconds(3600), FIXED_NOW.minusSeconds(60), StatusEnum.ACTIVE);
    assertThatThrownBy(() -> evaluator.validateForApply(expired, 2000000L))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_EXPIRED));

    Promotion limitReached = stubPromotion(
        "MAXED", "Maxed", PromotionTypeEnum.PERCENT, BigDecimal.TEN, null, 10, 10, null, null,
        StatusEnum.ACTIVE);
    assertThatThrownBy(() -> evaluator.validateForApply(limitReached, 2000000L))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_USAGE_LIMIT_REACHED));

    Promotion minNotMet = stubPromotion(
        "MIN1M", "Min 1M", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("1000000.00"),
        null, 0, null, null, StatusEnum.ACTIVE);
    assertThatThrownBy(() -> evaluator.validateForApply(minNotMet, 800000L))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> {
              assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_MIN_ORDER_NOT_MET);
              assertThat(ex.getMessage()).contains("1.000.000 ₫");
            });
  }

  @Test
  void evaluateExistingSignalsAutoRemovalWithNoticeWhenSubtotalDropsBelowMinValue() {
    Promotion minNotMet = stubPromotion(
        "SALE10", "Sale 10%", PromotionTypeEnum.PERCENT, BigDecimal.TEN,
        new BigDecimal("1000000.00"), null, 0, null, null, StatusEnum.ACTIVE);

    CartPromotionEvaluator.EvaluationResult result =
        evaluator.evaluateExisting(minNotMet, "SALE10", 800000L);

    assertThat(result.shouldClear()).isTrue();
    assertThat(result.appliedPromotion()).isNull();
    assertThat(result.promotionNotice()).contains("SALE10").contains("1.000.000 ₫");

    CartPromotionEvaluator.EvaluationResult missing =
        evaluator.evaluateExisting(null, "DELETED10", 1500000L);
    assertThat(missing.shouldClear()).isTrue();
    assertThat(missing.promotionNotice()).contains("DELETED10");
  }

  @Test
  void validateForApplyCapsPercentDiscountAtMaxDiscount() {
    Promotion sale10 = stubScopedPromotion(
        "SALE10", "Sale 10%", PromotionTypeEnum.PERCENT, new BigDecimal("10.00"),
        200000L, new BigDecimal("500000.00"), 500, 0, 1,
        FIXED_NOW.minusSeconds(3600), FIXED_NOW.plusSeconds(3600),
        StatusEnum.ACTIVE, PromotionScopeTypeEnum.ALL);

    CartResponse.AppliedPromotion capped = evaluator.validateForApply(
        sale10, CartPromotionEvaluator.PromotionCartContext.ofSubtotal(2880000L));
    assertThat(capped.discountAmount()).isEqualTo(200000L);
    assertThat(capped.maxDiscount()).isEqualTo(200000L);
    assertThat(capped.scopeType()).isEqualTo(PromotionScopeTypeEnum.ALL);
    assertThat(capped.eligibleSubtotal()).isEqualTo(2880000L);

    CartResponse.AppliedPromotion uncapped = evaluator.validateForApply(
        sale10, CartPromotionEvaluator.PromotionCartContext.ofSubtotal(600000L));
    assertThat(uncapped.discountAmount()).isEqualTo(60000L);
    assertThat(uncapped.eligibleSubtotal()).isEqualTo(600000L);
  }

  @Test
  void validateForApplyEvaluatesCategoryDescendantBrandAndProductScopesWithoutSubstringLeak() {
    Promotion gong15 = stubScopedPromotion(
        "GONG15", "Gọng 15%", PromotionTypeEnum.PERCENT, new BigDecimal("15.00"),
        300000L, new BigDecimal("1000000.00"), 200, 0, 1,
        FIXED_NOW.minusSeconds(3600), FIXED_NOW.plusSeconds(3600),
        StatusEnum.ACTIVE, PromotionScopeTypeEnum.CATEGORY);

    List<CartPromotionEvaluator.ScopedLine> mixedLines = List.of(
        new CartPromotionEvaluator.ScopedLine(101L, 10L, "/1/5/", 1200000L),
        new CartPromotionEvaluator.ScopedLine(102L, 20L, "/2/11/", 800000L));

    CartResponse.AppliedPromotion matched = evaluator.validateForApply(
        gong15,
        new CartPromotionEvaluator.PromotionCartContext(true, 0L, 2000000L, Set.of(1L), mixedLines));
    assertThat(matched.eligibleSubtotal()).isEqualTo(1200000L);
    assertThat(matched.discountAmount()).isEqualTo(180000L);
    assertThat(matched.scopeType()).isEqualTo(PromotionScopeTypeEnum.CATEGORY);

    List<CartPromotionEvaluator.ScopedLine> nonMatchingPathLines = List.of(
        new CartPromotionEvaluator.ScopedLine(102L, 20L, "/11/20/", 2000000L));
    assertThatThrownBy(() -> evaluator.validateForApply(
        gong15,
        new CartPromotionEvaluator.PromotionCartContext(
            true, 0L, 2000000L, Set.of(1L), nonMatchingPathLines)))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_SCOPE_NOT_MET);
          assertThat(ex.getMessage())
              .isEqualTo("Giỏ hàng không có sản phẩm thuộc phạm vi áp dụng của mã giảm giá");
        });

    List<CartPromotionEvaluator.ScopedLine> belowMinEligibleLines = List.of(
        new CartPromotionEvaluator.ScopedLine(101L, 10L, "/1/5/", 600000L),
        new CartPromotionEvaluator.ScopedLine(102L, 20L, "/3/", 2000000L));
    assertThatThrownBy(() -> evaluator.validateForApply(
        gong15,
        new CartPromotionEvaluator.PromotionCartContext(
            true, 0L, 2600000L, Set.of(1L), belowMinEligibleLines)))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_MIN_ORDER_NOT_MET));

    Promotion brandPromo = stubScopedPromotion(
        "BRAND50", "Brand 50k", PromotionTypeEnum.AMOUNT, new BigDecimal("50000"),
        null, BigDecimal.ZERO, null, 0, null,
        null, null, StatusEnum.ACTIVE, PromotionScopeTypeEnum.BRAND);
    CartResponse.AppliedPromotion brandMatched = evaluator.validateForApply(
        brandPromo,
        new CartPromotionEvaluator.PromotionCartContext(
            false, 0L, 900000L, Set.of(10L), mixedLines));
    assertThat(brandMatched.eligibleSubtotal()).isEqualTo(1200000L);
    assertThat(brandMatched.discountAmount()).isEqualTo(50000L);

    Promotion productPromo = stubScopedPromotion(
        "PROD50", "Product 50k", PromotionTypeEnum.AMOUNT, new BigDecimal("50000"),
        null, BigDecimal.ZERO, null, 0, null,
        null, null, StatusEnum.ACTIVE, PromotionScopeTypeEnum.PRODUCT);
    CartResponse.AppliedPromotion productMatched = evaluator.validateForApply(
        productPromo,
        new CartPromotionEvaluator.PromotionCartContext(
            false, 0L, 2000000L, Set.of(102L), mixedLines));
    assertThat(productMatched.eligibleSubtotal()).isEqualTo(800000L);
    assertThat(productMatched.discountAmount()).isEqualTo(50000L);
  }

  @Test
  void validateForApplyAndEvaluateExistingEnforcePerUserLimitAndAutoRemoveNotices() {
    Promotion perUserPromo = stubScopedPromotion(
        "SALE10", "Sale 10%", PromotionTypeEnum.PERCENT, BigDecimal.TEN,
        200000L, new BigDecimal("500000.00"), 500, 0, 1,
        FIXED_NOW.minusSeconds(3600), FIXED_NOW.plusSeconds(3600),
        StatusEnum.ACTIVE, PromotionScopeTypeEnum.ALL);

    assertThatThrownBy(() -> evaluator.validateForApply(
        perUserPromo,
        new CartPromotionEvaluator.PromotionCartContext(false, 0L, 2000000L, Set.of(), List.of())))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_LOGIN_REQUIRED);
          assertThat(ex.getMessage()).isEqualTo("Vui lòng đăng nhập để sử dụng mã giảm giá này");
        });

    assertThatThrownBy(() -> evaluator.validateForApply(
        perUserPromo,
        new CartPromotionEvaluator.PromotionCartContext(true, 1L, 2000000L, Set.of(), List.of())))
        .isInstanceOfSatisfying(AppException.class, ex -> {
          assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_USER_LIMIT_REACHED);
          assertThat(ex.getMessage()).isEqualTo("Bạn đã dùng hết lượt cho mã giảm giá này");
        });

    CartPromotionEvaluator.EvaluationResult guestClear = evaluator.evaluateExisting(
        perUserPromo, "SALE10",
        new CartPromotionEvaluator.PromotionCartContext(false, 0L, 2000000L, Set.of(), List.of()));
    assertThat(guestClear.shouldClear()).isTrue();
    assertThat(guestClear.promotionNotice())
        .isEqualTo("Mã SALE10 đã được tự động gỡ vì cần đăng nhập để sử dụng.");

    CartPromotionEvaluator.EvaluationResult userLimitClear = evaluator.evaluateExisting(
        perUserPromo, "SALE10",
        new CartPromotionEvaluator.PromotionCartContext(true, 1L, 2000000L, Set.of(), List.of()));
    assertThat(userLimitClear.shouldClear()).isTrue();
    assertThat(userLimitClear.promotionNotice())
        .isEqualTo("Mã SALE10 đã được tự động gỡ vì bạn đã dùng hết lượt.");

    Promotion gong15 = stubScopedPromotion(
        "GONG15", "Gọng 15%", PromotionTypeEnum.PERCENT, new BigDecimal("15"),
        300000L, new BigDecimal("1000000.00"), 200, 0, 1,
        FIXED_NOW.minusSeconds(3600), FIXED_NOW.plusSeconds(3600),
        StatusEnum.ACTIVE, PromotionScopeTypeEnum.CATEGORY);
    CartPromotionEvaluator.EvaluationResult scopeClear = evaluator.evaluateExisting(
        gong15, "GONG15",
        new CartPromotionEvaluator.PromotionCartContext(
            true, 0L, 800000L, Set.of(1L),
            List.of(new CartPromotionEvaluator.ScopedLine(102L, 20L, "/3/", 800000L))));
    assertThat(scopeClear.shouldClear()).isTrue();
    assertThat(scopeClear.promotionNotice())
        .isEqualTo("Mã GONG15 đã được tự động gỡ vì giỏ hàng không còn sản phẩm thuộc phạm vi áp dụng.");
    assertThat(evaluator.isEligible(
        gong15,
        new CartPromotionEvaluator.PromotionCartContext(
            true, 0L, 800000L, Set.of(1L),
            List.of(new CartPromotionEvaluator.ScopedLine(102L, 20L, "/3/", 800000L)))))
        .isFalse();
  }

  private static Promotion stubPromotion(
      String code,
      String name,
      PromotionTypeEnum type,
      BigDecimal value,
      BigDecimal minValue,
      Integer usageLimit,
      int usedCount,
      Instant startAt,
      Instant endAt,
      StatusEnum status) {
    return stubScopedPromotion(
        code, name, type, value, null, minValue, usageLimit, usedCount, null,
        startAt, endAt, status, PromotionScopeTypeEnum.ALL);
  }

  private static Promotion stubScopedPromotion(
      String code,
      String name,
      PromotionTypeEnum type,
      BigDecimal value,
      Long maxDiscount,
      BigDecimal minValue,
      Integer usageLimit,
      int usedCount,
      Integer perUserLimit,
      Instant startAt,
      Instant endAt,
      StatusEnum status,
      PromotionScopeTypeEnum scopeType) {
    Promotion promo = mock(Promotion.class);
    when(promo.getCode()).thenReturn(code);
    when(promo.getName()).thenReturn(name);
    when(promo.getType()).thenReturn(type);
    when(promo.getValue()).thenReturn(value);
    when(promo.getMaxDiscount()).thenReturn(maxDiscount);
    when(promo.getMinValue()).thenReturn(minValue);
    when(promo.getUsageLimit()).thenReturn(usageLimit);
    when(promo.getUsedCount()).thenReturn(usedCount);
    when(promo.getPerUserLimit()).thenReturn(perUserLimit);
    when(promo.getStartAt()).thenReturn(startAt);
    when(promo.getEndAt()).thenReturn(endAt);
    when(promo.getStatus()).thenReturn(status);
    when(promo.getScopeType()).thenReturn(scopeType);
    when(promo.getDeletedAt()).thenReturn(null);
    return promo;
  }
}
