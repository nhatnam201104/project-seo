export const PRODUCT_ENDPOINTS = {
  collection: "/products",
  byId: (id: string) => `/products/id/${encodeURIComponent(id)}`,
  bySlug: (slug: string) => `/products/${encodeURIComponent(slug)}`,
  item: (id: string) => `/products/${encodeURIComponent(id)}`,
} as const;
