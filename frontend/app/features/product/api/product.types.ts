import type { z } from "zod";
import type {
  apiProductReviewSchema,
  productBrandSchema,
  productCategorySchema,
  productDetailSchema,
  productImageSchema,
  productOptionsSchema,
  productVariantSchema,
} from "../validation/product.schema";

export type { VariantAttribute, ReviewStatus } from "../validation/product.schema";

export type ProductBrand = z.infer<typeof productBrandSchema>;

export type ProductCategory = z.infer<typeof productCategorySchema>;

export type ProductImage = z.infer<typeof productImageSchema>;

export type ProductOptions = z.infer<typeof productOptionsSchema>;

export type ProductVariant = z.infer<typeof productVariantSchema>;

export type ProductDetail = z.infer<typeof productDetailSchema>;

export type ApiProductReview = z.infer<typeof apiProductReviewSchema>;

export type ProductReview = Omit<ApiProductReview, "status">;

export type ProductStarCounts = {
  "5": number;
  "4": number;
  "3": number;
  "2": number;
  "1": number;
};

export const EMPTY_STAR_COUNTS: ProductStarCounts = {
  "5": 0,
  "4": 0,
  "3": 0,
  "2": 0,
  "1": 0,
};

export type ProductReviewsPage = {
  rating_avg: number;
  total_reviews: number;
  star_counts: ProductStarCounts;
  content: ProductReview[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export function emptyProductReviewsPage(size = 5): ProductReviewsPage {
  return {
    rating_avg: 0,
    total_reviews: 0,
    star_counts: { ...EMPTY_STAR_COUNTS },
    content: [],
    page: 0,
    size,
    totalElements: 0,
    totalPages: 0,
  };
}
