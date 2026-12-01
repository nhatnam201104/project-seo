import { useState } from "react";
import { Link } from "react-router";
import type { SavedItem } from "../api/cart.types";
import {
  formatCartPrice,
  formatVariantLabel,
  isValidCartImageUrl,
} from "../lib/cart-format";
import { EyewearPlaceholderIcon, HeartIcon, TrashIcon } from "./CartIcons";

type SavedForLaterSectionProps = {
  items: ReadonlyArray<SavedItem>;
  isAuthenticated: boolean;
  mode?: "cart" | "account";
  pendingKeys?: Readonly<Record<string, boolean>>;
  onMoveToCart: (productId: string, variantId?: string | null) => void;
  onRemoveSaved: (productId: string) => void;
};

function SavedCard({
  item,
  busy,
  onMoveToCart,
  onRemoveSaved,
}: {
  item: SavedItem;
  busy: boolean;
  onMoveToCart: (productId: string, variantId?: string | null) => void;
  onRemoveSaved: (productId: string) => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const href = `/products/${encodeURIComponent(item.product_slug)}`;
  const variantLabel = formatVariantLabel(item);
  const imageUrl = item.thumbnail_url?.trim() ?? "";
  const canShowImage = isValidCartImageUrl(imageUrl) && failedUrl !== imageUrl;
  const isAvailable = item.in_stock && item.status === "AVAILABLE";
  const statusLabel =
    item.status === "UNAVAILABLE"
      ? "Ngừng kinh doanh"
      : !isAvailable
        ? "Tạm hết hàng"
        : null;

  return (
    <article className="sf-saved-card" data-product-id={item.product_id}>
      <div className="sf-saved-card__top">
        <Link
          className={
            isAvailable
              ? "sf-saved-card__media"
              : "sf-saved-card__media sf-cart-item__media--muted"
          }
          to={href}
          aria-label={item.product_name}
        >
          {canShowImage ? (
            <img
              src={imageUrl}
              alt={item.product_name}
              width={84}
              height={63}
              loading="lazy"
              decoding="async"
              onError={() => setFailedUrl(imageUrl)}
            />
          ) : (
            <EyewearPlaceholderIcon />
          )}
        </Link>

        <div className="sf-saved-card__info">
          <h3 className="sf-saved-card__title">
            <Link to={href}>{item.product_name}</Link>
          </h3>
          {variantLabel ? (
            <p className="sf-saved-card__meta">{variantLabel}</p>
          ) : null}
          <p className="sf-saved-card__price">
            {formatCartPrice(item.unit_price)}
          </p>
          {statusLabel ? (
            <p className="sf-saved-card__status">{statusLabel}</p>
          ) : null}
        </div>
      </div>

      <div className="sf-saved-card__actions">
        <button
          type="button"
          className="sf-btn sf-btn--secondary sf-btn--sm"
          disabled={!isAvailable || busy}
          aria-disabled={!isAvailable || busy}
          onClick={() => onMoveToCart(item.product_id, item.variant_id)}
        >
          {statusLabel ?? "Chuyển vào giỏ"}
        </button>
        <button
          type="button"
          className="sf-cart-icon-btn sf-cart-icon-btn--remove"
          aria-label={`Xóa ${item.product_name} khỏi danh sách đã lưu`}
          title="Xóa"
          disabled={busy}
          aria-disabled={busy}
          onClick={() => onRemoveSaved(item.product_id)}
        >
          <TrashIcon />
        </button>
      </div>
    </article>
  );
}

export function SavedForLaterSection({
  items,
  isAuthenticated,
  mode = "cart",
  pendingKeys = {},
  onMoveToCart,
  onRemoveSaved,
}: SavedForLaterSectionProps) {
  if (mode === "account") {
    return (
      <section className="sp-panel sp-orders" aria-labelledby="saved-panel">
        <h2 id="saved-panel">Sản phẩm đã lưu</h2>
        {items.length === 0 ? (
          <div className="sp-orders__empty">
            <HeartIcon size={32} />
            <p className="sp-panel__name">Chưa có sản phẩm đã lưu</p>
            <p>Các sản phẩm bạn lưu lại sẽ hiển thị tại đây để tiện theo dõi.</p>
            <Link className="sp-btn sp-btn--sm" to="/products">
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <div className="sf-saved-grid">
            {items.map((item) => {
              const busy = Boolean(
                pendingKeys[`move:${item.product_id}`] ||
                  pendingKeys[`remove-saved:${item.product_id}`],
              );
              return (
                <SavedCard
                  key={item.id}
                  item={item}
                  busy={busy}
                  onMoveToCart={onMoveToCart}
                  onRemoveSaved={onRemoveSaved}
                />
              );
            })}
          </div>
        )}
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="sf-saved-section" aria-labelledby="saved-guest-heading">
        <h2 id="saved-guest-heading" className="sr-only">
          Đã lưu để mua sau
        </h2>
        <div className="sf-saved-guest">
          <p>
            Đăng nhập để lưu sản phẩm và đồng bộ danh sách mua sau trên mọi
            thiết bị.
          </p>
          <Link
            className="sf-btn sf-btn--secondary sf-btn--sm"
            to="/login?redirectTo=%2Fcart"
          >
            Đăng nhập
          </Link>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="sf-saved-section" aria-labelledby="saved-heading">
      <div className="sf-saved-section__head">
        <h2 id="saved-heading">Đã lưu để mua sau ({items.length})</h2>
        <Link className="sf-saved-section__link" to="/account?tab=saved">
          Quản lý trong tài khoản →
        </Link>
      </div>
      <div className="sf-saved-grid">
        {items.map((item) => {
          const busy = Boolean(
            pendingKeys[`move:${item.product_id}`] ||
              pendingKeys[`remove-saved:${item.product_id}`],
          );
          return (
            <SavedCard
              key={item.id}
              item={item}
              busy={busy}
              onMoveToCart={onMoveToCart}
              onRemoveSaved={onRemoveSaved}
            />
          );
        })}
      </div>
    </section>
  );
}
