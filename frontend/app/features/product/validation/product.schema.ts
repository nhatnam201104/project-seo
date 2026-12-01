import { z } from "zod";

export const variantAttributeSchema = z.enum([
  "color",
  "size",
  "material",
  "lens_option",
]);

export type VariantAttribute = z.infer<typeof variantAttributeSchema>;

export const reviewStatusSchema = z.enum(["PENDING", "PUBLISHED", "HIDDEN"]);

export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

const idSchema = z.string().trim().min(1);
const slugSchema = z.string().trim().min(1).max(220);
const nameSchema = z.string().trim().min(1);
const dongSchema = z.number().int().nonnegative();
const ratingSchema = z.number().min(0).max(5);

export const productBrandSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
});

export const categoryCrumbSchema = z.object({
  id: idSchema,
  name: nameSchema,
  slug: slugSchema,
});

export const productCategorySchema = z.object({
  id: idSchema,
  name: nameSchema,
  slug: slugSchema,
  breadcrumb: z.array(categoryCrumbSchema).min(1),
});

export const productImageSchema = z.object({
  id: idSchema,
  url: z.string().trim().min(1),
  alt: z.string().nullable(),
  sort_order: z.number().int(),
});

export const productOptionsSchema = z.object({
  color: z.array(nameSchema),
  size: z.array(nameSchema),
  material: z.array(nameSchema),
  lens_option: z.array(nameSchema),
});

export const productVariantSchema = z.object({
  id: idSchema,
  sku: z.string().trim().min(1),
  color: nameSchema.nullable(),
  size: nameSchema.nullable(),
  material: nameSchema.nullable(),
  lens_option: nameSchema.nullable(),
  price: dongSchema,
  in_stock: z.boolean(),
});

export const productDetailSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: z.string().trim().min(1).max(200),
  description: z.string().nullable(),
  min_price: dongSchema,
  gender: z.string().nullable(),
  has_lens: z.boolean(),
  warranty_months: z.number().int().nonnegative(),
  rating_avg: ratingSchema,
  review_count: z.number().int().nonnegative(),
  thumbnail_url: z.string().nullable(),
  face_tags: z.array(nameSchema),
  meta_title: z.string().nullable().optional(),
  meta_description: z.string().nullable().optional(),
  og_image: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  brand: productBrandSchema,
  category: productCategorySchema,
  options: productOptionsSchema,
  images: z.array(productImageSchema),
  variants: z.array(productVariantSchema).min(1),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});

export const reviewUserSchema = z.object({
  id: idSchema,
  full_name: z.string().nullable(),
});

export const apiProductReviewSchema = z.object({
  id: idSchema,
  rating: z.number().int().min(1).max(5),
  content: z.string().nullable(),
  created_at: z.string().trim().min(1),
  status: reviewStatusSchema,
  user: reviewUserSchema,
});

export const productReviewSchema = apiProductReviewSchema.omit({ status: true });

export const productReviewsPayloadSchema = z.object({
  rating_avg: ratingSchema,
  total_reviews: z.number().int().nonnegative(),
  star_counts: z.record(z.string(), z.number().int().nonnegative()),
  items: z.array(productReviewSchema),
});
