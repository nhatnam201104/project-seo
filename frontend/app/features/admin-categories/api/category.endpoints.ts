export const CATEGORY_ENDPOINTS = {
  publicCollection: "/categories",
  publicTree: "/categories/tree",
  publicItem: (slug: string) => `/categories/${encodeURIComponent(slug)}`,
  adminCollection: "/categories",
  adminTree: "/categories/tree",
  adminItem: (id: string) => `/categories/${encodeURIComponent(id)}`,
} as const;
