import {
  isApiError,
  unwrapData,
  type ApiEnvelope,
  type AxiosInstance,
} from "~/core/api";
import { PRODUCT_ENDPOINTS } from "~/features/admin-products/api/product.endpoints";
import { productDetailSchema } from "../validation/product.schema";
import type { ProductDetail, ProductReviewsPage } from "./product.types";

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

function bySortOrder(
  a: { sort_order: number },
  b: { sort_order: number },
): number {
  return a.sort_order - b.sort_order;
}

function sortImages<T extends { sort_order: number }>(
  images: readonly T[],
): T[] {
  return [...images].sort(bySortOrder);
}

export async function getProductDetail(
  client: AxiosInstance,
  slug: string,
  signal?: AbortSignal,
): Promise<ProductDetail | null> {
  const normalized = normalizeSlug(slug);
  if (!normalized) return null;

  try {
    const res = await client.get<ApiEnvelope<unknown>>(
      PRODUCT_ENDPOINTS.bySlug(normalized),
      { signal },
    );
    const raw = unwrapData(res.data);
    const product = productDetailSchema.parse(raw);
    return { ...product, images: sortImages(product.images) };
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getProductReviews(
  _slug: string,
  params: ReviewPageParams = {},
): Promise<ProductReviewsPage> {
  const size = clamp(
    Math.trunc(params.size ?? DEFAULT_REVIEW_PAGE_SIZE),
    1,
    MAX_REVIEW_PAGE_SIZE,
  );
  const page = Math.max(Math.trunc(params.page ?? 0), 0);

  return {
    content: [],
    page,
    size,
    totalElements: 0,
    totalPages: 0,
  };
}
