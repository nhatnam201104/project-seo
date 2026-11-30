export const BRAND_ENDPOINTS = {
  collection: "/brands",
  byId: (id: string) => `/brands/id/${encodeURIComponent(id)}`,
  bySlug: (slug: string) => `/brands/${encodeURIComponent(slug)}`,
  item: (id: string) => `/brands/${encodeURIComponent(id)}`,
} as const;
