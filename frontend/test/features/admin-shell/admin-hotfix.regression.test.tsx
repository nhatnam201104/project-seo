import { readFileSync } from "node:fs";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, type ShouldRevalidateFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import { AdminResourceWorkspace } from "~/features/admin-shared/components/AdminResourceWorkspace";
import type {
  AdminResourceDefinition,
  AdminResourceRecord,
  AdminResourceService,
} from "~/features/admin-shared/lib/admin-resource.types";
import { createMockAdminResourceService } from "~/features/admin-shared/services/mock-admin-resource.service";
import AdminLayout, { ErrorBoundary as AdminErrorBoundary, shouldRevalidate as adminShouldRevalidate } from "~/layouts/admin-layout";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

const sampleDefinition: AdminResourceDefinition = {
  eyebrow: "Test",
  title: "Đơn hàng",
  description: "Workspace test",
  entityLabel: "Đơn hàng",
  countLabel: "đơn hàng",
  searchPlaceholder: "Tìm đơn hàng",
  createLabel: "Thêm đơn hàng",
  columns: [{ key: "code", label: "Mã" }],
  formFields: [{ key: "code", label: "Mã", placeholder: "ORD-01" }],
  statuses: [
    { value: "ACTIVE", label: "Đang xử lý", tone: "positive" },
    { value: "INACTIVE", label: "Đã huỷ", tone: "neutral" },
  ],
};

const initialRows: ReadonlyArray<AdminResourceRecord> = [
  {
    id: "1",
    title: "Đơn #1001",
    subtitle: "Nguyễn Văn A",
    status: "ACTIVE",
    attributes: { code: "ORD-1001" },
    updatedAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "2",
    title: "Đơn #1002",
    subtitle: "Trần Thị B",
    status: "INACTIVE",
    attributes: { code: "ORD-1002" },
    updatedAt: "2026-12-01T00:00:00Z",
  },
];

const nextRows: ReadonlyArray<AdminResourceRecord> = [
  {
    id: "3",
    title: "Đơn #2001",
    subtitle: "Lê Văn C",
    status: "ACTIVE",
    attributes: { code: "ORD-2001" },
    updatedAt: "2026-12-02T00:00:00Z",
  },
];

function makeShouldRevalidateArgs(
  overrides: Partial<ShouldRevalidateFunctionArgs> & { current: string; next: string },
): ShouldRevalidateFunctionArgs {
  return {
    currentUrl: new URL(overrides.current, "http://localhost"),
    nextUrl: new URL(overrides.next, "http://localhost"),
    currentParams: overrides.currentParams ?? {},
    nextParams: overrides.nextParams ?? {},
    formMethod: overrides.formMethod,
    formAction: overrides.formAction,
    formEncType: overrides.formEncType,
    text: overrides.text,
    formData: overrides.formData,
    json: overrides.json,
    actionStatus: overrides.actionStatus,
    actionResult: overrides.actionResult,
    defaultShouldRevalidate: overrides.defaultShouldRevalidate ?? true,
  };
}

