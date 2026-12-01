import type { PageParams } from "~/core/api";
import type { EntityStatus } from "~/core/domain/enums";

export type ProductStatus = EntityStatus;

export type ProductGender = "MALE" | "FEMALE" | "UNISEX";

export type ProductSort =
  | "createdAt,desc"
  | "createdAt,asc"
  | "updatedAt,desc"
  | "updatedAt,asc"
  | "minPrice,asc"
  | "minPrice,desc"
  | "name,asc"
  | "name,desc"
  | "ratingAvg,desc";

export type ProductBrandSummary = {
  id: string;
  name: string;
  slug: string;
};

export type ProductCategorySummary = {
  id: string;
  name: string;
  slug: string;
};

export type ProductCategoryCrumb = {
  id: string;
  name: string;
  slug: string;
};

export type ProductCategoryDetail = ProductCategorySummary & {
  breadcrumb: ProductCategoryCrumb[];
};

export type AdminProductOptions = {
  color: string[];
  size: string[];
  material: string[];
  lens_option: string[];
};

export type AdminProductImage = {
  id: string;
  url: string;
  alt: string | null;
  sort_order: number;
};

export type AdminProductVariant = {
  id: string;
  sku: string;
  color: string | null;
  size: string | null;
  material: string | null;
  lens_option: string | null;
  price: number;
  in_stock: boolean;
  stock_qty?: number;
};

export type ProductListItem = {
  id: string;
  slug: string;
  name: string;
  thumbnail_url: string | null;
  min_price: number;
  gender: string | null;
  has_lens: boolean;
  warranty_months: number;
  rating_avg: number;
  review_count: number;
  in_stock: boolean;
  variant_count: number;
  total_stock?: number;
  status: ProductStatus;
  brand: ProductBrandSummary;
  category: ProductCategorySummary;
  created_at: string | null;
  updated_at: string | null;
};

export type AdminProductDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  min_price: number;
  gender: string | null;
  has_lens: boolean;
  warranty_months: number;
  rating_avg: number;
  review_count: number;
  thumbnail_url: string | null;
  face_tags: string[];
  meta_title: string | null;
  meta_description: string | null;
  og_image: string | null;
  status: ProductStatus;
  brand: ProductBrandSummary;
  category: ProductCategoryDetail;
  options: AdminProductOptions;
  images: AdminProductImage[];
  variants: AdminProductVariant[];
  created_at: string | null;
  updated_at: string | null;
};

export type ProductImageInput = {
  url: string;
  alt: string | null;
  sort_order: number;
};

export type ProductVariantInput = {
  id: string | null;
  sku: string;
  color: string | null;
  size: string | null;
  material: string | null;
  lens_option: string | null;
  price: number;
  stock_qty: number;
};

export type ProductSaveInput = {
  name: string;
  category_id: string;
  brand_id: string;
  description: string | null;
  thumbnail_url: string | null;
  warranty_months: number;
  gender: ProductGender | null;
  has_lens: boolean;
  face_tags: string[];
  meta_title: string | null;
  meta_description: string | null;
  og_image: string | null;
  status: ProductStatus;
  images: ProductImageInput[];
  variants: ProductVariantInput[];
};

export type ProductListParams = PageParams & {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  gender?: ProductGender;
  status?: ProductStatus;
};
