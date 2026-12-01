const priceFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

const MAX_RATING = 5;

const ISO_DATE = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/;

export function formatProductPrice(dong: number): string {
  return `${priceFormatter.format(dong)} ₫`;
}

export function formatProductRating(rating: number): string {
  return `${rating.toFixed(1)}/${MAX_RATING}`;
}

export function ratingFillPercent(rating: number): number {
  const bounded = Math.min(Math.max(rating, 0), MAX_RATING);
  return Math.round((bounded / MAX_RATING) * 100);
}

export function formatReviewDate(iso: string): string {
  const { day, month, year } = ISO_DATE.exec(iso)?.groups ?? {};
  if (!day || !month || !year) return iso;
  return `${day}/${month}/${year}`;
}

export function formatWarranty(months: number): string {
  return months > 0 ? `${months} tháng` : "Không có";
}

const GENDER_LABELS: Readonly<Record<string, string>> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  UNISEX: "Unisex",
};

export function formatProductGender(gender: string | null): string {
  if (!gender) return "";
  return GENDER_LABELS[gender.trim().toUpperCase()] ?? gender;
}

const SIZE_BOX_SEPARATOR = /\s*\u25a1\s*/g;

export function formatProductSize(size: string): string {
  return size.replace(SIZE_BOX_SEPARATOR, "–");
}
