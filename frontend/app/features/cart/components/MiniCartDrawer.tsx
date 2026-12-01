import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { CartItem } from "../api/cart.types";
import { useOptionalCart } from "../context/CartProvider";
import {
  formatCartDiscount,
  formatCartPrice,
  formatVariantLabel,
  isValidCartImageUrl,
  UNAVAILABLE_PRODUCT_FALLBACK_NAME,
} from "../lib/cart-format";
import {
  AlertIcon,
  BagIcon,
  CloseIcon,
  EyewearPlaceholderIcon,
  TrashIcon,
} from "./CartIcons";
import { QuantityStepper } from "./QuantityStepper";

function DrawerItem({
  item,
  busy,
  onQuantityChange,
  onFixStock,
  onRemove,
  onNavigate,
}: {
  item: CartItem;
  busy: boolean;
  onQuantityChange: (itemId: string, nextQty: number) => void;
  onFixStock: (itemId: string, availableStock: number) => void;
  onRemove: (itemId: string) => void;
  onNavigate: () => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const productSlug = item.product_slug?.trim() || null;
  const productName =
    item.product_name?.trim() || UNAVAILABLE_PRODUCT_FALLBACK_NAME;
  const href = productSlug ? `/products/${encodeURIComponent(productSlug)}` : null;
  const variantLabel = formatVariantLabel(item);
  const imageUrl = item.thumbnail_url?.trim() ?? "";
  const canShowImage = isValidCartImageUrl(imageUrl) && failedUrl !== imageUrl;
  const isUnavailable = item.issue === "UNAVAILABLE";
  const isOutOfStock = item.issue === "OUT_OF_STOCK";
  const isExceedsStock = item.issue === "EXCEEDS_STOCK";
  const stepperDisabled = busy || isUnavailable || isOutOfStock;
  const mediaClassName =
    isUnavailable || isOutOfStock
      ? "sf-drawer-item__media sf-cart-item__media--muted"
      : "sf-drawer-item__media";

  const mediaContent = canShowImage ? (
    <img
      src={imageUrl}
      alt={productName}
      width={76}
      height={57}
      loading="lazy"
      decoding="async"
      onError={() => setFailedUrl(imageUrl)}
    />
  ) : (
    <EyewearPlaceholderIcon />
  );

  return (
    <article className="sf-drawer-item" data-item-id={item.item_id}>
      {href ? (
        <Link
          className={mediaClassName}
          to={href}
          aria-label={productName}
          onClick={onNavigate}
        >
          {mediaContent}
        </Link>
      ) : (
        <div className={mediaClassName} aria-hidden="true">
          {mediaContent}
        </div>
      )}

      <div className="sf-drawer-item__body">
        {href ? (
          <Link
            className="sf-drawer-item__title"
            to={href}
            onClick={onNavigate}
          >
            {productName}
          </Link>
        ) : (
          <span className="sf-drawer-item__title">{productName}</span>
        )}
        {variantLabel ? (
          <p className="sf-drawer-item__meta">{variantLabel}</p>
        ) : null}

        {item.issue ? (
          <div
            className={
              isExceedsStock
                ? "sf-cart-item__alert sf-cart-item__alert--warn sf-cart-item__alert--compact"
                : "sf-cart-item__alert sf-cart-item__alert--danger sf-cart-item__alert--compact"
            }
            role="status"
          >
            <AlertIcon className="sf-cart-alert-icon" />
            <span>{item.issue_message}</span>
            {isExceedsStock && item.available_stock > 0 ? (
              <button
                type="button"
                className="sf-cart-item__alert-action"
                disabled={busy}
                onClick={() => onFixStock(item.item_id, item.available_stock)}
              >
                Cập nhật về {item.available_stock}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="sf-drawer-item__controls">
          <QuantityStepper
            value={item.quantity}
            disabled={stepperDisabled}
            variant="compact"
            ariaLabel={`Số lượng ${productName}`}
            onChange={(nextQty) => onQuantityChange(item.item_id, nextQty)}
          />
          <span className="sf-cart-item__line-total">
            {formatCartPrice(item.line_total)}
          </span>
          <button
            type="button"
            className="sf-cart-icon-btn sf-cart-icon-btn--remove"
            aria-label={`Xóa ${productName} khỏi giỏ`}
            title="Xóa"
            disabled={busy}
            aria-disabled={busy}
            onClick={() => onRemove(item.item_id)}
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </article>
  );
}

export function MiniCartDrawer() {
  const cart = useOptionalCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const drawerOpen = cart?.drawerOpen ?? false;
  const closeDrawer = cart?.closeDrawer;

  useEffect(() => {
    if (!drawerOpen || !closeDrawer) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDrawer();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [drawerOpen, closeDrawer]);

  if (!cart || !cart.drawerOpen) {
    return null;
  }

  const detail = cart.detail;
  const items = detail?.items ?? [];
  const totalQuantity = detail?.total_quantity ?? cart.summary.total_quantity;
  const subtotal = detail?.subtotal ?? cart.summary.estimated_total;
  const discountAmount = detail?.discount_amount ?? 0;
  const estimatedTotal =
    detail?.estimated_total ?? cart.summary.estimated_total;
  const canCheckout = detail ? detail.can_checkout : cart.summary.can_checkout;
  const showSkeleton = cart.drawerLoading && detail === null;

  return (
    <div className="sf-drawer-backdrop">
      <button
        type="button"
        className="sf-overlay-scrim"
        aria-label="Đóng giỏ hàng"
        tabIndex={-1}
        onClick={cart.closeDrawer}
      />
      <div
        className="sf-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mini-cart-title"
      >
        <div className="sf-drawer__head">
          <h2 id="mini-cart-title">
            Giỏ hàng{totalQuantity > 0 ? ` (${totalQuantity})` : ""}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="sf-cart-icon-btn"
            aria-label="Đóng giỏ hàng"
            onClick={cart.closeDrawer}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="sf-drawer__body">
          {showSkeleton ? (
            <div className="sf-drawer-skeleton" aria-busy="true">
              <div className="sf-drawer-skeleton__row">
                <div className="sf-drawer-skeleton__media" />
                <div className="sf-drawer-skeleton__lines">
                  <div className="sf-drawer-skeleton__line sf-drawer-skeleton__line--lg" />
                  <div className="sf-drawer-skeleton__line sf-drawer-skeleton__line--sm" />
                  <div className="sf-drawer-skeleton__line sf-drawer-skeleton__line--md" />
                </div>
              </div>
              <div className="sf-drawer-skeleton__row">
                <div className="sf-drawer-skeleton__media" />
                <div className="sf-drawer-skeleton__lines">
                  <div className="sf-drawer-skeleton__line sf-drawer-skeleton__line--lg" />
                  <div className="sf-drawer-skeleton__line sf-drawer-skeleton__line--sm" />
                  <div className="sf-drawer-skeleton__line sf-drawer-skeleton__line--md" />
                </div>
              </div>
            </div>
          ) : cart.drawerError && items.length === 0 ? (
            <div className="sf-drawer-empty">
              <p>{cart.drawerError}</p>
              <button
                type="button"
                className="sf-btn sf-btn--secondary sf-btn--sm"
                onClick={() => void cart.refreshCart()}
              >
                Thử lại
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="sf-drawer-empty">
              <BagIcon size={36} />
              <p>Giỏ hàng của bạn đang trống.</p>
              <Link
                className="sf-btn sf-btn--sm"
                to="/products"
                onClick={cart.closeDrawer}
              >
                Khám phá sản phẩm
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <DrawerItem
                key={item.item_id}
                item={item}
                busy={Boolean(cart.pendingKeys[`remove:${item.item_id}`])}
                onQuantityChange={(itemId, nextQty) =>
                  cart.updateItemQuantity(itemId, nextQty)
                }
                onFixStock={(itemId, availableStock) =>
                  cart.updateItemQuantity(itemId, availableStock, {
                    immediate: true,
                  })
                }
                onRemove={(itemId) => void cart.removeItem(itemId)}
                onNavigate={cart.closeDrawer}
              />
            ))
          )}
        </div>

        {items.length > 0 ? (
          <div className="sf-drawer__foot">
            <dl className="sf-summary-rows">
              {discountAmount > 0 ? (
                <>
                  <div className="sf-summary-row">
                    <dt>Tạm tính</dt>
                    <dd>{formatCartPrice(subtotal)}</dd>
                  </div>
                  <div className="sf-summary-row sf-summary-row--discount">
                    <dt>Giảm giá</dt>
                    <dd>{formatCartDiscount(discountAmount)}</dd>
                  </div>
                </>
              ) : null}
              <div className="sf-summary-row sf-summary-row--total">
                <dt>Tổng ước tính</dt>
                <dd>{formatCartPrice(estimatedTotal)}</dd>
              </div>
            </dl>

            {!canCheckout ? (
              <p className="sf-summary-hint">
                Vui lòng xử lý sản phẩm có cảnh báo trước khi thanh toán.
              </p>
            ) : null}

            <div className="sf-drawer__ctas">
              <Link
                className="sf-btn sf-btn--secondary sf-btn--sm"
                to="/cart"
                onClick={cart.closeDrawer}
              >
                Xem giỏ hàng
              </Link>
              <button
                type="button"
                className="sf-btn sf-btn--sm"
                disabled={!canCheckout}
                aria-disabled={!canCheckout}
                onClick={cart.notifyCheckoutComingSoon}
              >
                Tiến hành thanh toán
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
