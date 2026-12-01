import { useState } from "react";
import { Link } from "react-router";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import {
  isValidProductImageUrl,
  productInitials,
} from "~/features/admin-products/lib/product-meta";
import { formatVnd } from "~/lib/format";

interface ProductCardProps {
  readonly product: ProductListItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageUrl = product.thumbnail_url?.trim() ?? "";
  const canShowImage =
    isValidProductImageUrl(imageUrl) && failedUrl !== imageUrl;
  const detailHref = `/products/${encodeURIComponent(product.slug)}`;

  return (
    <article className="sf-prod-card">
      <Link
        className="sf-prod-card__media"
        to={detailHref}
        aria-label={product.name}
      >
        {canShowImage ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            onError={() => setFailedUrl(imageUrl)}
          />
        ) : (
          <span className="sf-prod-card__initials" aria-hidden="true">
            {productInitials(product.name)}
          </span>
        )}
        <span
          className={
            product.in_stock
              ? "sf-prod-card__badge"
              : "sf-prod-card__badge sf-prod-card__badge--out"
          }
        >
          {product.in_stock ? "Còn hàng" : "Hết hàng"}
        </span>
      </Link>

      <div className="sf-prod-card__body">
        <div className="sf-prod-card__taxonomy">
          <Link to={`/brands/${encodeURIComponent(product.brand.slug)}`}>
            {product.brand.name}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{product.category.name}</span>
        </div>

        <h2>
          <Link to={detailHref}>{product.name}</Link>
        </h2>

        <p className="sf-prod-card__price">
          <span>Từ</span>
          <strong>{formatVnd(product.min_price)}</strong>
        </p>
      </div>

      <div className="sf-prod-card__foot">
        <span className="sf-prod-card__variants">
          {product.variant_count.toLocaleString("vi-VN")} phiên bản
        </span>
        <Link className="sf-prod-card__link" to={detailHref}>
          Xem chi tiết →
        </Link>
      </div>
    </article>
  );
}
