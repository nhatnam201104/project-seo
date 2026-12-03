import type { MetaDescriptor } from "react-router";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";

export type StorefrontBrandSort =
  | "name,asc"
  | "name,desc"
  | "productCount,desc"
  | "createdAt,desc";

export const STOREFRONT_BRAND_SORT_OPTIONS: ReadonlyArray<{
  readonly value: StorefrontBrandSort;
  readonly label: string;
}> = [
  { value: "name,asc", label: "Tên A → Z" },
  { value: "name,desc", label: "Tên Z → A" },
  { value: "productCount,desc", label: "Nhiều sản phẩm nhất" },
  { value: "createdAt,desc", label: "Mới nhất" },
];

const ALLOWED_STOREFRONT_SORTS = new Set<string>(
  STOREFRONT_BRAND_SORT_OPTIONS.map((option) => option.value),
);

export const DEFAULT_BRAND_LIST_DESCRIPTION =
  "Khám phá các thương hiệu mắt kính chính hãng tại ProjectSale. Lọc theo dòng sản phẩm, tìm kiếm tức thì theo tên thương hiệu và khám phá từng bộ sưu tập.";

export type StorefrontBrandQuery = {
  q: string;
  category: string;
  sort: StorefrontBrandSort;
  page: number;
  apiPage: number;
  size: number;
};

export function parseStorefrontBrandQuery(url: URL): StorefrontBrandQuery {
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const category = (url.searchParams.get("category") ?? "").trim().slice(0, 120);
  const rawSort = (url.searchParams.get("sort") ?? "").trim();
  const sort: StorefrontBrandSort = ALLOWED_STOREFRONT_SORTS.has(rawSort)
    ? (rawSort as StorefrontBrandSort)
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
    category,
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

export function buildStorefrontBrandsHref(
  query: Pick<StorefrontBrandQuery, "q" | "sort" | "size"> & {
    category?: string;
  },
  targetPage: number,
  overrides?: Partial<
    Pick<StorefrontBrandQuery, "q" | "category" | "sort" | "size">
  >,
): string {
  const nextQ = (overrides?.q !== undefined ? overrides.q : query.q)
    .trim()
    .slice(0, 120);
  const nextCategory = (
    overrides?.category !== undefined
      ? overrides.category
      : (query.category ?? "")
  )
    .trim()
    .slice(0, 120);
  const rawNextSort = overrides?.sort !== undefined ? overrides.sort : query.sort;
  const nextSort: StorefrontBrandSort = ALLOWED_STOREFRONT_SORTS.has(rawNextSort)
    ? rawNextSort
    : "name,asc";
  const nextSize = overrides?.size !== undefined ? overrides.size : query.size;

  const params = new URLSearchParams();
  if (nextQ) params.set("q", nextQ);
  if (nextCategory) params.set("category", nextCategory);
  if (nextSort !== "name,asc") params.set("sort", nextSort);
  if (targetPage > 1) params.set("page", String(targetPage));
  if (nextSize !== 12) params.set("size", String(nextSize));
  const serialized = params.toString();
  return serialized ? `/brands?${serialized}` : "/brands";
}

export function buildBrandListMeta(params: {
  origin: string;
  q: string;
  category?: string;
  sort: StorefrontBrandSort;
  page: number;
}): MetaDescriptor[] {
  const { origin, q, category = "", sort, page } = params;
  const hasCategory = Boolean(category.trim());
  const isDefaultSort = sort === "name,asc";

  const title = q
    ? page > 1
      ? `Tìm "${q}" — Trang ${page} — Thương hiệu — ProjectSale`
      : `Tìm "${q}" — Thương hiệu — ProjectSale`
    : page > 1
      ? `Thương hiệu mắt kính chính hãng — Trang ${page} — ProjectSale`
      : "Thương hiệu mắt kính chính hãng — ProjectSale";

  const canonical =
    !q && !hasCategory && isDefaultSort && page > 1
      ? `${origin}/brands?page=${page}`
      : `${origin}/brands`;

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: DEFAULT_BRAND_LIST_DESCRIPTION },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: DEFAULT_BRAND_LIST_DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];

  if (q || hasCategory || !isDefaultSort) {
    descriptors.push({ name: "robots", content: "noindex, follow" });
  }

  return descriptors;
}

