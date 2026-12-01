import { useState } from "react";
import { Link } from "react-router";
import type { CartItem } from "../api/cart.types";
import {
  formatCartPrice,
  formatVariantLabel,
  isValidCartImageUrl,
  UNAVAILABLE_PRODUCT_FALLBACK_NAME,
} from "../lib/cart-format";
import {
  AlertIcon,
  EyewearPlaceholderIcon,
  HeartIcon,
  TrashIcon,
} from "./CartIcons";
import { QuantityStepper } from "./QuantityStepper";

type CartItemRowProps = {
  item: CartItem;
  index: number;
  busy?: boolean;
  onQuantityChange: (itemId: string, nextQuantity: number) => void;
  onFixStock: (itemId: string, availableStock: number) => void;
  onSaveForLater: (itemId: string) => void;
  onRemove: (itemId: string) => void;
};

export function CartItemRow({
  item,
  index,
  busy = false,
  onQuantityChange,
  onFixStock,
  onSaveForLater,
  onRemove,
}: CartItemRowProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const productSlug = item.product_slug?.trim() || null;
  const productName =
    item.product_name?.trim() || UNAVAILABLE_PRODUCT_FALLBACK_NAME;
  const productHref = productSlug
    ? `/products/${encodeURIComponent(productSlug)}`
    : null;
  const variantLabel = formatVariantLabel(item);
  const imageUrl = item.thumbnail_url?.trim() ?? "";
  const canShowImage = isValidCartImageUrl(imageUrl) && failedUrl !== imageUrl;

  const isUnavailable = item.issue === "UNAVAILABLE";
  const isOutOfStock = item.issue === "OUT_OF_STOCK";
  const isExceedsStock = item.issue === "EXCEEDS_STOCK";
  const stepperDisabled = busy || isUnavailable || isOutOfStock;
  const saveDisabled = busy || isUnavailable || !item.product_id;

  const mediaClassName = isUnavailable
    ? "sf-cart-item__media sf-cart-item__media--unavailable"
    : isOutOfStock
      ? "sf-cart-item__media sf-cart-item__media--muted"
      : "sf-cart-item__media";

  const mediaContent = canShowImage ? (
    <img
      src={imageUrl}
      alt={productName}
      width={112}
      height={84}
      loading={index < 2 ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailedUrl(imageUrl)}
    />
  ) : (
    <EyewearPlaceholderIcon />
  );

  return (
    <li className="sf-cart-item" data-item-id={item.item_id}>
      {productHref ? (
        <Link
          className={mediaClassName}
          to={productHref}
          aria-label={productName}
        >
          {mediaContent}
        </Link>
      ) : (
        <div className={mediaClassName} aria-hidden="true">
          {mediaContent}
        </div>
      )}

      <div className="sf-cart-item__body">
        <div className="sf-cart-item__top">
          {productHref ? (
            <Link className="sf-cart-item__title" to={productHref}>
              {productName}
            </Link>
          ) : (
            <span className="sf-cart-item__title">{productName}</span>
          )}
          <button
            type="button"
            className="sf-cart-icon-btn sf-cart-icon-btn--save"
            aria-label="Lưu lại sau"
            title="Lưu lại sau"
            disabled={saveDisabled}
            aria-disabled={saveDisabled}
            onClick={() => onSaveForLater(item.item_id)}
          >
            <HeartIcon />
          </button>
        </div>

        {variantLabel ? (
          <p className="sf-cart-item__meta">{variantLabel}</p>
        ) : null}

        {item.issue ? (
          <div
            className={
              isExceedsStock
                ? "sf-cart-item__alert sf-cart-item__alert--warn"
                : "sf-cart-item__alert sf-cart-item__alert--danger"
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
            ) : (
              <button
                type="button"
                className="sf-cart-item__alert-action"
                disabled={busy}
                onClick={() => onRemove(item.item_id)}
              >
                Xóa khỏi giỏ
              </button>
            )}
          </div>
        ) : null}

        <div className="sf-cart-item__controls">
          <QuantityStepper
            value={item.quantity}
            disabled={stepperDisabled}
            ariaLabel={`Số lượng ${productName}`}
            onChange={(nextQty) => onQuantityChange(item.item_id, nextQty)}
          />

          <div className="sf-cart-item__price">
            <span className="sf-cart-item__line-total">
              {formatCartPrice(item.line_total)}
            </span>
            {item.quantity > 1 ? (
              <span className="sf-cart-item__unit-price">
                {formatCartPrice(item.unit_price)} / chiếc
              </span>
            ) : null}
          </div>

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
    </li>
  );
}