describe("Admin UI & Sidebar hotfix regressions", () => {
  it("aligns admin header, shell body, sidebar height and footer without 1360px/1680px mismatch or 73px overflow", () => {
    const shellCss = readFileSync("app/features/admin-shell/styles/admin-shell.css", "utf8");
    const layoutCss = readFileSync("app/components/layout/layout.css", "utf8");
    const dashboardCss = readFileSync(
      "app/features/admin-dashboard/styles/admin-dashboard.css",
      "utf8",
    );

    expect(shellCss).toMatch(/\.admin-preview\s*\{[\s\S]*?--admin-header-height:\s*73px;/);
    expect(shellCss).toMatch(/\.admin-preview\s*\{[\s\S]*?--admin-shell-gutter:/);

    expect(shellCss).toMatch(
      /\.admin-shell-body\s*\{[\s\S]*?width:\s*100%;[\s\S]*?min-height:\s*calc\(100svh - var\(--admin-header-height, 73px\)\);[\s\S]*?margin-inline:\s*0;/,
    );
    expect(shellCss).not.toContain("min(100%, 1680px)");

    expect(shellCss).toMatch(
      /\.admin-shell-content\s*\{[\s\S]*?min-width:\s*0;[\s\S]*?var\(--admin-shell-gutter/,
    );

    expect(shellCss).toMatch(
      /\.admin-sidebar\s*\{[\s\S]*?height:\s*calc\(100svh - var\(--admin-header-height, 73px\)\);[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;/,
    );

    const mobileMediaMatch = shellCss.match(/@media\s*\(max-width:\s*880px\)\s*\{[\s\S]*$/);
    expect(mobileMediaMatch?.[0]).toBeDefined();
    expect(mobileMediaMatch?.[0]).toMatch(/\.admin-sidebar\s*\{[\s\S]*?height:\s*100svh;/);

    expect(layoutCss).not.toContain("1360px");
    expect(layoutCss).toMatch(
      /\.admin-preview \.admin-header\s*\{[\s\S]*?width:\s*100%;[\s\S]*?min-height:\s*var\(--admin-header-height, 73px\);[\s\S]*?var\(--admin-shell-gutter/,
    );
    expect(layoutCss).not.toMatch(/\.admin-preview \.admin-header\s*\{[^}]*position:\s*sticky/);
    expect(layoutCss).toMatch(
      /\.admin-preview \.admin-footer\s*\{[\s\S]*?width:\s*100%;[\s\S]*?padding-inline:\s*var\(--admin-shell-gutter/,
    );
    expect(layoutCss).toContain("calc((100vw - 1120px) / 2 + 20px)");

    expect(dashboardCss).not.toMatch(/@media\s*\(max-width:\s*720px\)\s*\{\s*\.admin-preview \.app-shell__main/);
  });

  it("enforces shouldRevalidate contract for internal /admin transitions vs form actions, boundaries and manual revalidation", () => {
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/admin", next: "/admin/orders" }),
      ),
    ).toBe(false);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/admin/brands", next: "/admin/categories" }),
      ),
    ).toBe(false);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/admin/brands?page=1", next: "/admin/brands?page=2" }),
      ),
    ).toBe(false);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({
          current: "/admin/brands",
          next: "/admin/brands?q=ray",
          formMethod: "GET",
        }),
      ),
    ).toBe(false);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({
          current: "/admin/brands",
          next: "/admin/brands?notice=created",
          formMethod: "POST",
        }),
      ),
    ).toBe(true);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({
          current: "/admin/brands",
          next: "/admin/brands",
          actionStatus: 200,
        }),
      ),
    ).toBe(true);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/", next: "/admin" }),
      ),
    ).toBe(true);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/admin/orders", next: "/" }),
      ),
    ).toBe(true);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/admin-other", next: "/admin" }),
      ),
    ).toBe(true);
    expect(
      adminShouldRevalidate(
        makeShouldRevalidateArgs({ current: "/admin/brands", next: "/admin/brands" }),
      ),
    ).toBe(true);
  });

  it("does not re-invoke admin-layout loader across more than 100 rapid sidebar clicks while keeping reload recovery intact", async () => {
    const user = userEvent.setup();
    const layoutLoaderSpy = vi.fn(async () => ({
      user: { id: "admin-1", email: "admin@test.local", role: "ADMIN" },
    }));

    let failBrands = false;
    const router = createMemoryRouter(
      [
        { path: "/", element: <h1>Storefront</h1> },
        {
          path: "/admin",
          loader: layoutLoaderSpy,
          shouldRevalidate: adminShouldRevalidate,
          element: <AdminLayout />,
          ErrorBoundary: AdminErrorBoundary as never,
          HydrateFallback: () => null,
          children: [
            { index: true, element: <h1>Tổng quan</h1> },
            { path: "products", element: <h1>Sản phẩm</h1> },
            { path: "orders", element: <h1>Đơn hàng</h1> },
            { path: "categories", element: <h1>Danh mục</h1> },
            {
              path: "brands",
              loader: () => {
                if (failBrands) {
                  throw new Response("Lỗi tải thương hiệu", { status: 503 });
                }
                return null;
              },
              element: <h1>Thương hiệu</h1>,
            },
            { path: "promotions", element: <h1>Khuyến mãi</h1> },
            { path: "blog", element: <h1>Bài viết</h1> },
            { path: "reviews", element: <h1>Đánh giá</h1> },
            { path: "users", element: <h1>Người dùng</h1> },
          ],
        },
      ],
      { initialEntries: ["/admin"] },
    );

    render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { name: "Tổng quan" });
    expect(layoutLoaderSpy).toHaveBeenCalledTimes(1);

    expect(screen.queryByRole("link", { name: "Đánh giá" })).not.toBeInTheDocument();

    const linkNames = [
      "Sản phẩm & kho",
      "Đơn hàng",
      "Danh mục",
      "Thương hiệu",
      "Khuyến mãi",
      "Bài viết",
      "Người dùng",
      "Tổng quan",
    ];
    for (let index = 0; index < 110; index += 1) {
      const targetName = linkNames[index % linkNames.length]!;
      await user.click(screen.getByRole("link", { name: targetName }));
    }

    expect(layoutLoaderSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("link", { name: "Đơn hàng" }));
    expect(await screen.findByRole("heading", { name: "Đơn hàng" })).toBeInTheDocument();
    const beforeSameClickLocation = router.state.location.key;
    await user.click(screen.getByRole("link", { name: "Đơn hàng" }));
    expect(router.state.location.key).toBe(beforeSameClickLocation);
    expect(layoutLoaderSpy).toHaveBeenCalledTimes(1);

    failBrands = true;
    await user.click(screen.getByRole("link", { name: "Thương hiệu" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể tải trang quản trị (503)");

    failBrands = false;
    await user.click(screen.getByRole("button", { name: "Thử tải lại" }));
    expect(await screen.findByRole("heading", { name: "Thương hiệu" })).toBeInTheDocument();
    expect(layoutLoaderSpy).toHaveBeenCalledTimes(2);
  });

  it("prevents double-highlight and stale is-pending on AdminSidebar when switching routes quickly", async () => {
    const user = userEvent.setup();
    let resolveBrands!: (value: null) => void;
    let resolveCategories!: (value: null) => void;
    const brandsPromise = new Promise<null>((resolve) => {
      resolveBrands = resolve;
    });
    const categoriesPromise = new Promise<null>((resolve) => {
      resolveCategories = resolve;
    });

    const router = createMemoryRouter(
      [
        {
          path: "/admin",
          element: <AdminLayout />,
          ErrorBoundary: AdminErrorBoundary as never,
          HydrateFallback: () => null,
          children: [
            { index: true, element: <h1>Tổng quan</h1> },
            { path: "brands", loader: () => brandsPromise, element: <h1>Thương hiệu</h1> },
            { path: "categories", loader: () => categoriesPromise, element: <h1>Danh mục</h1> },
          ],
        },
      ],
      { initialEntries: ["/admin"] },
    );

    render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { name: "Tổng quan" });

    const brandsLink = screen.getByRole("link", { name: "Thương hiệu" });
    const categoriesLink = screen.getByRole("link", { name: "Danh mục" });

    await user.click(brandsLink);
    await waitFor(() => expect(brandsLink).toHaveClass("is-pending"));
    expect(brandsLink).not.toHaveClass("is-active");

    await user.click(categoriesLink);
    await waitFor(() => expect(categoriesLink).toHaveClass("is-pending"));
    expect(brandsLink).not.toHaveClass("is-pending");
    expect(categoriesLink).not.toHaveClass("is-active");

    await act(async () => {
      resolveCategories(null);
    });
    expect(await screen.findByRole("heading", { name: "Danh mục" })).toBeInTheDocument();

    await act(async () => {
      resolveBrands(null);
    });

    const sidebarLinks = screen.getAllByRole("link").filter((el) => el.closest("#admin-sidebar"));
    expect(sidebarLinks.filter((el) => el.classList.contains("is-pending"))).toHaveLength(0);
    expect(sidebarLinks.filter((el) => el.classList.contains("is-active"))).toEqual([
      categoriesLink,
    ]);
  });

  it("never applies is-active and is-pending simultaneously on the same link when resetting query on active route", async () => {
    const user = userEvent.setup();
    let resolveBrands!: (value: null) => void;
    const brandsResetPromise = new Promise<null>((resolve) => {
      resolveBrands = resolve;
    });
    let initialLoad = true;

    const router = createMemoryRouter(
      [
        {
          path: "/admin",
          element: <AdminLayout />,
          ErrorBoundary: AdminErrorBoundary as never,
          HydrateFallback: () => null,
          children: [
            {
              path: "brands",
              loader: () => {
                if (initialLoad) {
                  initialLoad = false;
                  return null;
                }
                return brandsResetPromise;
              },
              element: <h1>Thương hiệu</h1>,
            },
          ],
        },
      ],
      { initialEntries: ["/admin/brands?q=ray"] },
    );

    render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { name: "Thương hiệu" });

    const brandsLink = screen.getByRole("link", { name: "Thương hiệu" });
    expect(brandsLink).toHaveClass("is-active");

    await user.click(brandsLink);
    await waitFor(() => expect(brandsLink).toHaveClass("is-pending"));
    expect(brandsLink).not.toHaveClass("is-active");

    await act(async () => {
      resolveBrands(null);
    });
    await waitFor(() => expect(brandsLink).not.toHaveClass("is-pending"));
    expect(brandsLink).toHaveClass("is-active");
  });

  it("renders AdminResourceWorkspace mock records synchronously with zero loading spinner flicker", async () => {
    const user = userEvent.setup();
    const serviceA = createMockAdminResourceService(initialRows);
    const serviceB = createMockAdminResourceService(nextRows);

    const { container, rerender } = render(
      <AdminResourceWorkspace definition={sampleDefinition} service={serviceA} />,
    );

    expect(screen.getByText("Đơn #1001")).toBeInTheDocument();
    expect(screen.getByText("Đơn #1002")).toBeInTheDocument();
    expect(screen.queryByText(/Đang tải dữ liệu minh họa/)).not.toBeInTheDocument();
    expect(container.querySelector("section.adm-management")).toHaveAttribute("aria-busy", "false");

    rerender(<AdminResourceWorkspace definition={sampleDefinition} service={serviceB} />);
    expect(screen.getByText("Đơn #2001")).toBeInTheDocument();
    expect(screen.queryByText(/Đang tải dữ liệu minh họa/)).not.toBeInTheDocument();
    expect(container.querySelector("section.adm-management")).toHaveAttribute("aria-busy", "false");

    await user.click(screen.getByRole("button", { name: /Thêm đơn hàng/ }));
    await user.type(screen.getByLabelText("Tên / tiêu đề"), "Đơn #2002");
    await user.type(screen.getByLabelText("Thông tin phụ"), "Phạm Thị D");
    await user.type(screen.getByLabelText("Mã"), "ORD-2002");
    await user.click(screen.getByRole("button", { name: "Tạo bản ghi" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Đơn #2002")).toBeInTheDocument();
    expect(screen.queryByText(/Đang tải dữ liệu minh họa/)).not.toBeInTheDocument();

    let resolveAsync!: (rows: ReadonlyArray<AdminResourceRecord>) => void;
    const asyncService: AdminResourceService = {
      list: () =>
        new Promise((resolve) => {
          resolveAsync = resolve;
        }),
      create: async () => nextRows[0]!,
      update: async () => nextRows[0]!,
    };
    rerender(<AdminResourceWorkspace definition={sampleDefinition} service={asyncService} />);
    expect(screen.getByText(/Đang tải dữ liệu minh họa/)).toBeInTheDocument();
    await act(async () => {
      resolveAsync(initialRows);
    });
    expect(await screen.findByText("Đơn #1001")).toBeInTheDocument();
  });
});
