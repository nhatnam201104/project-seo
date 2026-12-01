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
const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

type ProductReviewsProps = {
  product: ProductDetail;
  reviews: ProductReviewsPage;
  activeRating?: number | null;
  onSelectRating?: (rating: number | null) => void;
  onSelectPage?: (page: number) => void;
};

function ProductReviewItem({ review }: { review: ProductReview }) {
  const author = review.user.full_name?.trim() || ANONYMOUS_REVIEWER;
  return (
    <li className="pdp-review-item">
      <div className="pdp-review-item__head">
        <div className="pdp-review-item__author-wrap">
          <span className="pdp-review-item__author">{author}</span>
          <ReviewStars rating={review.rating} label={`${review.rating} sao`} />
        </div>
        <time className="pdp-review-item__date" dateTime={review.created_at}>
          {formatReviewDate(review.created_at)}
        </time>
      </div>
      {review.content ? (
        <p className="pdp-review-item__text">{review.content}</p>
      ) : null}
    </li>
  );
}

export function ProductReviews({
  product,
  reviews,
  activeRating = null,
  onSelectRating,
  onSelectPage,
}: ProductReviewsProps) {
  const titleId = `${product.id}-reviews-title`;
  const starCounts = reviews.star_counts ?? {
    "5": 0,
    "4": 0,
    "3": 0,
    "2": 0,
    "1": 0,
  };
  const totalReviews =
    (reviews.total_reviews ?? 0) > 0
      ? reviews.total_reviews
      : Math.max(product.review_count, reviews.totalElements);
  const displayRatingAvg =
    (reviews.total_reviews ?? 0) > 0 ? reviews.rating_avg : product.rating_avg;
  const ratingLabel = formatProductRating(displayRatingAvg);
  const currentPage = reviews.page + 1;
  const hasAnyReviews = totalReviews > 0;

  return (
    <section
      className="pdp-section"
      id="product-reviews"
      aria-labelledby={titleId}
    >
      <p className="pdp-section__eyebrow">ĐÁNH GIÁ TỪ KHÁCH HÀNG</p>
      <h2 className="pdp-section__title" id={titleId}>
        Đánh giá sản phẩm
        {hasAnyReviews ? ` (${totalReviews.toLocaleString("vi-VN")})` : ""}
      </h2>

      <div className="pdp-reviews-card">
        {!hasAnyReviews ? (
          <p className="pdp-reviews__empty">
            Chưa có đánh giá nào cho sản phẩm này.
          </p>
        ) : (
          <>
            <div className="pdp-reviews-summary">
              <div className="pdp-reviews-score">
                <strong>{ratingLabel}</strong>
                <ProductStars
                  rating={displayRatingAvg}
                  label={`Đánh giá ${ratingLabel}`}
                />
                <span>
                  Dựa trên {totalReviews.toLocaleString("vi-VN")} đánh giá
                </span>
              </div>

              <div className="pdp-star-bars" aria-label="Phân bổ số sao">
                {STAR_LEVELS.map((star) => {
                  const key = String(star) as keyof typeof starCounts;
                  const count = starCounts[key] ?? 0;
                  const percent =
                    totalReviews > 0
                      ? Math.round((count / totalReviews) * 100)
                      : 0;
                  return (
                    <div key={star} className="pdp-star-bar">
                      <span>{star} sao</span>
                      <div className="pdp-star-bar__track">
                        <div
                          className="pdp-star-bar__fill"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span>{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="pdp-review-filters"
              role="group"
              aria-label="Lọc đánh giá theo số sao"
            >
              <button
                type="button"
                className="pdp-review-pill"
                aria-pressed={activeRating === null}
                onClick={() => onSelectRating?.(null)}
              >
                Tất cả ({totalReviews})
              </button>
              {STAR_LEVELS.map((star) => {
                const key = String(star) as keyof typeof starCounts;
                const count = starCounts[key] ?? 0;
                return (
                  <button
                    key={star}
                    type="button"
                    className="pdp-review-pill"
                    aria-pressed={activeRating === star}
                    onClick={() => onSelectRating?.(star)}
                  >
                    {star} sao ({count})
                  </button>
                );
              })}
            </div>

            {reviews.content.length === 0 ? (
              <div className="pdp-reviews__filtered-empty">
                <p className="pdp-reviews__empty">
                  {activeRating !== null
                    ? `Chưa có đánh giá ${activeRating} sao cho sản phẩm này.`
                    : "Chưa có đánh giá nào cho sản phẩm này."}
                </p>
                {activeRating !== null && onSelectRating ? (
                  <button
                    type="button"
                    className="wl-btn-ghost"
                    onClick={() => onSelectRating(null)}
                  >
                    Xem tất cả đánh giá
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <ul className="pdp-review-list">
                  {reviews.content.map((review) => (
                    <ProductReviewItem key={review.id} review={review} />
                  ))}
                </ul>

                {reviews.totalPages > 1 && onSelectPage ? (
                  <nav
                    className="pdp-reviews__pagination"
                    aria-label="Phân trang đánh giá"
                  >
                    <button
                      type="button"
                      className="wl-btn-ghost"
                      disabled={currentPage <= 1}
                      onClick={() => onSelectPage(currentPage - 1)}
                    >
                      ← Trang trước
                    </button>
                    <span className="pdp-reviews__page-info">
                      Trang {currentPage} / {reviews.totalPages}
                    </span>
                    <button
                      type="button"
                      className="wl-btn-ghost"
                      disabled={currentPage >= reviews.totalPages}
                      onClick={() => onSelectPage(currentPage + 1)}
                    >
                      Trang sau →
                    </button>
                  </nav>
                ) : null}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
