import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { URLSearchParams as NodeURLSearchParams } from "node:url";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { createMemoryRouter, RouterProvider, useActionData, useLoaderData } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type {
  PromotionDetail,
  PromotionItem,
} from "~/features/admin-promotions/api/promotion.types";
import AdminPromotionsRoute from "~/routes/admin.promotions";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

type AdminPromotionsProps = ComponentProps<typeof AdminPromotionsRoute>;
type AdminPromotionsLoaderData = AdminPromotionsProps["loaderData"];
type AdminPromotionsActionData = AdminPromotionsProps["actionData"];

const SALE10_ID = "eeeeeeee-eeee-4eee-8eee-000000000001";
const GONG15_ID = "eeeeeeee-eeee-4eee-8eee-000000000003";
const CATEGORY_GONG_ID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000001";
const BRAND_MIRA_ID = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";
const PRODUCT_ROUND_ID = "11111111-1111-4111-8111-000000000001";

const SAMPLE_ITEMS: PromotionItem[] = [
  {
    id: SALE10_ID,
    code: "SALE10",
    name: "Ưu đãi tháng 12",
    description: "Giảm 10% toàn sàn",
    type: "PERCENT",
    value: 10,
    max_discount: 200000,
    min_value: 500000,
    usage_limit: 500,
    used_count: 14,
    per_user_limit: 1,
    start_at: "2026-01-01T00:00:00Z",
    end_at: "2099-12-31T16:59:59Z",
    status: "ACTIVE",
    effective_status: "ACTIVE",
    visibility: "PUBLIC",
    scope_type: "ALL",
    target_count: 0,
    version: 2,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-10T08:00:00Z",
  },
  {
    id: GONG15_ID,
    code: "GONG15",
    name: "Ưu đãi gọng kính",
    description: null,
    type: "PERCENT",
    value: 15,
    max_discount: 300000,
    min_value: 1000000,
    usage_limit: 200,
    used_count: 0,
    per_user_limit: 1,
    start_at: "2026-01-01T00:00:00Z",
    end_at: "2099-12-31T16:59:59Z",
    status: "ACTIVE",
    effective_status: "ACTIVE",
    visibility: "PUBLIC",
    scope_type: "CATEGORY",
    target_count: 1,
    version: 0,
    created_at: "2026-11-01T09:00:00Z",
    updated_at: null,
  },
];

const SAMPLE_EDITING: PromotionDetail = {
  ...SAMPLE_ITEMS[0]!,
  targets: [],
};

const SAMPLE_CATEGORIES: CategoryTreeNode[] = [
  {
    id: CATEGORY_GONG_ID,
    name: "Gọng kính",
    slug: "gong-kinh",
    parent_id: null,
    path: "/1/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 8,
    created_at: null,
    updated_at: null,
    children: [],
  },
];

const SAMPLE_BRANDS: BrandItem[] = [
  {
    id: BRAND_MIRA_ID,
    name: "Atelier Mira",
    slug: "atelier-mira",
    logo_url: null,
    info: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 5,
    created_at: null,
    updated_at: null,
  },
];

const DEFAULT_LOADER_DATA: AdminPromotionsLoaderData = {
  items: SAMPLE_ITEMS,
  pagination: {
    page: 0,
    size: 20,
    totalElements: 2,
    totalPages: 1,
  },
  filters: {
    q: "",
    status: "",
    type: "",
    visibility: "",
    page: 0,
  },
  editing: null,
  targetOptions: {
    categories: SAMPLE_CATEGORIES,
    brands: SAMPLE_BRANDS,
    products: [{ id: PRODUCT_ROUND_ID, name: "Gọng kính tròn Acetate – Titanium" }],
  },
  loadError: null,
};

function renderAdminPromotions(options?: {
  loaderData?: AdminPromotionsLoaderData;
  initialUrl?: string;
  loader?: (args: { request: Request }) => Promise<unknown> | unknown;
  action?: (args: { request: Request }) => Promise<unknown> | unknown;
  staticActionData?: AdminPromotionsActionData;
}) {
  const fallbackLoaderData = options?.loaderData ?? DEFAULT_LOADER_DATA;

  function Harness() {
    const loaderData = (useLoaderData() as AdminPromotionsLoaderData | undefined) ?? fallbackLoaderData;
    const actionData = (useActionData() as AdminPromotionsActionData | undefined) ?? options?.staticActionData;
    return (
      <AdminPromotionsRoute
        {...({ loaderData, actionData } as unknown as AdminPromotionsProps)}
      />
    );
  }

  const router = createMemoryRouter(
    [
      {
        path: "/admin/promotions",
        element: <Harness />,
        loader: options?.loader ?? (() => fallbackLoaderData),
        action: options?.action,
      },
    ],
    { initialEntries: [options?.initialUrl ?? "/admin/promotions"] },
  );

  render(<RouterProvider router={router} />);
  return { router };
}

