/** Trạng thái danh mục — khớp StatusEnum của backend (CHECK ở DB từ V7). */
export type CategoryStatus = "ACTIVE" | "UNACTIVE" | "PENDING";

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  parent_id: string | null;
};

export type CategoryCrumb = {
  name: string;
  slug: string;
};

export type CategoryDetail = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  parent_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  breadcrumb: CategoryCrumb[];
};

export type CategoryTree = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  parent_id: string | null;
  children: CategoryTree[];
};

/** Dòng quản trị: kèm status, depth (1 = gốc, tối đa 3), sort_order, updated_at. */
export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  parent_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  sort_order: number;
  status: CategoryStatus;
  depth: number;
  created_at: string | null;
  updated_at: string | null;
};

/** Nút cây quản trị. */
export type AdminCategoryNode = AdminCategory & {
  children: AdminCategoryNode[];
};

/** Body POST/PUT — snake_case khớp `CategoryRequest.SaveCategory` của backend. */
export type AdminCategoryInput = {
  name: string;
  parent_id: string | null;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  sort_order: number;
  status: CategoryStatus;
};
