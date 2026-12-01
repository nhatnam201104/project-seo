import type { PageParams } from "~/core/api";
import type { EntityStatus } from "~/core/domain/enums";

export type CategoryStatus = EntityStatus;

export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  path: string;
  depth: number;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  status: CategoryStatus;
  product_count: number;
  created_at: string | null;
  updated_at: string | null;
};

export type CategoryTreeNode = CategoryItem & {
  children: CategoryTreeNode[];
};

export type CategoryCrumb = {
  id: string;
  name: string;
  slug: string;
};

export type CategoryDetail = CategoryItem & {
  breadcrumb: CategoryCrumb[];
  children: CategoryItem[];
};

export type CategoryListParams = PageParams & {
  q?: string;
  status?: CategoryStatus;
};

export type CategorySummary = CategoryItem;
export type CategoryTree = CategoryTreeNode;
export type AdminCategory = CategoryItem;
export type AdminCategoryNode = CategoryTreeNode;
export type AdminCategoryListParams = CategoryListParams;

export type AdminCategoryInput = {
  name: string;
  parent_id: string | null;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  status: CategoryStatus;
};
