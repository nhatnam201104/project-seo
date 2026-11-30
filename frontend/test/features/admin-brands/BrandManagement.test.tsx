import { URLSearchParams as NodeURLSearchParams } from "node:url";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryRouter,
  redirect,
  RouterProvider,
  useActionData,
} from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Page } from "~/core/api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import { BrandManagement } from "~/features/admin-brands/components/BrandManagement";
import type { AdminBrandQuery } from "~/features/admin-brands/lib/brand-meta";
import type { BrandActionData } from "~/features/admin-brands/services/brand-action.server";

beforeEach(() => {
  vi.stubGlobal("URLSearchParams", NodeURLSearchParams);
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

const RAYBAN_ID = "550e8400-e29b-41d4-a716-446655440000";
const OAKLEY_ID = "660e8400-e29b-41d4-a716-446655440001";

const sampleBrands: BrandItem[] = [
  {
    id: RAYBAN_ID,
    name: "Ray-Ban",
    slug: "ray-ban",
    logo_url: "https://cdn.projectsale.vn/brands/ray-ban.webp",
    info: "Thương hiệu mắt kính biểu tượng từ 1937.",
    meta_title: "Mắt kính Ray-Ban",
    meta_description: "Bộ sưu tập Ray-Ban chính hãng",
    status: "ACTIVE",
    product_count: 12,
    created_at: "2026-11-29T08:00:00Z",
    updated_at: "2026-11-30T10:00:00Z",
  },
  {
    id: OAKLEY_ID,
    name: "Oakley",
    slug: "oakley",
    logo_url: null,
    info: "Kính thể thao hiệu năng cao.",
    meta_title: null,
    meta_description: null,
    status: "INACTIVE",
    product_count: 0,
    created_at: "2026-11-29T09:00:00Z",
    updated_at: null,
  },
];

const defaultPage: Page<BrandItem> = {
  content: sampleBrands,
  totalElements: 2,
  totalPages: 2,
  number: 0,
  size: 20,
};

const defaultQuery: AdminBrandQuery = {
  q: "",
  status: "",
  sort: "name,asc",
  page: 1,
  apiPage: 0,
  size: 20,
};

function renderWorkspace(options?: {
  pageData?: Page<BrandItem>;
  query?: AdminBrandQuery;
  loadError?: string | null;
  initialUrl?: string;
  action?: (args: { request: Request }) => Promise<unknown> | unknown;
  staticActionData?: BrandActionData;
}) {
  const pageData = options?.pageData ?? defaultPage;
  const query = options?.query ?? defaultQuery;

  function Harness() {
    const routeActionData = useActionData() as BrandActionData | undefined;
    return (
      <BrandManagement
        pageData={pageData}
        query={query}
        loadError={options?.loadError ?? null}
        actionData={routeActionData ?? options?.staticActionData}
      />
    );
  }

  const router = createMemoryRouter(
    [
      {
        path: "/admin/brands",
        element: <Harness />,
        action: options?.action,
      },
    ],
    { initialEntries: [options?.initialUrl ?? "/admin/brands"] },
  );

  render(<RouterProvider router={router} />);
  return { router };
}

describe("BrandManagement", () => {
  it("hiển thị bảng thương hiệu với slug, trạng thái ACTIVE/INACTIVE, product_count, phân trang và notice", async () => {
    renderWorkspace({ initialUrl: "/admin/brands?notice=created" });

    expect(
      await screen.findByRole("heading", { name: "Quản lý thương hiệu" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Đã tạo thương hiệu mới.",
    );

    expect(screen.getByText("Ray-Ban")).toBeInTheDocument();
    expect(screen.getByText("ray-ban")).toBeInTheDocument();
    expect(screen.getByText("Oakley")).toBeInTheDocument();
    expect(screen.getByText("oakley")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(
      screen.getByText("Đang hiển thị", { selector: ".adm-status-badge" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Đang ẩn", { selector: ".adm-status-badge" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /Trang sau/ }),
    ).toHaveAttribute("href", "/admin/brands?page=2");
  });

  it("mở drawer tạo mới KHÔNG có ô nhập slug, có preview logo live + fallback khi ảnh lỗi và validate client", async () => {
    const user = userEvent.setup();
    const actionSpy = vi.fn();
    renderWorkspace({ action: actionSpy });

    await screen.findByText("Ray-Ban");
    await user.click(screen.getByRole("button", { name: /Thêm thương hiệu/ }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByLabelText("Tên thương hiệu"),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Trạng thái")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("URL logo")).toBeInTheDocument();
    expect(
      within(dialog).queryByLabelText(/slug/i),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByText(/Slug sẽ được tự động sinh từ tên/),
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText("Tên thương hiệu"), "Gucci");
    await user.type(
      within(dialog).getByLabelText("URL logo"),
      "https://cdn.projectsale.vn/brands/gucci.webp",
    );

    const previewImg = within(dialog).getByRole("img", {
      name: "Xem trước logo Gucci",
    });
    expect(previewImg).toHaveAttribute(
      "src",
      "https://cdn.projectsale.vn/brands/gucci.webp",
    );

    fireEvent.error(previewImg);
    expect(
      within(dialog).queryByRole("img", { name: "Xem trước logo Gucci" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByText(/Không tải được ảnh từ URL này/),
    ).toBeInTheDocument();

    await user.clear(within(dialog).getByLabelText("Tên thương hiệu"));
    await user.click(
      within(dialog).getByRole("button", { name: "Tạo thương hiệu" }),
    );
    expect(
      await within(dialog).findByText("Vui lòng nhập tên thương hiệu."),
    ).toBeInTheDocument();
    expect(actionSpy).not.toHaveBeenCalled();
  });

  it("mở drawer sửa hiển thị slug chỉ đọc cố định và submit cập nhật thành công", async () => {
    const user = userEvent.setup();
    const submitted: Record<string, string>[] = [];
    renderWorkspace({
      action: async ({ request }) => {
        const formData = await request.formData();
        submitted.push(
          Object.fromEntries(
            [...formData.entries()].map(([k, v]) => [k, String(v)]),
          ),
        );
        return redirect("/admin/brands?notice=updated");
      },
    });

    await screen.findByText("Ray-Ban");
    const row = screen.getByRole("row", { name: /Ray-Ban/ });
    await user.click(within(row).getByRole("button", { name: "Sửa" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Tên thương hiệu")).toHaveValue(
      "Ray-Ban",
    );
    expect(
      within(dialog).getByText("Slug cố định (không đổi khi sửa tên)"),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("ray-ban")).toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/slug/i)).not.toBeInTheDocument();

    await user.clear(within(dialog).getByLabelText("Tên thương hiệu"));
    await user.type(
      within(dialog).getByLabelText("Tên thương hiệu"),
      "Ray-Ban Official",
    );
    await user.selectOptions(
      within(dialog).getByLabelText("Trạng thái"),
      "INACTIVE",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Lưu thay đổi" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Đã cập nhật thương hiệu.",
    );
    expect(submitted).toEqual([
      expect.objectContaining({
        intent: "update",
        id: RAYBAN_ID,
        name: "Ray-Ban Official",
        status: "INACTIVE",
      }),
    ]);
  });

  it("xác nhận xóa trong giao diện và hiển thị lỗi 409 khi brand còn sản phẩm liên kết", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm");
    renderWorkspace({
      action: async () =>
        ({
          intent: "delete",
          targetId: RAYBAN_ID,
          error: "Không thể xóa thương hiệu đang còn sản phẩm liên kết",
          fieldErrors: {},
        }) satisfies BrandActionData,
    });

    await screen.findByText("Ray-Ban");
    const row = screen.getByRole("row", { name: /Ray-Ban/ });
    await user.click(within(row).getByRole("button", { name: "Xóa" }));

    expect(confirmSpy).not.toHaveBeenCalled();
    const confirmRegion = screen.getByRole("region", {
      name: "Xác nhận xóa thương hiệu",
    });
    expect(confirmRegion).toHaveTextContent("Ray-Ban");

    await user.click(
      within(confirmRegion).getByRole("button", { name: "Xác nhận xóa" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể xóa thương hiệu đang còn sản phẩm liên kết",
    );
    confirmSpy.mockRestore();
  });

  it("hiển thị trạng thái lỗi tải dữ liệu và trạng thái rỗng (có và không có bộ lọc)", async () => {
    renderWorkspace({
      pageData: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
      loadError: "Không thể kết nối đến máy chủ.",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể kết nối đến máy chủ.",
    );

    cleanup();
    renderWorkspace({
      pageData: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    });
    expect(
      await screen.findByText("Chưa có thương hiệu nào"),
    ).toBeInTheDocument();

    cleanup();
    renderWorkspace({
      pageData: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
      query: { ...defaultQuery, q: "unknown" },
    });
    expect(
      await screen.findByText("Không tìm thấy thương hiệu phù hợp"),
    ).toBeInTheDocument();
  });
});
