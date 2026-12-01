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
  onAddToCart: (variant: ProductVariant, quantity: number) => void;
  adding?: boolean;
};

export function ProductDetailPage({
  product,
  reviews,
  onAddToCart,
  adding = false,
}: ProductDetailPageProps) {
  return (
    <div className="sf-product">
      <div className="sf-product__container">
        <ProductBreadcrumb category={product.category} />
        <div className="sf-product__layout">
          <ProductGallery images={product.images} productName={product.name} />
          <ProductBuyBox
            product={product}
            onAddToCart={onAddToCart}
            adding={adding}
          />
        </div>
        <div className="sf-product__sections">
          <ProductDescription product={product} />
          <ProductReviews product={product} reviews={reviews} />
        </div>
      </div>
    </div>
  );
}
