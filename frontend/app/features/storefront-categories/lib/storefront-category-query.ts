import type { MetaDescriptor } from "react-router";
import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import { CATEGORY_IMAGE_URL_REGEX } from "~/features/admin-categories/validation/category.schema";
import type {
  CategoryFacet,
  ProductFacets,
  ProductGender,
  ProductListItem,
} from "~/features/admin-products/api/product.types";
import {
  DEFAULT_STOREFRONT_PRODUCT_SIZE,
  DEFAULT_STOREFRONT_PRODUCT_SORT,
  parseStorefrontProductQuery,
  type StorefrontProductQuery,
  type StorefrontProductSort,
} from "~/features/storefront-products/lib/storefront-product-query";

export type StorefrontCategorySort = "name,asc" | "name,desc" | "createdAt,desc";

export const STOREFRONT_CATEGORY_SORT_OPTIONS: ReadonlyArray<{
  readonly value: StorefrontCategorySort;
  readonly label: string;
}> = [
  { value: "name,asc", label: "Tên A → Z" },
  { value: "name,desc", label: "Tên Z → A" },
  { value: "createdAt,desc", label: "Mới nhất" },
];

export const CATEGORY_PRODUCT_SORT_OPTIONS: ReadonlyArray<{
  readonly value: Exclude<StorefrontProductSort, "ratingAvg,desc">;
  readonly label: string;
}> = [
  { value: "createdAt,desc", label: "Mới nhất" },
  { value: "minPrice,asc", label: "Giá thấp → cao" },
  { value: "minPrice,desc", label: "Giá cao → thấp" },
  { value: "name,asc", label: "Tên A → Z" },
  { value: "name,desc", label: "Tên Z → A" },
];

const ALLOWED_STOREFRONT_SORTS = new Set<string>(
  STOREFRONT_CATEGORY_SORT_OPTIONS.map((option) => option.value),
);

const ALLOWED_CATEGORY_PRODUCT_SORTS = new Set<string>(
  CATEGORY_PRODUCT_SORT_OPTIONS.map((option) => option.value),
);

export const DEFAULT_CATEGORY_LIST_DESCRIPTION =
  "Khám phá danh mục sản phẩm mắt kính và phụ kiện chính hãng tại ProjectSale. Duyệt theo nhóm danh mục hoặc tìm kiếm nhanh theo tên danh mục.";

export type StorefrontCategoryQuery = {
  q: string;
  sort: StorefrontCategorySort;
  page: number;
  apiPage: number;
  size: number;
};

export function parseStorefrontCategoryQuery(url: URL): StorefrontCategoryQuery {
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const rawSort = (url.searchParams.get("sort") ?? "").trim();
  const sort: StorefrontCategorySort = ALLOWED_STOREFRONT_SORTS.has(rawSort)
    ? (rawSort as StorefrontCategorySort)
    : "name,asc";

  const parsedPage = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedSize = Number.parseInt(url.searchParams.get("size") ?? "12", 10);
  const size =
    Number.isFinite(parsedSize) && parsedSize >= 1 && parsedSize <= 48
      ? parsedSize
      : 12;

  return {
    q,
    sort,
    page,
    apiPage: page - 1,
    size,
  };
}

export function resolveRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers
    .get("X-Forwarded-Host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto = request.headers
    .get("X-Forwarded-Proto")
    ?.split(",")[0]
    ?.trim();

  if (
    forwardedHost &&
    (forwardedProto === "http" || forwardedProto === "https")
  ) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return url.origin;
}

export function buildStorefrontCategoriesHref(
  query: Pick<StorefrontCategoryQuery, "q" | "sort" | "size">,
  targetPage: number,
): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.sort !== "name,asc") params.set("sort", query.sort);
  if (targetPage > 1) params.set("page", String(targetPage));
  if (query.size !== 12) params.set("size", String(query.size));
  const serialized = params.toString();
  return serialized ? `/categories?${serialized}` : "/categories";
}

export function buildCategoryListMeta(params: {
  origin: string;
  q: string;
  sort: StorefrontCategorySort;
  page: number;
}): MetaDescriptor[] {
  const { origin, q, sort, page } = params;
  const isDefaultSort = sort === "name,asc";
  const title = q
    ? page > 1
      ? `Tìm "${q}" — Trang ${page} — Danh mục sản phẩm — ProjectSale`
      : `Tìm "${q}" — Danh mục sản phẩm — ProjectSale`
    : page > 1
      ? `Danh mục sản phẩm — Trang ${page} — ProjectSale`
      : "Danh mục sản phẩm — ProjectSale";

  const canonical =
    !q && isDefaultSort && page > 1
      ? `${origin}/categories?page=${page}`
      : `${origin}/categories`;

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: DEFAULT_CATEGORY_LIST_DESCRIPTION },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: DEFAULT_CATEGORY_LIST_DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];

  if (q || !isDefaultSort) {
    descriptors.push({ name: "robots", content: "noindex, follow" });
  }

  return descriptors;
}

