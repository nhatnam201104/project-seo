import { useState } from "react";
import { Link } from "react-router";
import type {
  ProductDetail,
  ProductVariant,
  VariantAttribute,
} from "~/features/product/api/product.types";
import {
  formatProductGender,
  formatProductPrice,
  formatProductRating,
  formatWarranty,
} from "~/features/product/lib/product-format";
import {
  initialChoice,
  resolveSelection,
  type VariantChoice,
} from "~/features/product/lib/product-variant";
import { QuantityStepper } from "~/features/cart/components/QuantityStepper";
import { ProductOptionGroups } from "./ProductOptionGroups";
import { ProductStars } from "./ProductStars";

type ProductBuyBoxProps = {
  product: ProductDetail;
  onAddToCart: (variant: ProductVariant, quantity: number) => void;
  adding?: boolean;
};

const UNSET = "—";

export function ProductBuyBox({
  product,
  onAddToCart,
  adding = false,
}: ProductBuyBoxProps) {
  const [choice, setChoice] = useState<VariantChoice>(() =>
    initialChoice(product),
  );
  const [quantity, setQuantity] = useState(1);
  const selection = resolveSelection(product, choice);
  const ratingLabel = formatProductRating(product.rating_avg);
  const hasReviews = product.review_count > 0;

  const pick = (attr: VariantAttribute, value: string) => {
    setChoice((current) => ({ ...current, [attr]: value }));
  };

  const addCurrentVariant = () => {
    if (selection.variant && selection.inStock && !adding) {
      onAddToCart(selection.variant, quantity);
    }
  };

  let stockLabel = "Còn hàng";
  let hint = "";
  let buttonLabel = "Thêm vào giỏ";
  if (!selection.variant) {
    stockLabel = "Hết hàng";
    hint = "Sản phẩm tạm hết hàng.";
    buttonLabel = "Hết hàng";
  } else if (!selection.inStock) {
    stockLabel = "Hết hàng";
    hint = "Tổ hợp này đã hết hàng. Hãy chọn màu hoặc size khác.";
    buttonLabel = "Hết hàng";
  }

  return (
    <section className="sf-buybox" aria-labelledby={`${product.id}-title`}>
      <p className="sf-buybox__brand">
        <Link to={`/brands/${encodeURIComponent(product.brand.slug)}`}>
          {product.brand.name}
        </Link>
      </p>
      <h1 className="sf-buybox__title" id={`${product.id}-title`}>
        {product.name}
      </h1>
      <div className="sf-buybox__rating">
        {hasReviews ? (
          <>
            <ProductStars
              rating={product.rating_avg}
              label={`Đánh giá ${ratingLabel}`}
            />
            <b>{ratingLabel}</b>
            <a href="#product-reviews">
              {product.review_count.toLocaleString("vi-VN")} đánh giá
            </a>
          </>
        ) : (
          <span className="sf-buybox__rating-empty">Chưa có đánh giá</span>
        )}
      </div>

      <p className="sf-buybox__price">
        {selection.variant ? null : (
          <span className="sf-buybox__price-prefix">Từ</span>
        )}
        <span>
          {formatProductPrice(
            selection.variant?.price ?? product.min_price,
          )}
        </span>
      </p>

      <dl className="sf-specs">
        <div>
          <dt>Giới tính</dt>
          <dd>{formatProductGender(product.gender) || UNSET}</dd>
        </div>
        <div>
          <dt>Bảo hành</dt>
          <dd>{formatWarranty(product.warranty_months)}</dd>
        </div>
        <div>
          <dt>Tròng</dt>
          <dd>
            {product.has_lens
              ? "Đã kèm tròng"
              : "Chưa kèm, chọn loại tròng bên dưới"}
          </dd>
        </div>
        <div>
          <dt>Phù hợp khuôn mặt</dt>
          <dd>{product.face_tags.join(", ") || UNSET}</dd>
        </div>
      </dl>

      <ProductOptionGroups
        product={product}
        choice={choice}
        unselectable={selection.unselectable}
        onPick={pick}
      />

      <p
        className={
          selection.inStock
            ? "sf-buybox__stock"
            : "sf-buybox__stock sf-buybox__stock--out"
        }
        aria-live="polite"
      >
        {stockLabel}
      </p>
      {selection.variant ? (
        <p className="sf-buybox__sku">
          Mã sản phẩm: {selection.variant.sku}
        </p>
      ) : null}
      <div className="sf-buybox__purchase">
        <QuantityStepper
          value={quantity}
          min={1}
          max={99}
          disabled={!selection.inStock || adding}
          variant="buybox"
          ariaLabel="Số lượng"
          onChange={setQuantity}
        />
        <button
          type="button"
          className="sf-buybox__add"
          disabled={!selection.inStock || adding}
          aria-disabled={!selection.inStock || adding}
          onClick={addCurrentVariant}
        >
          {adding ? "Đang thêm..." : buttonLabel}
        </button>
      </div>
      <p className="sf-buybox__hint" aria-live="polite">
        {hint}
      </p>
    </section>
  );
}
