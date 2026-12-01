import type { MetaDescriptor } from "react-router";
import type {
  ProductGender,
  ProductSort,
} from "~/features/admin-products/api/product.types";

export type StorefrontProductSort =
  | "createdAt,desc"
  | "minPrice,asc"
  | "minPrice,desc"
  | "name,asc"
  | "name,desc"
  | "ratingAvg,desc";

export const DEFAULT_STOREFRONT_PRODUCT_SORT: StorefrontProductSort =
  "createdAt,desc";

export const DEFAULT_STOREFRONT_PRODUCT_SIZE = 12;

export const STOREFRONT_PRODUCT_SORT_OPTIONS: ReadonlyArray<{
  readonly value: StorefrontProductSort;
  readonly label: string;
}> = [
  { value: "createdAt,desc", label: "Mới nhất" },
  { value: "minPrice,asc", label: "Giá thấp → cao" },
  { value: "minPrice,desc", label: "Giá cao → thấp" },
  { value: "name,asc", label: "Tên A → Z" },
  { value: "name,desc", label: "Tên Z → A" },
  { value: "ratingAvg,desc", label: "Đánh giá cao nhất" },
];

export const STOREFRONT_PRODUCT_GENDER_OPTIONS: ReadonlyArray<{
  readonly value: ProductGender;
  readonly label: string;
}> = [
  { value: "UNISEX", label: "Unisex" },
  { value: "MALE", label: "Nam" },
  { value: "FEMALE", label: "Nữ" },
];

const ALLOWED_STOREFRONT_SORTS = new Set<string>(
  STOREFRONT_PRODUCT_SORT_OPTIONS.map((option) => option.value),
);

const MAX_PRICE_VALUE = 9_999_999_999;

export const DEFAULT_PRODUCT_LIST_DESCRIPTION =
  "Khám phá bộ sưu tập gọng kính, kính mát chính hãng tại ProjectSale. Lọc theo danh mục, thương hiệu, khoảng giá và chọn đúng phom kính cho bạn.";

export type StorefrontProductQuery = {
  q: string;
  category: string;
  brand: string;
  gender: "" | ProductGender;
  minPrice: number | null;
  maxPrice: number | null;
  priceRangeSwapped: boolean;
  sort: StorefrontProductSort;
  page: number;
  apiPage: number;
  size: number;
};

function parsePriceParam(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > MAX_PRICE_VALUE) {
    return null;
  }
  return parsed;
}

export function parseStorefrontProductQuery(url: URL): StorefrontProductQuery {
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const category = (url.searchParams.get("category") ?? "").trim().slice(0, 120);
  const brand = (url.searchParams.get("brand") ?? "").trim().slice(0, 120);

  const rawGender = (url.searchParams.get("gender") ?? "").trim().toUpperCase();
  const gender: "" | ProductGender =
    rawGender === "MALE" || rawGender === "FEMALE" || rawGender === "UNISEX"
      ? rawGender
      : "";

  let minPrice = parsePriceParam(url.searchParams.get("minPrice"));
  let maxPrice = parsePriceParam(url.searchParams.get("maxPrice"));
  let priceRangeSwapped = false;
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    const swappedMin = maxPrice;
    maxPrice = minPrice;
    minPrice = swappedMin;
    priceRangeSwapped = true;
  }

  const rawSort = (url.searchParams.get("sort") ?? "").trim();
  const sort: StorefrontProductSort = ALLOWED_STOREFRONT_SORTS.has(rawSort)
    ? (rawSort as StorefrontProductSort)
    : DEFAULT_STOREFRONT_PRODUCT_SORT;

  const parsedPage = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedSize = Number.parseInt(
    url.searchParams.get("size") ?? String(DEFAULT_STOREFRONT_PRODUCT_SIZE),
    10,
  );
  const size =
    Number.isFinite(parsedSize) && parsedSize >= 1 && parsedSize <= 48
      ? parsedSize
      : DEFAULT_STOREFRONT_PRODUCT_SIZE;

  return {
    q,
    category,
    brand,
    gender,
    minPrice,
    maxPrice,
    priceRangeSwapped,
    sort,
    page,
    apiPage: page - 1,
    size,
  };
}

