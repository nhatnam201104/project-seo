package com.projectsale.api.cart.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Promotion;
import com.projectsale.enums.PromotionTypeEnum;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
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
    Promotion promo = mock(Promotion.class);
    when(promo.getCode()).thenReturn(code);
    when(promo.getName()).thenReturn(name);
    when(promo.getType()).thenReturn(type);
    when(promo.getValue()).thenReturn(value);
    when(promo.getMinValue()).thenReturn(minValue);
    when(promo.getUsageLimit()).thenReturn(usageLimit);
    when(promo.getUsedCount()).thenReturn(usedCount);
    when(promo.getStartAt()).thenReturn(startAt);
    when(promo.getEndAt()).thenReturn(endAt);
    when(promo.getStatus()).thenReturn(status);
    return promo;
  }
}
