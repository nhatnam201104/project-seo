import type {
  ProductDetail,
  ProductReview,
  ProductReviewsPage,
} from "~/features/product/api/product.types";
import {
  formatProductRating,
  formatReviewDate,
} from "~/features/product/lib/product-format";
import { ProductStars, ReviewStars } from "./ProductStars";

const ANONYMOUS_REVIEWER = "Khách hàng";

function ProductReviewItem({ review }: { review: ProductReview }) {
  const author = review.user.full_name?.trim() || ANONYMOUS_REVIEWER;
  return (
    <article className="sf-review">
      <div className="sf-review__head">
        <span className="sf-review__author">{author}</span>
        <ReviewStars rating={review.rating} label={`${review.rating} sao`} />
        <time className="sf-review__date" dateTime={review.created_at}>
          {formatReviewDate(review.created_at)}
        </time>
      </div>
      {review.content ? (
        <p className="sf-review__body">{review.content}</p>
      ) : null}
    </article>
  );
}

export function ProductReviews({
  product,
  reviews,
}: {
  product: ProductDetail;
  reviews: ProductReviewsPage;
}) {
  const titleId = `${product.id}-reviews-title`;
  const ratingLabel = formatProductRating(product.rating_avg);

  return (
    <section
      className="sf-product__section sf-reviews"
      id="product-reviews"
      aria-labelledby={titleId}
    >
      <h2 className="sf-product__section-title" id={titleId}>
        Đánh giá{product.review_count > 0 ? ` (${product.review_count})` : ""}
      </h2>
      {reviews.content.length === 0 ? (
        <p className="sf-reviews__empty">
          Chưa có đánh giá nào cho sản phẩm này.
        </p>
      ) : (
        <>
          <div className="sf-reviews__summary">
            <ProductStars
              rating={product.rating_avg}
              label={`Đánh giá ${ratingLabel}`}
            />
            <span className="sf-reviews__score">{ratingLabel}</span>
            <span className="sf-reviews__count">
              {product.review_count.toLocaleString("vi-VN")} đánh giá
            </span>
          </div>
          <div className="sf-reviews__list">
            {reviews.content.map((review) => (
              <ProductReviewItem key={review.id} review={review} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