function truncateDescription(text: string | null | undefined, max = 160): string {
  if (!text) return "";
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1).trimEnd()}…`;
}

function resolveAbsoluteImageUrl(
  origin: string,
  logoUrl: string | null | undefined,
): string | null {
  if (!logoUrl) return null;
  const trimmed = logoUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${origin}${trimmed}`;
  return null;
}

export function buildBrandDetailMeta(params: {
  origin: string;
  brand: BrandItem;
}): MetaDescriptor[] {
  const { origin, brand } = params;
  const title =
    brand.meta_title?.trim() ||
    `${brand.name} — Thương hiệu mắt kính — ProjectSale`;
  const description =
    brand.meta_description?.trim() ||
    truncateDescription(brand.info, 160) ||
    `Khám phá các dòng mắt kính chính hãng từ thương hiệu ${brand.name} tại ProjectSale.`;
  const canonical = `${origin}/brands/${encodeURIComponent(brand.slug)}`;
  const ogImage = resolveAbsoluteImageUrl(origin, brand.logo_url);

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

  return descriptors;
}

export function buildBrandListJsonLd(params: {
  origin: string;
  brands: readonly BrandItem[];
}): readonly Record<string, unknown>[] {
  const { origin, brands } = params;
  const pageUrl = `${origin}/brands`;

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Trang chủ",
        item: `${origin}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Thương hiệu",
        item: pageUrl,
      },
    ],
  };

  const itemList = {
    "@type": "ItemList",
    numberOfItems: brands.length,
    itemListElement: brands.map((brand, index) => {
      const image = resolveAbsoluteImageUrl(origin, brand.logo_url);
      return {
        "@type": "ListItem",
        position: index + 1,
        url: `${origin}/brands/${encodeURIComponent(brand.slug)}`,
        name: brand.name,
        ...(image ? { image } : {}),
      };
    }),
  };

  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Thương hiệu mắt kính chính hãng — ProjectSale",
    description: DEFAULT_BRAND_LIST_DESCRIPTION,
    url: pageUrl,
    mainEntity: itemList,
  };

  return [breadcrumbList, collectionPage];
}

export function buildBrandDetailJsonLd(params: {
  origin: string;
  brand: BrandItem;
  products: readonly ProductListItem[];
}): readonly Record<string, unknown>[] {
  const { origin, brand, products } = params;
  const brandUrl = `${origin}/brands/${encodeURIComponent(brand.slug)}`;

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Trang chủ",
        item: `${origin}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Thương hiệu",
        item: `${origin}/brands`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: brand.name,
        item: brandUrl,
      },
    ],
  };

  const brandLogo = resolveAbsoluteImageUrl(origin, brand.logo_url);
  const brandDescription =
    brand.meta_description?.trim() ||
    truncateDescription(brand.info, 160) ||
    `Khám phá các dòng mắt kính chính hãng từ thương hiệu ${brand.name} tại ProjectSale.`;

  const brandNode: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Brand",
    name: brand.name,
    url: brandUrl,
    description: brandDescription,
    ...(brandLogo ? { logo: brandLogo, image: brandLogo } : {}),
  };

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: products.length,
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

  return [breadcrumbList, brandNode, itemList];
}

export function deriveBrandMinPrice(
  products: readonly ProductListItem[],
): number | null {
  let min: number | null = null;
  for (const product of products) {
    const price = product.min_price;
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      continue;
    }
    if (min === null || price < min) {
      min = price;
    }
  }
  return min;
}

export function deriveBrandCategoryLines(
  brand: BrandItem,
  products: readonly ProductListItem[],
): BrandCategoryLine[] {
  const seen = new Map<string, BrandCategoryLine>();
  const source =
    brand.category_lines && brand.category_lines.length > 0
      ? brand.category_lines
      : products.map((product) => product.category);

  for (const item of source) {
    const slug = item?.slug?.trim();
    const name = item?.name?.trim();
    if (!slug || !name || seen.has(slug)) {
      continue;
    }
    seen.set(slug, { slug, name });
  }

  return Array.from(seen.values());
}