export function hasActiveStorefrontProductFilters(
  query: Pick<
    StorefrontProductQuery,
    "q" | "category" | "brand" | "gender" | "minPrice" | "maxPrice" | "sort"
  >,
): boolean {
  return Boolean(
    query.q ||
      query.category ||
      query.brand ||
      query.gender ||
      query.minPrice !== null ||
      query.maxPrice !== null ||
      query.sort !== DEFAULT_STOREFRONT_PRODUCT_SORT,
  );
}

export function buildStorefrontProductsHref(
  query: StorefrontProductQuery,
  overrides: Partial<{
    q: string;
    category: string;
    brand: string;
    gender: "" | ProductGender;
    minPrice: number | null;
    maxPrice: number | null;
    sort: ProductSort;
    page: number;
    size: number;
  }> = {},
): string {
  const nextQ = overrides.q !== undefined ? overrides.q : query.q;
  const nextCategory =
    overrides.category !== undefined ? overrides.category : query.category;
  const nextBrand =
    overrides.brand !== undefined ? overrides.brand : query.brand;
  const nextGender =
    overrides.gender !== undefined ? overrides.gender : query.gender;
  const nextMinPrice =
    overrides.minPrice !== undefined ? overrides.minPrice : query.minPrice;
  const nextMaxPrice =
    overrides.maxPrice !== undefined ? overrides.maxPrice : query.maxPrice;
  const nextSort = overrides.sort !== undefined ? overrides.sort : query.sort;
  const nextPage = overrides.page !== undefined ? overrides.page : query.page;
  const nextSize = overrides.size !== undefined ? overrides.size : query.size;

  const params = new URLSearchParams();
  if (nextQ) params.set("q", nextQ);
  if (nextCategory) params.set("category", nextCategory);
  if (nextBrand) params.set("brand", nextBrand);
  if (nextGender) params.set("gender", nextGender);
  if (nextMinPrice !== null) params.set("minPrice", String(nextMinPrice));
  if (nextMaxPrice !== null) params.set("maxPrice", String(nextMaxPrice));
  if (nextSort !== DEFAULT_STOREFRONT_PRODUCT_SORT) {
    params.set("sort", nextSort);
  }
  if (nextPage > 1) params.set("page", String(nextPage));
  if (nextSize !== DEFAULT_STOREFRONT_PRODUCT_SIZE) {
    params.set("size", String(nextSize));
  }

  const serialized = params.toString();
  return serialized ? `/products?${serialized}` : "/products";
}

function truncateDescription(text: string, max = 160): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1).trimEnd()}…`;
}

export function buildProductListMeta(params: {
  origin: string;
  query: StorefrontProductQuery;
  categoryName?: string | null;
  brandName?: string | null;
}): MetaDescriptor[] {
  const { origin, query, categoryName, brandName } = params;
  const filtered = hasActiveStorefrontProductFilters(query);

  let title: string;
  if (query.q) {
    title =
      query.page > 1
        ? `Tìm "${query.q}" — Trang ${query.page} — Sản phẩm — ProjectSale`
        : `Tìm "${query.q}" — Sản phẩm — ProjectSale`;
  } else if (categoryName && brandName) {
    title = `${categoryName} ${brandName} — Sản phẩm — ProjectSale`;
  } else if (categoryName) {
    title = `${categoryName} — Sản phẩm mắt kính — ProjectSale`;
  } else if (brandName) {
    title = `Sản phẩm ${brandName} — ProjectSale`;
  } else if (query.page > 1 && !filtered) {
    title = `Sản phẩm mắt kính chính hãng — Trang ${query.page} — ProjectSale`;
  } else {
    title = "Sản phẩm mắt kính chính hãng — ProjectSale";
  }

  const description = truncateDescription(
    categoryName
      ? `Mua sắm ${categoryName} chính hãng tại ProjectSale với giá minh bạch, nhiều lựa chọn gọng và bảo hành rõ ràng.`
      : brandName
        ? `Khám phá sản phẩm mắt kính chính hãng từ ${brandName} tại ProjectSale.`
        : DEFAULT_PRODUCT_LIST_DESCRIPTION,
  );

  const canonical =
    !filtered && query.page > 1
      ? `${origin}/products?page=${query.page}`
      : `${origin}/products`;

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];

  if (filtered) {
    descriptors.push({ name: "robots", content: "noindex, follow" });
  }

  return descriptors;
}
