import type { PageParams } from "~/core/api";
import type { EntityStatus } from "~/core/domain/enums";

export type BrandStatus = EntityStatus;

export type BrandSort =
  | "name,asc"
  | "name,desc"
  | "productCount,desc"
  | "createdAt,desc"
  | "createdAt,asc"
  | "updatedAt,desc"
  | "updatedAt,asc";

export type BrandCategoryLine = {
  slug: string;
  name: string;
};

export type BrandPreviewProduct = {
  id: string;
  slug: string;
  name: string;
  primary_image_url: string | null;
  min_price: number;
  in_stock: boolean;
};

export type BrandItem = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  info: string | null;
  meta_title: string | null;
  meta_description: string | null;
  status: BrandStatus;
  product_count: number;
  created_at: string | null;
  updated_at: string | null;
  category_lines?: BrandCategoryLine[];
  preview_products?: BrandPreviewProduct[];
};

export type BrandInput = {
  name: string;
  logo_url: string | null;
  info: string | null;
  meta_title: string | null;
  meta_description: string | null;
  status: BrandStatus;
};

export type BrandListParams = PageParams & {
  q?: string;
  status?: BrandStatus;
  category?: string;
  includePreview?: boolean;
};
