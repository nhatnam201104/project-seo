import {
  isApiError,
  unwrapData,
  type ApiEnvelope,
  type AxiosInstance,
} from "~/core/api";
import { PRODUCT_ENDPOINTS } from "~/features/admin-products/api/product.endpoints";
import {
  productDetailSchema,
  productReviewsPayloadSchema,
} from "../validation/product.schema";
import {
  emptyProductReviewsPage,
  type ProductDetail,
  type ProductReviewsPage,
  type ProductStarCounts,
} from "./product.types";

export type ReviewPageParams = {
  rating?: number;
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

function normalizeStarCounts(
  raw: Record<string, number>,
): ProductStarCounts {
  return {
    "5": raw["5"] ?? 0,
    "4": raw["4"] ?? 0,
    "3": raw["3"] ?? 0,
    "2": raw["2"] ?? 0,
    "1": raw["1"] ?? 0,
  };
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
  client: AxiosInstance,
  slug: string,
  params: ReviewPageParams = {},
  signal?: AbortSignal,
): Promise<ProductReviewsPage> {
  const normalized = normalizeSlug(slug);
  const size = clamp(
    Math.trunc(params.size ?? DEFAULT_REVIEW_PAGE_SIZE),
    1,
    MAX_REVIEW_PAGE_SIZE,
  );
  const page = Math.max(Math.trunc(params.page ?? 0), 0);
  const rating =
    typeof params.rating === "number" &&
    Number.isInteger(params.rating) &&
    params.rating >= 1 &&
    params.rating <= 5
      ? params.rating
      : undefined;

  if (!normalized) {
    return { ...emptyProductReviewsPage(size), page };
  }

  const res = await client.get<ApiEnvelope<unknown>>(
    PRODUCT_ENDPOINTS.reviews(normalized),
    {
      params: {
        ...(rating !== undefined ? { rating } : {}),
        page,
        size,
      },
      signal,
    },
  );
  const payload = productReviewsPayloadSchema.parse(unwrapData(res.data));
  const pagination = res.data.pagination;

  return {
    rating_avg: payload.rating_avg,
    total_reviews: payload.total_reviews,
    star_counts: normalizeStarCounts(payload.star_counts),
    content: payload.items,
    page: pagination?.page ?? page,
    size: pagination?.size ?? size,
    totalElements: pagination?.totalElements ?? payload.items.length,
    totalPages: pagination?.totalPages ?? (payload.items.length > 0 ? 1 : 0),
  };
}
