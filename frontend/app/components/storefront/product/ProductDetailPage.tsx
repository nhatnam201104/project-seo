import type {
  ProductDetail,
  ProductReviewsPage,
  ProductVariant,
} from "~/features/product/api/product.types";
import { ProductBreadcrumb } from "./ProductBreadcrumb";
import { ProductBuyBox } from "./ProductBuyBox";
import { ProductDescription } from "./ProductDescription";
import { ProductGallery } from "./ProductGallery";
import { ProductReviews } from "./ProductReviews";
import "./product.css";

type ProductDetailPageProps = {
  product: ProductDetail;
  reviews: ProductReviewsPage;
  onAddToCart: (variant: ProductVariant) => void;
};

export function ProductDetailPage({
  product,
  reviews,
  onAddToCart,
}: ProductDetailPageProps) {
  return (
    <section className="sf-product" aria-labelledby={`${product.id}-title`}>
      <div className="sf-product__container">
        <ProductBreadcrumb category={product.category} />
        <div className="sf-product__layout">
          <ProductGallery images={product.images} />
          <ProductBuyBox product={product} onAddToCart={onAddToCart} />
        </div>
        <div className="sf-product__sections">
          <ProductDescription product={product} />
          <ProductReviews product={product} reviews={reviews} />
        </div>
      </div>
    </section>
  );
}