export function isValidCategoryImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.length > 0 && CATEGORY_IMAGE_URL_REGEX.test(trimmed);
}

export function categoryInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0];
  if (!first) return "DM";
  const second = parts[1];
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ""}${second[0] ?? ""}`.toUpperCase();
}

function resolveAbsoluteImageUrl(
  origin: string,
  imageUrl: string | null | undefined,
): string | null {
  if (!imageUrl) return null;
  const trimmed = imageUrl.trim();
  if (!CATEGORY_IMAGE_URL_REGEX.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${origin}${trimmed}`;
  return null;
}

export function buildCategoryCountMap(
  facets: ProductFacets | null | undefined,
): ReadonlyMap<string, number> {
  const map = new Map<string, number>();
  if (!facets?.categories?.length) {
    return map;
  }
  for (const cat of facets.categories) {
    const safeCount =
      Number.isFinite(cat.count) && cat.count >= 0 ? Math.trunc(cat.count) : 0;
    if (cat.id) {
      map.set(cat.id, safeCount);
    }
    if (cat.slug) {
      map.set(cat.slug, safeCount);
    }
  }
  return map;
}

export function extractParentPath(
  path: string | null | undefined,
): string | null {
  if (!path || typeof path !== "string") {
    return null;
  }
  const segments = path
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length < 2) {
    return null;
  }
  return `/${segments.slice(0, -1).join("/")}/`;
}

export function resolveSiblingCategories(
  current: Pick<CategoryDetail, "id" | "slug" | "name" | "path">,
  facets: ProductFacets | null | undefined,
): CategoryFacet[] {
  const parentPath = extractParentPath(current.path);
  if (parentPath === null) {
    return [];
  }

  const seenSlugs = new Set<string>();
  const siblings: CategoryFacet[] = [];

  for (const item of facets?.categories ?? []) {
    if (extractParentPath(item.path) !== parentPath) {
      continue;
    }
    const slugKey = item.slug.trim().toLowerCase();
    if (!slugKey || seenSlugs.has(slugKey)) {
      continue;
    }
    seenSlugs.add(slugKey);
    siblings.push({
      ...item,
      count:
        Number.isFinite(item.count) && item.count >= 0
          ? Math.trunc(item.count)
          : 0,
    });
  }

  const currentSlugKey = current.slug.trim().toLowerCase();
  if (currentSlugKey && !seenSlugs.has(currentSlugKey)) {
    seenSlugs.add(currentSlugKey);
    siblings.push({
      id: current.id,
      slug: current.slug,
      name: current.name,
      path: current.path,
      depth: Math.max(
        0,
        current.path.split("/").filter((s) => s.trim().length > 0).length - 1,
      ),
      count: 0,
    });
  }

  return siblings.sort(
    (a, b) =>
      a.name.localeCompare(b.name, "vi", { sensitivity: "base" }) ||
      a.slug.localeCompare(b.slug),
  );
}

export function parseCategoryProductQuery(
  url: URL,
  categorySlug: string,
): StorefrontProductQuery {
  const base = parseStorefrontProductQuery(url);
  const lockedCategory = categorySlug.trim().slice(0, 120);
  const sort: StorefrontProductSort = ALLOWED_CATEGORY_PRODUCT_SORTS.has(
    base.sort,
  )
    ? base.sort
    : DEFAULT_STOREFRONT_PRODUCT_SORT;

  return {
    ...base,
    category: lockedCategory,
    sort,
  };
}

export function countActiveCategorySubFilters(
  query: StorefrontProductQuery,
): number {
  let count = 0;
  count += query.brands.length;
  count += query.genders.length;
  count += query.colors.length;
  count += query.materials.length;
  count += query.faceTags.length;
  count += query.lensOptions?.length ?? 0;
  if (query.minPrice !== null || query.maxPrice !== null) count += 1;
  if (query.inStock !== null) count += 1;
  return count;
}

export function hasActiveCategorySubFilters(
  query: StorefrontProductQuery,
): boolean {
  return (
    Boolean(query.q) ||
    countActiveCategorySubFilters(query) > 0 ||
    query.sort !== DEFAULT_STOREFRONT_PRODUCT_SORT
  );
}

