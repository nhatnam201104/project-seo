import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { ROLE } from "~/core/domain/enums";
import { AdminFooter } from "~/components/layout/admin/AdminFooter";
import { AdminHeader } from "~/components/layout/admin/AdminHeader";
import { ClientFooter } from "~/components/layout/client/ClientFooter";
import { ClientHeader } from "~/components/layout/client/ClientHeader";
import { MainLayout } from "~/components/layout/MainLayout";

function renderWithRouter(element: ReactElement) {
  const router = createMemoryRouter([{ path: "*", element }]);
  return render(<RouterProvider router={router} />);
}

afterEach(cleanup);

describe("application layout shells", () => {
  it("renders the client shell with 5-branch guest navigation", () => {
    renderWithRouter(
      <MainLayout
        variant="client"
        header={<ClientHeader user={null} />}
        footer={<ClientFooter />}
      >
        <h1>Danh sách sản phẩm</h1>
      </MainLayout>,
    );

    expect(screen.getByRole("banner")).toHaveClass("sf-header");
    for (const label of ["Gọng kính", "Tròng kính", "Kính mát", "Phụ kiện", "About"]) {
      expect(
        screen.getByRole("link", { name: new RegExp(`^${label}$`, "i") }),
      ).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.getByRole("link", { name: "Giỏ hàng, 0 sản phẩm" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Danh sách sản phẩm");
    expect(screen.getByRole("contentinfo")).toHaveClass("sf-footer");
    expect(
      screen.getByRole("link", { name: "Chính sách đổi trả" }),
    ).toHaveAttribute("href", "/policies/doi-tra");
    expect(
      screen.getByRole("link", { name: "Chính sách bảo mật" }),
    ).toHaveAttribute("href", "/policies/bao-mat");
  });

  it("shows authenticated client actions and the admin destination", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <ClientHeader
        user={{
          id: "f9f72790-5713-4f56-a931-99c08b747f5f",
          email: "admin@projectsale.vn",
          full_name: "Quản trị viên",
          phone: null,
          role: ROLE.ADMIN,
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Tài khoản \/ Account/ }));
    expect(
      screen.getByRole("link", { name: "Account overview" }),
    ).toHaveAttribute("href", "/account");
    expect(
      screen.getByRole("link", { name: "Administration" }),
    ).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });

  it("opens the mega menu, closes it with Escape, and opens search", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <ClientHeader
        user={null}
        categories={[
          {
            id: "11111111-1111-4111-8111-111111111111",
            name: "Gọng kính",
            slug: "gong-kinh",
            parent_id: null,
            path: "/1/",
            depth: 1,
            image_url: null,
            meta_title: null,
            meta_description: null,
            status: "ACTIVE",
            product_count: 5,
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
            children: [
              {
                id: "22222222-2222-4222-8222-222222222222",
                name: "Gọng kính tròn",
                slug: "gong-kinh-tron",
                parent_id: "11111111-1111-4111-8111-111111111111",
                path: "/1/2/",
                depth: 2,
                image_url: null,
                meta_title: null,
                meta_description: null,
                status: "ACTIVE",
                product_count: 3,
                created_at: "2026-12-01T00:00:00Z",
                updated_at: "2026-12-01T00:00:00Z",
                children: [],
              },
            ],
          },
        ]}
      />,
    );

    const gongKinhLink = screen.getByTestId("sf-nav-gong-kinh");
    await user.hover(gongKinhLink);
    expect(gongKinhLink).toHaveAttribute("aria-expanded", "true");
    const megaMenu = screen.getByTestId("sf-mega-menu");
    expect(megaMenu).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Gọng kính tròn" }),
    ).toHaveAttribute("href", "/categories/gong-kinh-tron");

    await user.keyboard("{Escape}");
    expect(gongKinhLink).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tìm kiếm" }));
    expect(
      screen.getByRole("dialog", { name: "Tìm kiếm sản phẩm" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Tìm kiếm bộ sưu tập" }),
    ).toHaveFocus();
  });

  it("renders the dedicated admin header and footer", () => {
    renderWithRouter(
      <MainLayout
        variant="admin"
        header={<AdminHeader theme="light" onThemeToggle={() => undefined} />}
        footer={<AdminFooter />}
      >
        <h1>Bảng điều khiển</h1>
      </MainLayout>,
    );

    expect(screen.getByRole("banner")).toHaveClass("admin-header");
    expect(
      screen.getByRole("navigation", { name: "Điều hướng quản trị" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem cửa hàng" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("button", { name: "Chuyển sang giao diện tối" }),
    ).toHaveTextContent("Giao diện sáng");
    expect(screen.getByRole("contentinfo")).toHaveClass("admin-footer");
  });
});
