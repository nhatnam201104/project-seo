import type { CSSProperties } from "react";
import { ratingFillPercent } from "~/features/product/lib/product-format";

const STAR_PATH =
  "m12 2.75 2.95 5.98 6.6.96-4.78 4.65 1.13 6.58L12 17.86l-5.9 3.06 1.13-6.58-4.78-4.65 6.6-.96z";
const STAR_COUNT = 5;

function Star({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      className={filled ? "sf-star sf-star--filled" : "sf-star"}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

function StarRow() {
  return (
    <>
      {Array.from({ length: STAR_COUNT }, (_, index) => (
        <Star key={index} />
      ))}
    </>
  );
}

export function ProductStars({
  rating,
  label,
  small = false,
}: {
  rating: number;
  label: string;
  small?: boolean;
}) {
  const style = {
    "--fill": `${ratingFillPercent(rating)}%`,
  } as CSSProperties;
  return (
    <span
      className={small ? "sf-stars sf-stars--sm" : "sf-stars"}
      role="img"
      aria-label={label}
      style={style}
    >
      <span className="sf-stars__row" aria-hidden="true">
        <StarRow />
      </span>
      <span className="sf-stars__row sf-stars__row--fill" aria-hidden="true">
        <StarRow />
      </span>
    </span>
  );
}

export function ReviewStars({ rating, label }: { rating: number; label: string }) {
  return (
    <span className="sf-stars sf-stars--sm" role="img" aria-label={label}>
      <span className="sf-stars__row" aria-hidden="true">
        {Array.from({ length: STAR_COUNT }, (_, index) => (
          <Star key={index} filled={index < rating} />
        ))}
      </span>
    </span>
  );
}
