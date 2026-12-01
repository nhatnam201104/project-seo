import { useRef } from "react";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";

type ProductRelatedCarouselProps = {
  productId: string;
  products: readonly ProductListItem[];
};

const SCROLL_STEP_PX = 320;

export function ProductRelatedCarousel({
  productId,
  products,
}: ProductRelatedCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (products.length === 0) {
    return null;
  }

  const headingId = `${productId}-related-heading`;

  const scrollTrack = (delta: number) => {
    trackRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <section className="pdp-section" aria-labelledby={headingId}>
      <div className="pdp-related__head">
        <div>
          <p className="pdp-section__eyebrow">GỢI Ý CHO BẠN</p>
          <h2 className="pdp-section__title" id={headingId}>
            Sản phẩm tương tự
          </h2>
        </div>
        <div className="pdp-related__arrows">
          <button
            type="button"
            className="pdp-arrow-btn"
            aria-label="Cuộn trái sản phẩm tương tự"
            onClick={() => scrollTrack(-SCROLL_STEP_PX)}
          >
            ←
          </button>
          <button
            type="button"
            className="pdp-arrow-btn"
            aria-label="Cuộn phải sản phẩm tương tự"
            onClick={() => scrollTrack(SCROLL_STEP_PX)}
          >
            →
          </button>
        </div>
      </div>

      <div ref={trackRef} className="pdp-related__track">
        {products.map((item) => (
          <ProductCard
            key={item.id}
            product={item}
            headingLevel="h3"
            showQuickAdd={false}
            showWishlist={false}
          />
        ))}
      </div>
    </section>
  );
}
