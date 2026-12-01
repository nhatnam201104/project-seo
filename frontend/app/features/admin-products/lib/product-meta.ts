import type { AdminStatusOption } from "~/features/admin-shared/lib/admin-resource.types";
import type {
  ProductGender,
  ProductSort,
  ProductStatus,
} from "../api/product.types";
import { PRODUCT_IMAGE_URL_REGEX } from "../validation/product.schema";

export const PRODUCT_STATUS_OPTIONS: ReadonlyArray<
  AdminStatusOption & { readonly value: ProductStatus }
> = [
  { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
  { value: "INACTIVE", label: "Đang ẩn", tone: "neutral" },
];

export const PRODUCT_STATUS_MAP: Record<ProductStatus, AdminStatusOption> = {
  ACTIVE: { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
  INACTIVE: { value: "INACTIVE", label: "Đang ẩn", tone: "neutral" },
};

export const PRODUCT_GENDER_OPTIONS: ReadonlyArray<{
  readonly value: ProductGender;
  readonly label: string;
}> = [
  { value: "UNISEX", label: "Unisex" },
  { value: "MALE", label: "Nam" },
  { value: "FEMALE", label: "Nữ" },
];

export const ADMIN_PRODUCT_SORT_OPTIONS: ReadonlyArray<{
  readonly value: ProductSort;
  readonly label: string;
}> = [
  { value: "createdAt,desc", label: "Mới tạo nhất" },
  { value: "createdAt,asc", label: "Cũ nhất" },
  { value: "updatedAt,desc", label: "Cập nhật mới nhất" },
  { value: "updatedAt,asc", label: "Cập nhật cũ nhất" },
  { value: "minPrice,asc", label: "Giá thấp → cao" },
  { value: "minPrice,desc", label: "Giá cao → thấp" },
  { value: "name,asc", label: "Tên A → Z" },
  { value: "name,desc", label: "Tên Z → A" },
  { value: "ratingAvg,desc", label: "Đánh giá cao nhất" },
];

const ALLOWED_SORTS = new Set<string>(
  ADMIN_PRODUCT_SORT_OPTIONS.map((option) => option.value),
);

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ProductNotice = "created" | "updated" | "deleted";

export const PRODUCT_NOTICES: Record<ProductNotice, string> = {
  created: "Đã tạo sản phẩm mới.",
  updated: "Đã cập nhật sản phẩm.",
  deleted: "Đã xóa sản phẩm.",
};

export function isProductNotice(value: string | null): value is ProductNotice {
  return (
    value !== null &&
    Object.prototype.hasOwnProperty.call(PRODUCT_NOTICES, value)
  );
}

export function isValidProductImageUrl(
  value: string | null | undefined,
): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 255 &&
    PRODUCT_IMAGE_URL_REGEX.test(trimmed)
  );
}

export function productInitials(name: string): string {
  const tokens = name
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
  if (tokens.length === 0) return "SP";
  if (tokens.length === 1) return tokens[0]!.slice(0, 2).toUpperCase();
  return `${tokens[0]![0] ?? ""}${tokens[1]![0] ?? ""}`.toUpperCase();
}

export type AdminProductQuery = {
  q: string;
  status: "" | ProductStatus;
  category: string;
  brand: string;
  sort: ProductSort;
  page: number;
  apiPage: number;
  size: number;
  edit: string;
};

export function parseAdminProductQuery(url: URL): AdminProductQuery {
  const rawQ = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const rawStatus = (url.searchParams.get("status") ?? "").trim().toUpperCase();
  const status: "" | ProductStatus =
    rawStatus === "ACTIVE" || rawStatus === "INACTIVE" ? rawStatus : "";

  const category = (url.searchParams.get("category") ?? "").trim().slice(0, 120);
  const brand = (url.searchParams.get("brand") ?? "").trim().slice(0, 120);

  const rawSort = (url.searchParams.get("sort") ?? "").trim();
  const sort: ProductSort = ALLOWED_SORTS.has(rawSort)
    ? (rawSort as ProductSort)
    : "createdAt,desc";

  const parsedPage = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedSize = Number.parseInt(url.searchParams.get("size") ?? "20", 10);
  const size =
    Number.isFinite(parsedSize) && parsedSize >= 1 && parsedSize <= 100
      ? parsedSize
      : 20;

  const rawEdit = (url.searchParams.get("edit") ?? "").trim();
  const edit = UUID_REGEX.test(rawEdit) ? rawEdit : "";

  return {
    q: rawQ,
    status,
    category,
    brand,
    sort,
    page,
    apiPage: page - 1,
    size,
    edit,
  };
}

export function buildAdminProductHref(
  query: AdminProductQuery,
  overrides: {
    page?: number;
    edit?: string | null;
  } = {},
): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.category) params.set("category", query.category);
  if (query.brand) params.set("brand", query.brand);
  if (query.sort !== "createdAt,desc") params.set("sort", query.sort);
  const targetPage = overrides.page ?? query.page;
  if (targetPage > 1) params.set("page", String(targetPage));
  if (query.size !== 20) params.set("size", String(query.size));
  const targetEdit =
    overrides.edit === undefined ? query.edit : (overrides.edit ?? "");
  if (targetEdit) params.set("edit", targetEdit);
  const serialized = params.toString();
  return serialized ? `/admin/products?${serialized}` : "/admin/products";
}
