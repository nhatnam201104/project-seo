import { useEffect, useState, type FormEvent } from "react";
import type { CartActionResponse, CartDetail } from "../api/cart.types";
import { formatCartDiscount, formatCartPrice } from "../lib/cart-format";

type CartSummaryProps = {
  cart: CartDetail;
  promoBusy?: boolean;
  onApplyPromotion: (code: string) => Promise<CartActionResponse>;
  onRemovePromotion: () => Promise<CartActionResponse>;
  onCheckout: () => void;
};

export function CartSummary({
  cart,
  promoBusy = false,
  onApplyPromotion,
  onRemovePromotion,
  onCheckout,
}: CartSummaryProps) {
  const [promoCode, setPromoCode] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);
  const [dismissedNotice, setDismissedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cart.promotion_notice && cart.promotion_notice !== dismissedNotice) {
      setDismissedNotice(null);
    }
  }, [cart.promotion_notice, dismissedNotice]);

  const showNotice =
    Boolean(cart.promotion_notice) && cart.promotion_notice !== dismissedNotice;

  const handlePromoSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = promoCode.trim();
    if (!trimmed) {
      setPromoError("Vui lòng nhập mã giảm giá.");
      return;
    }
    setPromoError(null);
    const result = await onApplyPromotion(trimmed);
    if (result.ok) {
      setPromoCode("");
      setPromoError(null);
    } else {
      setPromoError(result.error);
    }
  };

  const handleRemovePromo = async () => {
    setPromoError(null);
    await onRemovePromotion();
  };

  return (
    <aside className="sf-cart-summary" aria-labelledby="cart-summary-heading">
      <h2 id="cart-summary-heading">Tóm tắt đơn hàng</h2>

      <dl className="sf-summary-rows">
        <div className="sf-summary-row">
          <dt>Tạm tính ({cart.total_quantity} sản phẩm)</dt>
          <dd>{formatCartPrice(cart.subtotal)}</dd>
        </div>
        {cart.discount_amount > 0 ? (
          <div className="sf-summary-row sf-summary-row--discount">
            <dt>
              Giảm giá
              {cart.applied_promotion ? ` (${cart.applied_promotion.code})` : ""}
            </dt>
            <dd>{formatCartDiscount(cart.discount_amount)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="sf-promo-box">
        <label className="sf-promo-box__label" htmlFor="cart-promo-input">
          Mã giảm giá
        </label>
        <form className="sf-promo-form" onSubmit={handlePromoSubmit} noValidate>
          <input
            id="cart-promo-input"
            type="text"
            name="code"
            value={promoCode}
            onChange={(event) => {
              setPromoCode(event.target.value);
              if (promoError) setPromoError(null);
            }}
            placeholder="Nhập mã ưu đãi"
            autoComplete="off"
            maxLength={40}
            className={promoError ? "is-error" : undefined}
            aria-invalid={Boolean(promoError)}
            aria-describedby={promoError ? "cart-promo-error" : undefined}
            disabled={promoBusy}
          />
          <button
            type="submit"
            className="sf-btn sf-btn--secondary sf-btn--sm"
            disabled={promoBusy}
            aria-disabled={promoBusy}
          >
            {promoBusy ? "Đang áp dụng..." : "Áp dụng"}
          </button>
        </form>

        {cart.applied_promotion ? (
          <div className="sf-promo-chip">
            <span>
              <span className="sf-promo-chip__code">
                {cart.applied_promotion.code}
              </span>
              {cart.applied_promotion.name
                ? ` — ${cart.applied_promotion.name}`
                : ""}
            </span>
            <button
              type="button"
              className="sf-promo-chip__remove"
              aria-label="Gỡ mã giảm giá"
              disabled={promoBusy}
              onClick={handleRemovePromo}
            >
              Gỡ
            </button>
          </div>
        ) : null}

        {promoError ? (
          <p className="sf-promo-error" id="cart-promo-error" role="alert">
            {promoError}
          </p>
        ) : null}

        {showNotice ? (
          <div className="sf-promo-notice" aria-live="polite">
            <span>{cart.promotion_notice}</span>
            <button
              type="button"
              className="sf-promo-notice__close"
              aria-label="Đóng thông báo mã giảm giá"
              onClick={() => setDismissedNotice(cart.promotion_notice)}
            >
              ×
            </button>
          </div>
        ) : null}
      </div>

      <dl className="sf-summary-rows">
        <div className="sf-summary-row sf-summary-row--total">
          <dt>Tổng ước tính</dt>
          <dd>{formatCartPrice(cart.estimated_total)}</dd>
        </div>
      </dl>

      <button
        type="button"
        className="sf-btn sf-btn--block"
        disabled={!cart.can_checkout}
        aria-disabled={!cart.can_checkout}
        onClick={onCheckout}
      >
        Tiến hành thanh toán
      </button>

      {!cart.can_checkout && cart.items.length > 0 ? (
        <p className="sf-summary-hint">
          Vui lòng xử lý sản phẩm có cảnh báo trước khi tiếp tục thanh toán.
        </p>
      ) : null}
    </aside>
  );
}
