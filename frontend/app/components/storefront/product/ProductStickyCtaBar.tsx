import { useEffect, useState, type RefObject } from "react";
import type {
  ProductDetail,
  ProductVariant,
} from "~/features/product/api/product.types";
import {
  formatProductPrice,
  formatProductSize,
} from "~/features/product/lib/product-format";
import type { SelectionState } from "~/features/product/lib/product-variant";

type ProductStickyCtaBarProps = {
  product: ProductDetail;
  selection: SelectionState;
  quantity: number;
  adding?: boolean;
  sentinelRef: RefObject<HTMLDivElement | null>;
  onAddToCart: (variant: ProductVariant, quantity: number) => void;
};

function summarizeVariant(variant: ProductVariant | null): string {
  if (!variant) return "Tạm hết hàng";
  const parts: string[] = [];
  if (variant.color) parts.push(variant.color);
  if (variant.size) parts.push(formatProductSize(variant.size));
  if (variant.material) parts.push(variant.material);
  if (variant.lens_option) parts.push(variant.lens_option);
  return parts.join(" · ");
}

export function ProductStickyCtaBar({
  product,
  selection,
  quantity,
  adding = false,
  sentinelRef,
  onAddToCart,
}: ProductStickyCtaBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setVisible(!entry.isIntersecting);
        }
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [sentinelRef]);

  const canAdd = Boolean(selection.variant && selection.inStock && !adding);
  const priceText = formatProductPrice(
    selection.variant?.price ?? product.min_price,
  );
  const buttonText = adding
    ? "Đang thêm..."
    : selection.inStock
      ? "Thêm vào giỏ hàng"
      : "Hết hàng";

  return (
    <div
      className={visible ? "pdp-sticky-cta is-visible" : "pdp-sticky-cta"}
      role="region"
      aria-label="Thanh mua nhanh"
      aria-hidden={!visible}
    >
      <div className="wl-container pdp-sticky-cta__inner">
        <div className="pdp-sticky-cta__info">
          <p className="pdp-sticky-cta__name">{product.name}</p>
          <p className="pdp-sticky-cta__meta">
            {summarizeVariant(selection.variant)}
          </p>
        </div>

        <div className="pdp-sticky-cta__right">
          <span className="pdp-sticky-cta__price">{priceText}</span>
          <button
            type="button"
            className="wl-btn-primary"
            disabled={!canAdd}
            tabIndex={visible ? 0 : -1}
            onClick={() => {
              if (selection.variant && canAdd) {
                onAddToCart(selection.variant, quantity);
              }
            }}
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  );
}
