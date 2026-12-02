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

export type ProductColorSwatch = {
  color: string;
  image_url: string | null;
  in_stock: boolean;
};

export type ProductQuickVariant = {
  id: string;
  sku: string;
  color: string | null;
  size: string | null;
  material: string | null;
  lens_option: string | null;
  price: number;
  in_stock: boolean;
};

export type ProductListItem = {
  id: string;
  slug: string;
  name: string;
  thumbnail_url: string | null;
  secondary_image_url?: string | null;
  color_swatches?: ProductColorSwatch[];
  quick_variants?: ProductQuickVariant[];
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

export type CategoryFacet = {
  id: string;
  slug: string;
  name: string;
  path: string;
  depth: number;
  count: number;
};

export type BrandFacet = {
  id: string;
  slug: string;
  name: string;
  count: number;
};

export type ValueFacet = {
  value: string;
  count: number;
};

export type PriceRangeFacet = {
  min: number;
  max: number;
};

export type StockFacet = {
  in_stock_count: number;
  out_of_stock_count: number;
};

export type ProductFacets = {
  categories: CategoryFacet[];
  brands: BrandFacet[];
  colors: ValueFacet[];
  materials: ValueFacet[];
  face_tags: ValueFacet[];
  genders: ValueFacet[];
  lens_options?: ValueFacet[];
  price_range: PriceRangeFacet;
  stock: StockFacet;
};

export const EMPTY_PRODUCT_FACETS: ProductFacets = {
  categories: [],
  brands: [],
  colors: [],
  materials: [],
  face_tags: [],
  genders: [],
  price_range: { min: 0, max: 0 },
  stock: { in_stock_count: 0, out_of_stock_count: 0 },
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
  gender?: string;
  color?: string;
  material?: string;
  faceTag?: string;
  lensOption?: string;
  inStock?: boolean;
  status?: ProductStatus;
};
