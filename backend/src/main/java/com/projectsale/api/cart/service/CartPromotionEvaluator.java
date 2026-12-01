package com.projectsale.api.cart.service;

import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Promotion;
import com.projectsale.enums.PromotionTypeEnum;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class CartPromotionEvaluator {

  private final Clock clock;

  @Autowired
  public CartPromotionEvaluator() {
    this(Clock.systemUTC());
  }

  public CartPromotionEvaluator(Clock clock) {
    this.clock = clock;
  }

  public record EvaluationResult(
      CartResponse.AppliedPromotion appliedPromotion,
      String promotionNotice,
      boolean shouldClear) {
  }

  public CartResponse.AppliedPromotion validateForApply(Promotion promotion, long subtotal) {
    Instant now = Instant.now(clock);
    if (promotion.getStatus() != StatusEnum.ACTIVE) {
      throw new AppException(ErrorCode.PROMOTION_INACTIVE);
    }
    if (promotion.getStartAt() != null && now.isBefore(promotion.getStartAt())) {
      throw new AppException(ErrorCode.PROMOTION_NOT_STARTED);
    }
    if (promotion.getEndAt() != null && now.isAfter(promotion.getEndAt())) {
      throw new AppException(ErrorCode.PROMOTION_EXPIRED);
    }
    if (promotion.getUsageLimit() != null && promotion.getUsedCount() >= promotion.getUsageLimit()) {
      throw new AppException(ErrorCode.PROMOTION_USAGE_LIMIT_REACHED);
    }
    Long minValue = toNullableVndLong(promotion.getMinValue());
    if (minValue != null && subtotal < minValue) {
      throw new AppException(
          ErrorCode.PROMOTION_MIN_ORDER_NOT_MET,
          "Đơn hàng chưa đạt giá trị tối thiểu " + formatVnd(minValue) + " để áp dụng mã giảm giá");
    }
    return toAppliedPromotion(promotion, subtotal);
  }

  public EvaluationResult evaluateExisting(
      Promotion promotion, String fallbackCode, long subtotal) {
    if (promotion == null) {
      if (fallbackCode != null && !fallbackCode.isBlank()) {
        return new EvaluationResult(
            null,
            "Mã " + fallbackCode.trim() + " đã được tự động gỡ vì không còn tồn tại.",
            true);
      }
      return new EvaluationResult(null, null, false);
    }

    Instant now = Instant.now(clock);
    String code = promotion.getCode();
    if (promotion.getStatus() != StatusEnum.ACTIVE) {
      return new EvaluationResult(
          null,
          "Mã " + code + " đã được tự động gỡ vì không còn hiệu lực.",
          true);
    }
    if (promotion.getStartAt() != null && now.isBefore(promotion.getStartAt())) {
      return new EvaluationResult(
          null,
          "Mã " + code + " đã được tự động gỡ vì chưa đến thời gian áp dụng.",
          true);
    }
    if (promotion.getEndAt() != null && now.isAfter(promotion.getEndAt())) {
      return new EvaluationResult(
          null,
          "Mã " + code + " đã được tự động gỡ vì đã hết hạn.",
          true);
    }
    if (promotion.getUsageLimit() != null && promotion.getUsedCount() >= promotion.getUsageLimit()) {
      return new EvaluationResult(
          null,
          "Mã " + code + " đã được tự động gỡ vì đã hết lượt sử dụng.",
          true);
    }
    Long minValue = toNullableVndLong(promotion.getMinValue());
    if (minValue != null && subtotal < minValue) {
      return new EvaluationResult(
          null,
          "Mã " + code + " đã được tự động gỡ vì đơn hàng chưa đạt giá trị tối thiểu "
              + formatVnd(minValue) + ".",
          true);
    }
    return new EvaluationResult(toAppliedPromotion(promotion, subtotal), null, false);
  }

  public boolean isEligible(Promotion promotion, long subtotal) {
    if (promotion == null) {
      return false;
    }
    return !evaluateExisting(promotion, promotion.getCode(), subtotal).shouldClear();
  }

  public CartResponse.AppliedPromotion toAppliedPromotion(Promotion promotion, long subtotal) {
    long discount = calculateDiscount(promotion, subtotal);
    return new CartResponse.AppliedPromotion(
        promotion.getCode(),
        promotion.getName(),
        promotion.getType(),
        normalizeValue(promotion.getValue()),
        toNullableVndLong(promotion.getMinValue()),
        discount);
  }

  public long calculateDiscount(Promotion promotion, long subtotal) {
    if (subtotal <= 0 || promotion.getValue() == null) {
      return 0L;
    }
    long raw;
    if (promotion.getType() == PromotionTypeEnum.PERCENT) {
      raw = BigDecimal.valueOf(subtotal)
          .multiply(promotion.getValue())
          .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
          .longValue();
    } else {
      raw = promotion.getValue().setScale(0, RoundingMode.HALF_UP).longValue();
    }
    return Math.max(0L, Math.min(subtotal, raw));
  }

  public static String formatVnd(long amount) {
    DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.US);
    symbols.setGroupingSeparator('.');
    DecimalFormat formatter = new DecimalFormat("#,###", symbols);
    return formatter.format(Math.max(0L, amount)) + " ₫";
  }

  private static Long toNullableVndLong(BigDecimal value) {
    if (value == null) {
      return null;
    }
    return Math.max(0L, value.setScale(0, RoundingMode.HALF_UP).longValue());
  }

  private static BigDecimal normalizeValue(BigDecimal value) {
    if (value == null) {
      return BigDecimal.ZERO;
    }
    if (value.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0) {
      return value.setScale(0, RoundingMode.HALF_UP);
    }
    return value.stripTrailingZeros();
  }
}
