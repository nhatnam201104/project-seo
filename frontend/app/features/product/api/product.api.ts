import { productDetailSchema, productReviewSchema } from "../validation/product.schema";
import { PRODUCT_FIXTURES, PRODUCT_REVIEW_FIXTURES } from "./product.fixture";
import type {
  ProductDetail,
  ProductReviewsPage,
} from "./product.types";

export type ReviewPageParams = {
  page?: number;
  size?: number;
};

export const DEFAULT_REVIEW_PAGE_SIZE = 5;
const MAX_REVIEW_PAGE_SIZE = 50;

function normalizeSlug(slug: string): string {
  return slug.trim();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function bySortOrder(a: { sort_order: number }, b: { sort_order: number }): number {
  return a.sort_order - b.sort_order;
}

function sortImages<T extends { sort_order: number }>(images: readonly T[]): T[] {
  return [...images].sort(bySortOrder);
}

export async function getProductDetail(
  slug: string,
): Promise<ProductDetail | null> {
  const normalized = normalizeSlug(slug);
  if (!normalized) return null;
  const found = PRODUCT_FIXTURES.find((product) => product.slug === normalized);
  if (!found) return null;
  const product = productDetailSchema.parse(found);
  return { ...product, images: sortImages(product.images) };
}

export async function getProductReviews(
  slug: string,
  params: ReviewPageParams = {},
): Promise<ProductReviewsPage> {
  const size = clamp(
    Math.trunc(params.size ?? DEFAULT_REVIEW_PAGE_SIZE),
    1,
    MAX_REVIEW_PAGE_SIZE,
  );
  const page = Math.max(Math.trunc(params.page ?? 0), 0);
  const fixture = PRODUCT_REVIEW_FIXTURES[normalizeSlug(slug)];
  const published = [...(fixture?.items ?? [])]
    .filter((item) => item.status === "PUBLISHED")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((item) => productReviewSchema.parse(item));
  const totalElements = fixture?.total ?? 0;
  const start = page * size;

  return {
    content: published.slice(start, start + size),
    page,
    size,
    totalElements,
    totalPages: Math.ceil(totalElements / size),
  };
}
