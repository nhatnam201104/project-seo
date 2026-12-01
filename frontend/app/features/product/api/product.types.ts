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

export type ProductReviewsPage = {
  content: ProductReview[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