export function buildCategoryProductsHref(
  categorySlug: string,
  query: StorefrontProductQuery,
  overrides: Partial<{
    q: string;
    brands: string[];
    genders: ProductGender[];
    colors: string[];
    materials: string[];
    faceTags: string[];
    lensOptions: string[];
    minPrice: number | null;
    maxPrice: number | null;
    inStock: boolean | null;
    sort: StorefrontProductSort;
    page: number;
    size: number;
  }> = {},
): string {
  const nextQ = overrides.q !== undefined ? overrides.q : query.q;
  const nextBrands =
    overrides.brands !== undefined ? overrides.brands : query.brands;
  const nextGenders =
    overrides.genders !== undefined ? overrides.genders : query.genders;
  const nextColors =
    overrides.colors !== undefined ? overrides.colors : query.colors;
  const nextMaterials =
    overrides.materials !== undefined ? overrides.materials : query.materials;
  const nextFaceTags =
    overrides.faceTags !== undefined ? overrides.faceTags : query.faceTags;
  const nextLensOptions =
    overrides.lensOptions !== undefined
      ? overrides.lensOptions
      : (query.lensOptions ?? []);
  const nextMinPrice =
    overrides.minPrice !== undefined ? overrides.minPrice : query.minPrice;
  const nextMaxPrice =
    overrides.maxPrice !== undefined ? overrides.maxPrice : query.maxPrice;
  const nextInStock =
    overrides.inStock !== undefined ? overrides.inStock : query.inStock;
  const rawNextSort = overrides.sort !== undefined ? overrides.sort : query.sort;
  const nextSort: StorefrontProductSort = ALLOWED_CATEGORY_PRODUCT_SORTS.has(
    rawNextSort,
  )
    ? rawNextSort
    : DEFAULT_STOREFRONT_PRODUCT_SORT;
  const nextPage = overrides.page !== undefined ? overrides.page : query.page;
  const nextSize = overrides.size !== undefined ? overrides.size : query.size;

  const params = new URLSearchParams();
  if (nextQ) params.set("q", nextQ);
  if (nextBrands.length > 0) params.set("brand", nextBrands.join(","));
  if (nextGenders.length > 0) params.set("gender", nextGenders.join(","));
  if (nextColors.length > 0) params.set("color", nextColors.join(","));
  if (nextMaterials.length > 0) params.set("material", nextMaterials.join(","));
  if (nextFaceTags.length > 0) params.set("faceTag", nextFaceTags.join(","));
  if (nextLensOptions.length > 0) {
    params.set("lensOption", nextLensOptions.join(","));
  }
  if (nextMinPrice !== null) params.set("minPrice", String(nextMinPrice));
  if (nextMaxPrice !== null) params.set("maxPrice", String(nextMaxPrice));
  if (nextInStock !== null) params.set("inStock", String(nextInStock));
  if (nextSort !== DEFAULT_STOREFRONT_PRODUCT_SORT) {
    params.set("sort", nextSort);
  }
  if (nextPage > 1) params.set("page", String(nextPage));
  if (nextSize !== DEFAULT_STOREFRONT_PRODUCT_SIZE) {
    params.set("size", String(nextSize));
  }

  const basePath = `/categories/${encodeURIComponent(categorySlug.trim())}`;
  const serialized = params.toString();
  return serialized ? `${basePath}?${serialized}` : basePath;
}

function appendPageToTitle(baseTitle: string, page: number): string {
  const brandSuffix = " — ProjectSale";
  if (baseTitle.endsWith(brandSuffix)) {
    const stem = baseTitle.slice(0, -brandSuffix.length);
    return `${stem} — Trang ${page}${brandSuffix}`;
  }
  return `${baseTitle} — Trang ${page}`;
}

export function buildCategoryDetailMeta(params: {
  origin: string;
  category: CategoryDetail;
  page?: number;
  hasSubFilters?: boolean;
}): MetaDescriptor[] {
  const { origin, category, page = 1, hasSubFilters = false } = params;
  const baseTitle =
    category.meta_title?.trim() ||
    `${category.name} — Danh mục sản phẩm — ProjectSale`;
  const title =
    !hasSubFilters && page > 1 ? appendPageToTitle(baseTitle, page) : baseTitle;
  const description =
    category.meta_description?.trim() ||
    `Khám phá danh mục ${category.name} tại ProjectSale với bộ sưu tập kính mắt chính hãng đa dạng phom dáng và chất liệu.`;
  const baseCanonical = `${origin}/categories/${encodeURIComponent(category.slug)}`;
  const canonical =
    !hasSubFilters && page > 1 ? `${baseCanonical}?page=${page}` : baseCanonical;
  const ogImage = resolveAbsoluteImageUrl(origin, category.image_url);

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];

  if (ogImage) {
    descriptors.push({ property: "og:image", content: ogImage });
  }

  if (hasSubFilters) {
    descriptors.push({ name: "robots", content: "noindex, follow" });
  }

  return descriptors;
}

export function buildCategoryDetailJsonLd(params: {
  origin: string;
  category: CategoryDetail;
  products: readonly ProductListItem[];
}): readonly Record<string, unknown>[] {
  const { origin, category, products } = params;
  const crumbs =
    category.breadcrumb.length > 0
      ? category.breadcrumb
      : [{ id: category.id, name: category.name, slug: category.slug }];

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Trang chủ",
      item: `${origin}/`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Danh mục",
      item: `${origin}/categories`,
    },
    ...crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 3,
      name: crumb.name,
      item: `${origin}/categories/${encodeURIComponent(crumb.slug)}`,
    })),
  ];

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((product, index) => {
      const image = resolveAbsoluteImageUrl(origin, product.thumbnail_url);
      return {
        "@type": "ListItem",
        position: index + 1,
        url: `${origin}/products/${encodeURIComponent(product.slug)}`,
        name: product.name,
        ...(image ? { image } : {}),
      };
    }),
  };

  return [breadcrumbList, itemList];
}
