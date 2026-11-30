import { AdminResourceWorkspace } from "~/features/admin-shared/components/AdminResourceWorkspace";
import { createMockAdminResourceService } from "~/features/admin-shared/services/mock-admin-resource.service";
import type { AdminResourceDefinition } from "~/features/admin-shared/lib/admin-resource.types";
import { ADMIN_CATALOG_MOCK } from "../data/catalog.mock";

const service = createMockAdminResourceService(ADMIN_CATALOG_MOCK);
const definition: AdminResourceDefinition = {
  eyebrow: "Brands / Merchandising",
  title: "Thương hiệu",
  entityLabel: "Thương hiệu",
  countLabel: "thương hiệu",
  description:
    "Quản lý danh sách thương hiệu mắt kính (dữ liệu minh họa), bao gồm slug và trạng thái hiển thị.",
  searchPlaceholder: "Tìm thương hiệu hoặc slug…",
  createLabel: "Thêm thương hiệu",
  columns: [
    { key: "slug", label: "Slug" },
    { key: "items", label: "Sản phẩm", format: (value) => `${value} mục` },
  ],
  formFields: [
    { key: "slug", label: "Slug", placeholder: "slug" },
    { key: "items", label: "Số sản phẩm", placeholder: "0", type: "number" },
  ],
  statuses: [
    { value: "ACTIVE", label: "Đang hiển thị", tone: "positive" },
    { value: "INACTIVE", label: "Đã ẩn", tone: "neutral" },
  ],
};

export function CatalogManagement() {
  return <AdminResourceWorkspace definition={definition} service={service} />;
}
