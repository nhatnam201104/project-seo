/**
 * Endpoint backend (sau base /api/v1), controller `CategoryController` + `AdminCategoryController`.
 * GET public không cần token; mọi endpoint `/admin/categories` yêu cầu Bearer token ADMIN.
 */
export const CATEGORY_ENDPOINTS = {
  publicCollection: "/categories", // GET danh sách công khai
  publicTree: "/categories/tree", // GET cây công khai
  publicItem: (slug: string) => `/categories/${encodeURIComponent(slug)}`, // GET chi tiết công khai
  adminCollection: "/admin/categories", // GET danh sách admin, POST tạo
  adminTree: "/admin/categories/tree", // GET cây admin
  adminItem: (id: string) => `/admin/categories/${encodeURIComponent(id)}`, // GET, PUT, DELETE
} as const;
