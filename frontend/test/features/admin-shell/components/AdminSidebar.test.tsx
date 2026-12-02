import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminSidebar } from "~/features/admin-shell/components/AdminSidebar";
import { ADMIN_PRODUCT_SORT_OPTIONS } from "~/features/admin-products/lib/product-meta";

afterEach(cleanup);

function renderSidebar(overrides: Partial<React.ComponentProps<typeof AdminSidebar>> = {}) {
  const props = {
    collapsed: false,
    mobileOpen: false,
    onCollapseToggle: vi.fn(),
    onCloseMobile: vi.fn(),
    ...overrides,
  };
  const router = createMemoryRouter([{ path: "*", element: <AdminSidebar {...props} /> }], {
    initialEntries: ["/admin/products"],
  });
  render(<RouterProvider router={router} />);
  return props;
}

describe("AdminSidebar", () => {
  it("marks the current workspace, exposes 8 destinations and hides Đánh giá", () => {
    renderSidebar();
    expect(screen.getByRole("link", { name: "Sản phẩm & kho" })).toHaveClass("is-active");
    expect(screen.getByRole("link", { name: "Danh mục" })).toHaveAttribute(
      "href",
      "/admin/categories",
    );
    expect(screen.getByRole("link", { name: "Thương hiệu" })).toHaveAttribute(
      "href",
      "/admin/brands",
    );
    expect(screen.queryByRole("link", { name: "Đánh giá" })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(8);
    expect(
      ADMIN_PRODUCT_SORT_OPTIONS.some((option) => option.value === "ratingAvg,desc"),
    ).toBe(false);
  });

  it("supports collapse and Escape-close interactions", async () => {
    const user = userEvent.setup();
    const props = renderSidebar({ mobileOpen: true });
    await user.click(screen.getByRole("button", { name: "Thu gọn menu" }));
    expect(props.onCollapseToggle).toHaveBeenCalledOnce();
    await user.keyboard("{Escape}");
    expect(props.onCloseMobile).toHaveBeenCalled();
  });

  it("centers navigation icons when the desktop sidebar is collapsed", () => {
    renderSidebar({ collapsed: true });
    const productLink = screen.getByRole("link", { name: "Sản phẩm & kho" });
    expect(productLink).toHaveAttribute("title", "Sản phẩm & kho");

    const css = readFileSync("app/features/admin-shell/styles/admin-shell.css", "utf8");
    expect(css).toMatch(
      /\.admin-sidebar\[data-collapsed="true"\] \.admin-sidebar__nav a,[\s\S]*?justify-content:\s*center;/,
    );
    expect(screen.getByRole("button", { name: "Mở rộng menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("does not steal focus back to sidebar when parent re-renders with a new onCloseMobile reference", async () => {
    const user = userEvent.setup();
    const onCollapseToggle = vi.fn();
    let closeHandler = vi.fn();

    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <div>
              <button type="button">External action</button>
              <AdminSidebar
                collapsed={false}
                mobileOpen
                onCollapseToggle={onCollapseToggle}
                onCloseMobile={closeHandler}
              />
            </div>
          ),
        },
      ],
      { initialEntries: ["/admin"] },
    );

    const { rerender } = render(<RouterProvider router={router} />);
    const externalButton = screen.getByRole("button", { name: "External action" });
    await user.click(externalButton);
    expect(externalButton).toHaveFocus();

    closeHandler = vi.fn();
    rerender(<RouterProvider router={router} />);
    expect(externalButton).toHaveFocus();
  });
});
