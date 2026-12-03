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
  "Khám phá các thương hiệu mắt kính chính hãng tại ProjectSale. Lọc và tìm kiếm nhanh theo tên thương hiệu, thiết kế gọng và thông tin chi tiết.";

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
    category: "",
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
  _overrides?: Partial<
    Pick<StorefrontBrandQuery, "q" | "category" | "sort" | "size">
  >,
): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.sort !== "name,asc") params.set("sort", query.sort);
  if (targetPage > 1) params.set("page", String(targetPage));
  if (query.size !== 12) params.set("size", String(query.size));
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
  const { origin, q, sort, page } = params;
  const title = q
    ? page > 1
      ? `Tìm "${q}" — Trang ${page} — Thương hiệu — ProjectSale`
      : `Tìm "${q}" — Thương hiệu — ProjectSale`
    : page > 1
      ? `Thương hiệu mắt kính chính hãng — Trang ${page} — ProjectSale`
      : "Thương hiệu mắt kính chính hãng — ProjectSale";

  const canonical =
    !q && page > 1 ? `${origin}/brands?page=${page}` : `${origin}/brands`;

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: DEFAULT_BRAND_LIST_DESCRIPTION },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: DEFAULT_BRAND_LIST_DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];

  if (q || sort !== "name,asc") {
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
  logoUrl: string | null,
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

export function buildBrandListJsonLd(_params: {
  origin: string;
  brands: readonly BrandItem[];
}): readonly Record<string, unknown>[] {
  throw new Error("NOT_IMPLEMENTED");
}

export function buildBrandDetailJsonLd(_params: {
  origin: string;
  brand: BrandItem;
  products: readonly ProductListItem[];
}): readonly Record<string, unknown>[] {
  throw new Error("NOT_IMPLEMENTED");
}

export function deriveBrandMinPrice(
  _products: readonly ProductListItem[],
): number | null {
  throw new Error("NOT_IMPLEMENTED");
}

export function deriveBrandCategoryLines(
  _brand: BrandItem,
  _products: readonly ProductListItem[],
): BrandCategoryLine[] {
  throw new Error("NOT_IMPLEMENTED");
}