beforeEach(() => {
  vi.stubGlobal("URLSearchParams", NodeURLSearchParams);
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("Admin Promotions Management (/admin/promotions)", () => {
  it("renders table, total counter, filter controls and eliminates mock file usage", async () => {
    const loaderRequests: string[] = [];
    renderAdminPromotions({
      loader: ({ request }) => {
        loaderRequests.push(request.url);
        return DEFAULT_LOADER_DATA;
      },
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Khuyến mãi & Voucher" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Campaigns / Conversion")).toBeInTheDocument();
    expect(screen.getByTestId("admin-promotions-total")).toHaveTextContent("2");

    const table = screen.getByTestId("admin-promotions-table");
    expect(within(table).getByTestId("promotion-row-SALE10")).toBeInTheDocument();
    expect(within(table).getByTestId("promotion-row-GONG15")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Tìm mã hoặc tên"), "sale");
    await user.selectOptions(screen.getByLabelText("Lọc trạng thái"), "ACTIVE");
    await user.selectOptions(screen.getByLabelText("Lọc loại giảm"), "PERCENT");
    await user.selectOptions(screen.getByLabelText("Lọc hiển thị"), "PUBLIC");

    const mockFilePath = resolve(
      __dirname,
      "../../../app/features/admin-promotions/data/promotions.mock.ts",
    );
    expect(existsSync(mockFilePath)).toBe(false);

    const routeSource = readFileSync(
      resolve(__dirname, "../../../app/routes/admin.promotions.tsx"),
      "utf8",
    );
    const componentSource = readFileSync(
      resolve(__dirname, "../../../app/features/admin-promotions/components/PromotionManagement.tsx"),
      "utf8",
    );
    expect(routeSource).not.toContain("promotions.mock");
    expect(componentSource).not.toContain("promotions.mock");
    expect(loaderRequests.length).toBeGreaterThanOrEqual(1);
  });

  it("opens create drawer, toggles scope target selector and max_discount field, validates empty submit and handles submitting + API alert", async () => {
    const user = userEvent.setup();
    let resolveAction: ((value: unknown) => void) | null = null;
    const actionSpy = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveAction = resolve;
        }),
    );

    renderAdminPromotions({ action: actionSpy });

    await screen.findByTestId("admin-promotions-table");
    await user.click(screen.getByRole("button", { name: "Tạo mã" }));

    const drawer = await screen.findByRole("dialog", { name: "Tạo voucher mới" });
    expect(drawer).toHaveAttribute("data-testid", "promotion-form-drawer");

    await user.click(within(drawer).getByRole("button", { name: "Lưu mã" }));
    const codeInput = within(drawer).getByLabelText(/Mã voucher/);
    await waitFor(() => expect(codeInput).toHaveAttribute("aria-invalid", "true"));
    expect(codeInput).toHaveAttribute("aria-describedby", "code-error");
    expect(
      within(drawer).getByText("Mã voucher gồm 3–40 ký tự A–Z, 0–9, '-' hoặc '_'"),
    ).toBeInTheDocument();
    expect(actionSpy).not.toHaveBeenCalled();

    await user.selectOptions(within(drawer).getByLabelText(/Loại giảm/), "AMOUNT");
    const maxDiscountInput = within(drawer).queryByLabelText(/Giảm tối đa/);
    if (maxDiscountInput) {
      expect(maxDiscountInput).toBeDisabled();
    }

    await user.selectOptions(within(drawer).getByLabelText(/Loại giảm/), "PERCENT");
    await user.selectOptions(within(drawer).getByLabelText(/Phạm vi áp dụng/), "CATEGORY");
    expect(within(drawer).getByText(/Đối tượng áp dụng/)).toBeInTheDocument();
    await user.click(within(drawer).getByLabelText("Gọng kính"));

    await user.type(codeInput, "TITAN15");
    await user.type(within(drawer).getByLabelText(/Tên chiến dịch/), "Ưu đãi gọng Titan");
    await user.clear(within(drawer).getByLabelText(/Giá trị giảm/));
    await user.type(within(drawer).getByLabelText(/Giá trị giảm/), "15");
    await user.type(within(drawer).getByLabelText(/Giảm tối đa/), "200000");
    await user.type(within(drawer).getByLabelText(/Bắt đầu/), "2026-12-01T00:00");
    await user.type(within(drawer).getByLabelText(/Kết thúc/), "2026-12-31T23:59");

    await user.click(within(drawer).getByRole("button", { name: "Lưu mã" }));

    await waitFor(() => {
      const savingBtn = within(drawer).getByRole("button", { name: "Đang lưu..." });
      expect(savingBtn).toBeDisabled();
    });

    resolveAction!({
      ok: false,
      intent: "create",
      error: "Mã voucher đã tồn tại",
    });

    expect(await within(drawer).findByRole("alert")).toHaveTextContent("Mã voucher đã tồn tại");
    expect(screen.getByRole("dialog", { name: "Tạo voucher mới" })).toBeInTheDocument();
  });

  it("opens edit drawer from ?edit= with locked code/type when used_count > 0 and removes ?edit= on close", async () => {
    const user = userEvent.setup();
    const { router } = renderAdminPromotions({
      initialUrl: `/admin/promotions?edit=${SALE10_ID}`,
      loaderData: {
        ...DEFAULT_LOADER_DATA,
        editing: SAMPLE_EDITING,
      },
    });

    const drawer = await screen.findByRole("dialog", { name: "Sửa voucher SALE10" });
    expect(within(drawer).getByTestId("promotion-locked-hint")).toHaveTextContent(
      "Đã phát sinh lượt dùng — không thể đổi mã và loại giảm.",
    );
    expect(within(drawer).getByLabelText(/Mã voucher/)).toBeDisabled();
    expect(within(drawer).getByLabelText(/Loại giảm/)).toBeDisabled();

    await user.click(within(drawer).getByRole("button", { name: "Hủy" }));
    await waitFor(() => {
      expect(router.state.location.search).not.toContain(`edit=${SALE10_ID}`);
    });
  });

  it("handles toggle-status, delete alertdialog with 409 error, loadError, empty and filter no-match states", async () => {
    const user = userEvent.setup();
    const submitted: Record<string, string>[] = [];

    renderAdminPromotions({
      action: async ({ request }) => {
        const form = await request.formData();
        const entry = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
        submitted.push(entry);
        if (entry.intent === "delete") {
          return {
            ok: false,
            intent: "delete",
            error: "Không thể xóa voucher đang gắn với đơn hàng đang xử lý",
          };
        }
        return { ok: true, intent: entry.intent };
      },
    });

    const row = await screen.findByTestId("promotion-row-SALE10");
    await user.click(within(row).getByRole("button", { name: "Tắt SALE10" }));
    await waitFor(() =>
      expect(submitted).toContainEqual(
        expect.objectContaining({
          intent: "toggle-status",
          id: SALE10_ID,
          status: "INACTIVE",
        }),
      ),
    );

    await user.click(within(row).getByRole("button", { name: "Xóa SALE10" }));
    const confirmDialog = await screen.findByRole("alertdialog", { name: "Xóa voucher SALE10" });
    await user.click(within(confirmDialog).getByRole("button", { name: "Xóa" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể xóa voucher đang gắn với đơn hàng đang xử lý",
    );

    cleanup();
    renderAdminPromotions({
      loaderData: {
        ...DEFAULT_LOADER_DATA,
        items: [],
        pagination: { page: 0, size: 20, totalElements: 0, totalPages: 0 },
        loadError: "Không thể kết nối máy chủ.",
      },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể kết nối máy chủ.");

    cleanup();
    renderAdminPromotions({
      loaderData: {
        ...DEFAULT_LOADER_DATA,
        items: [],
        pagination: { page: 0, size: 20, totalElements: 0, totalPages: 0 },
      },
    });
    expect(await screen.findByTestId("admin-promotions-empty")).toHaveTextContent(
      "Chưa có voucher nào",
    );

    cleanup();
    renderAdminPromotions({
      loaderData: {
        ...DEFAULT_LOADER_DATA,
        items: [],
        pagination: { page: 0, size: 20, totalElements: 0, totalPages: 0 },
        filters: { ...DEFAULT_LOADER_DATA.filters, q: "khong-ton-tai" },
      },
    });
    expect(await screen.findByText("Không có voucher phù hợp bộ lọc")).toBeInTheDocument();
  });
});
