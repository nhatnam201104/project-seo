import { useState } from "react";
import { Link } from "react-router";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { formatCartPrice, isValidCartImageUrl } from "../lib/cart-format";
import { BagIcon, EyewearPlaceholderIcon } from "./CartIcons";

type CartEmptyStateProps = {
  recommendedProducts?: ReadonlyArray<ProductListItem>;
};

function RecommendedCard({ product }: { product: ProductListItem }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const href = `/products/${encodeURIComponent(product.slug)}`;
  const imageUrl = product.thumbnail_url?.trim() ?? "";
  const canShowImage = isValidCartImageUrl(imageUrl) && failedUrl !== imageUrl;

  return (
    <article className="sf-cart-rec-card">
      <Link className="sf-cart-rec-card__media" to={href} aria-label={product.name}>
        {canShowImage ? (
          <img
            src={imageUrl}
            alt={product.name}
            width={280}
            height={210}
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(imageUrl)}
          />
        ) : (
          <EyewearPlaceholderIcon />
        )}
      </Link>
      <div className="sf-cart-rec-card__body">
        <p className="sf-cart-rec-card__brand">{product.brand.name}</p>
        <h3 className="sf-cart-rec-card__title">
          <Link to={href}>{product.name}</Link>
        </h3>
        <p className="sf-cart-rec-card__price">
          {formatCartPrice(product.min_price)}
        </p>
      </div>
    </article>
  );
}

export function CartEmptyState({
  recommendedProducts = [],
}: CartEmptyStateProps) {
  const recommendations = recommendedProducts.slice(0, 4);

  return (
    <>
      <section className="sf-cart-empty" aria-labelledby="cart-empty-heading">
        <BagIcon size={40} />
        <h2 id="cart-empty-heading">Giỏ hàng của bạn đang trống</h2>
        <p>
          Khám phá bộ sưu tập gọng kính và kính râm tinh giản được chế tác dành
          riêng cho phong cách thường nhật của bạn.
        </p>
        <div className="sf-cart-empty__actions">
          <Link className="sf-btn" to="/products">
            Khám phá sản phẩm
          </Link>
          <Link className="sf-btn sf-btn--secondary" to="/categories">
            Xem danh mục
          </Link>
        </div>
      </section>

      {recommendations.length > 0 ? (
        <section className="sf-cart-recs" aria-labelledby="cart-recs-heading">
          <div className="sf-cart-recs__head">
            <h2 id="cart-recs-heading">Có thể bạn sẽ thích</h2>
            <Link className="sf-cart-recs__more" to="/products">
              Xem tất cả →
            </Link>
          </div>
          <div className="sf-cart-recs__grid">
            {recommendations.map((product) => (
              <RecommendedCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
