export const CATEGORY_ENDPOINTS = {
  collection: "/categories",
  tree: "/categories/tree",
  byId: (id: string) => `/categories/id/${encodeURIComponent(id)}`,
  bySlug: (slug: string) => `/categories/${encodeURIComponent(slug)}`,
  item: (id: string) => `/categories/${encodeURIComponent(id)}`,
} as const;
