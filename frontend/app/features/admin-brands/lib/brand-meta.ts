import type { AdminStatusOption } from "~/features/admin-shared/lib/admin-resource.types";
import type { BrandSort, BrandStatus } from "../api/brand.types";
import { BRAND_LOGO_URL_REGEX } from "../validation/brand.schema";

export const BRAND_STATUS_OPTIONS: ReadonlyArray<
  AdminStatusOption & { readonly value: BrandStatus }
> = [
  { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
  { value: "INACTIVE", label: "Đang ẩn", tone: "neutral" },
];

export const BRAND_STATUS_MAP: Record<BrandStatus, AdminStatusOption> = {
  ACTIVE: { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
  INACTIVE: { value: "INACTIVE", label: "Đang ẩn", tone: "neutral" },
};

export const ADMIN_BRAND_SORT_OPTIONS: ReadonlyArray<{
  readonly value: BrandSort;
  readonly label: string;
}> = [
  { value: "name,asc", label: "Tên A → Z" },
  { value: "name,desc", label: "Tên Z → A" },
  { value: "createdAt,desc", label: "Mới tạo nhất" },
  { value: "createdAt,asc", label: "Cũ nhất" },
  { value: "updatedAt,desc", label: "Cập nhật mới nhất" },
  { value: "updatedAt,asc", label: "Cập nhật cũ nhất" },
];

const ALLOWED_SORTS = new Set<string>(
  ADMIN_BRAND_SORT_OPTIONS.map((option) => option.value),
);

export type BrandNotice = "created" | "updated" | "deleted";

export const BRAND_NOTICES: Record<BrandNotice, string> = {
  created: "Đã tạo thương hiệu mới.",
  updated: "Đã cập nhật thương hiệu.",
  deleted: "Đã xóa thương hiệu.",
};

export function isBrandNotice(value: string | null): value is BrandNotice {
  return (
    value !== null && Object.prototype.hasOwnProperty.call(BRAND_NOTICES, value)
  );
}

export function isValidBrandLogoUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 255 &&
    BRAND_LOGO_URL_REGEX.test(trimmed)
  );
}

export function brandInitials(name: string): string {
  const tokens = name
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
  if (tokens.length === 0) return "BR";
  if (tokens.length === 1) return tokens[0]!.slice(0, 2).toUpperCase();
  return `${tokens[0]![0] ?? ""}${tokens[1]![0] ?? ""}`.toUpperCase();
}

export type AdminBrandQuery = {
  q: string;
  status: "" | BrandStatus;
  sort: BrandSort;
  page: number;
  apiPage: number;
  size: number;
};

export function parseAdminBrandQuery(url: URL): AdminBrandQuery {
  const rawQ = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const rawStatus = (url.searchParams.get("status") ?? "").trim().toUpperCase();
  const status: "" | BrandStatus =
    rawStatus === "ACTIVE" || rawStatus === "INACTIVE" ? rawStatus : "";

  const rawSort = (url.searchParams.get("sort") ?? "").trim();
  const sort: BrandSort = ALLOWED_SORTS.has(rawSort)
    ? (rawSort as BrandSort)
    : "name,asc";

  const parsedPage = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedSize = Number.parseInt(url.searchParams.get("size") ?? "20", 10);
  const size =
    Number.isFinite(parsedSize) && parsedSize >= 1 && parsedSize <= 100
      ? parsedSize
      : 20;

  return {
    q: rawQ,
    status,
    sort,
    page,
    apiPage: page - 1,
    size,
  };
}
