import type { AdminStatusOption } from "~/features/admin-shared/lib/admin-resource.types";
import type { CategoryStatus } from "../api/category.types";

export const CATEGORY_STATUS_OPTIONS: ReadonlyArray<
  AdminStatusOption & { readonly value: CategoryStatus }
> = [
  { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
  { value: "UNACTIVE", label: "Đã ẩn", tone: "neutral" },
  { value: "PENDING", label: "Chờ duyệt", tone: "warning" },
];

export const CATEGORY_STATUS_MAP: Record<CategoryStatus, AdminStatusOption> = {
  ACTIVE: { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
  UNACTIVE: { value: "UNACTIVE", label: "Đã ẩn", tone: "neutral" },
  PENDING: { value: "PENDING", label: "Chờ duyệt", tone: "warning" },
};

export type CategoryNotice = "created" | "updated" | "deleted";

export const CATEGORY_NOTICES: Record<CategoryNotice, string> = {
  created: "Đã tạo danh mục mới.",
  updated: "Đã cập nhật danh mục.",
  deleted: "Đã xóa danh mục.",
};

export function isCategoryNotice(value: string | null): value is CategoryNotice {
  return (
    value !== null &&
    Object.prototype.hasOwnProperty.call(CATEGORY_NOTICES, value)
  );
}
