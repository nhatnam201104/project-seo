import { URLSearchParams as NodeURLSearchParams } from "node:url";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryRouter,
  redirect,
  RouterProvider,
  useActionData,
} from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminCategoryNode } from "~/features/admin-categories/api/category.types";
import { CategoryManagement } from "~/features/admin-categories/components/CategoryManagement";
import type { CategoryActionData } from "~/features/admin-categories/services/category-action.server";

beforeEach(() => {
  vi.stubGlobal("URLSearchParams", NodeURLSearchParams);
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

const ROOT_ID = "11111111-1111-4111-8111-111111111111";
const CHILD_ID = "22222222-2222-4222-8222-222222222222";
const GRAND_ID = "33333333-3333-4333-8333-333333333333";

const sampleTree: AdminCategoryNode[] = [
  {
    id: ROOT_ID,
    name: "Kính cận",
    slug: "kinh-can",
    image_url: null,
    parent_id: null,
    path: "/1/",
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    depth: 1,
    product_count: 5,
    created_at: "2026-11-29T08:00:00Z",
    updated_at: "2026-11-29T09:00:00Z",
    children: [
      {
        id: CHILD_ID,
        name: "Gọng titan",
        slug: "gong-titan",
        image_url: "/images/titan.png",
        parent_id: ROOT_ID,
        path: "/1/2/",
        meta_title: "Gọng titan",
        meta_description: "Siêu nhẹ",
        status: "INACTIVE",
        depth: 2,
        product_count: 2,
        created_at: "2026-11-29T08:15:00Z",
        updated_at: null,
        children: [
          {
            id: GRAND_ID,
            name: "Gọng titan tròn",
            slug: "gong-titan-tron",
            image_url: null,
            parent_id: CHILD_ID,
            path: "/1/2/3/",
            meta_title: null,
            meta_description: null,
            status: "ACTIVE",
            depth: 3,
            product_count: 0,
            created_at: "2026-11-29T08:30:00Z",
            updated_at: null,
            children: [],
          },
        ],
      },
    ],
  },
];

function renderWorkspace(options?: {
  tree?: AdminCategoryNode[];
  loadError?: string | null;
  initialUrl?: string;
  action?: (args: { request: Request }) => Promise<unknown> | unknown;
  staticActionData?: CategoryActionData;
}) {
  const tree = options?.tree ?? sampleTree;

  function Harness() {
    const routeActionData = useActionData() as CategoryActionData | undefined;
    return (
      <CategoryManagement
        tree={tree}
        loadError={options?.loadError ?? null}
        actionData={routeActionData ?? options?.staticActionData}
      />
    );
  }

  const router = createMemoryRouter(
    [
      {
        path: "/admin/categories",
        element: <Harness />,
        action: options?.action,
      },
    ],
    { initialEntries: [options?.initialUrl ?? "/admin/categories"] },
  );

  render(<RouterProvider router={router} />);
  return { router };
}

describe("CategoryManagement", () => {
  it("hiển thị cây danh mục đầy đủ 3 cấp với slug, badge trạng thái, notice và không còn cột thứ tự", async () => {
    renderWorkspace({ initialUrl: "/admin/categories?notice=created" });

    expect(
      await screen.findByRole("heading", { name: "Quản lý danh mục" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Đã tạo danh mục mới.");

    expect(screen.getByText("Kính cận")).toBeInTheDocument();
    expect(screen.getByText("kinh-can")).toBeInTheDocument();
    expect(screen.getByText("Gọng titan")).toBeInTheDocument();
    expect(screen.getByText("gong-titan")).toBeInTheDocument();
    expect(screen.getByText("Gọng titan tròn")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Thứ tự" })).not.toBeInTheDocument();

    expect(screen.getAllByText("Đang hiển thị", { selector: ".adm-status-badge" })).toHaveLength(2);
    expect(screen.getByText("Đang ẩn", { selector: ".adm-status-badge" })).toBeInTheDocument();
  });

  it("mở drawer thêm mới không có trường Thứ tự hiển thị, lọc bỏ nút cấp 3 khỏi select cha và validate phía client", async () => {
    const user = userEvent.setup();
    const actionSpy = vi.fn();
    renderWorkspace({ action: actionSpy });

    await screen.findByText("Kính cận");
    await user.click(screen.getByRole("button", { name: /Thêm danh mục/ }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Tên danh mục")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Danh mục cha")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("URL ảnh")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Meta title")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Meta description")).toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Thứ tự hiển thị")).not.toBeInTheDocument();
    expect(within(dialog).getByLabelText("Trạng thái")).toBeInTheDocument();

    const parentSelect = within(dialog).getByLabelText("Danh mục cha");
    expect(within(parentSelect).getByRole("option", { name: "Kính cận" })).toBeInTheDocument();
    expect(within(parentSelect).getByRole("option", { name: "— Gọng titan" })).toBeInTheDocument();
    expect(
      within(parentSelect).queryByRole("option", { name: /Gọng titan tròn/ }),
    ).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Tạo danh mục" }));
    expect(await within(dialog).findByText("Vui lòng nhập tên danh mục.")).toBeInTheDocument();
    expect(actionSpy).not.toHaveBeenCalled();
  });

  it("mở drawer sửa loại trừ chính nó và con cháu khỏi select cha, hiển thị lỗi 409 từ server", async () => {
    const user = userEvent.setup();
    renderWorkspace({
      action: async () =>
        ({
          intent: "update",
          targetId: ROOT_ID,
          error: "Cây danh mục chỉ hỗ trợ tối đa 3 cấp",
          fieldErrors: {},
        }) satisfies CategoryActionData,
    });

    await screen.findByText("Kính cận");
    const rootRow = screen.getByRole("row", { name: /Kính cận/ });
    await user.click(within(rootRow).getByRole("button", { name: "Sửa" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Tên danh mục")).toHaveValue("Kính cận");

    const parentSelect = within(dialog).getByLabelText("Danh mục cha");
    expect(within(parentSelect).queryByRole("option", { name: "Kính cận" })).not.toBeInTheDocument();
    expect(
      within(parentSelect).queryByRole("option", { name: /Gọng titan/ }),
    ).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Lưu thay đổi" }));
    expect(
      await within(dialog).findByText("Cây danh mục chỉ hỗ trợ tối đa 3 cấp"),
    ).toBeInTheDocument();
  });

  it("xác nhận xóa ngay trong giao diện (không dùng window.confirm) và hiển thị lỗi 409 khi còn con", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm");
    renderWorkspace({
      action: async () =>
        ({
          intent: "delete",
          targetId: ROOT_ID,
          error: "Không thể xóa danh mục vì vẫn còn danh mục con",
          fieldErrors: {},
        }) satisfies CategoryActionData,
    });

    await screen.findByText("Kính cận");
    const rootRow = screen.getByRole("row", { name: /Kính cận/ });
    await user.click(within(rootRow).getByRole("button", { name: "Xóa" }));

    expect(confirmSpy).not.toHaveBeenCalled();
    const confirmRegion = screen.getByRole("region", {
      name: "Xác nhận xóa danh mục",
    });
    expect(confirmRegion).toHaveTextContent("Kính cận");

    await user.click(
      within(confirmRegion).getByRole("button", { name: "Xác nhận xóa" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể xóa danh mục vì vẫn còn danh mục con",
    );
    confirmSpy.mockRestore();
  });

  it("tự đóng drawer và hiện notice khi tạo mới thành công mà không gửi sort_order", async () => {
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
        return redirect("/admin/categories?notice=created");
      },
    });

    await screen.findByText("Kính cận");
    await user.click(screen.getByRole("button", { name: /Thêm danh mục/ }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Tên danh mục"), "Kính râm mới");
    await user.selectOptions(within(dialog).getByLabelText("Danh mục cha"), ROOT_ID);
    await user.click(within(dialog).getByRole("button", { name: "Tạo danh mục" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Đã tạo danh mục mới.");
    expect(submitted).toEqual([
      expect.objectContaining({
        intent: "create",
        name: "Kính râm mới",
        parent_id: ROOT_ID,
        status: "ACTIVE",
      }),
    ]);
    expect(submitted[0]).not.toHaveProperty("sort_order");
  });

  it("hiển thị trạng thái lỗi tải dữ liệu và trạng thái rỗng", async () => {
    renderWorkspace({ tree: [], loadError: "Không thể kết nối đến máy chủ." });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể kết nối đến máy chủ.",
    );

    cleanup();
    renderWorkspace({ tree: [] });
    expect(await screen.findByText("Chưa có danh mục nào")).toBeInTheDocument();
  });
});
