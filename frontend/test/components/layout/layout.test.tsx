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
  it("renders the client shell with guest navigation", () => {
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
    expect(screen.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Giỏ hàng, 0 sản phẩm" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Danh sách sản phẩm");
    expect(screen.getByRole("contentinfo")).toHaveClass("sf-footer");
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

    await user.click(screen.getByTestId("sf-account-trigger"));
    const menu = document.getElementById("account-menu");
    expect(menu).not.toBeNull();
    const menuLinks = Array.from(menu!.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(menuLinks).toContain("/account");
    expect(menuLinks).toContain("/admin");
    expect(screen.getByRole("button", { name: /Đăng xuất|Log out/i })).toBeInTheDocument();
  });

  it("opens the mega menu, closes it with Escape, and focuses search", async () => {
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
            depth: 0,
            image_url: null,
            meta_title: null,
            meta_description: null,
            status: "ACTIVE",
            product_count: 10,
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
            children: [
              {
                id: "22222222-2222-4222-8222-222222222222",
                name: "Gọng kính tròn",
                slug: "gong-kinh-tron",
                parent_id: "11111111-1111-4111-8111-111111111111",
                path: "/1/2/",
                depth: 1,
                image_url: null,
                meta_title: null,
                meta_description: null,
                status: "ACTIVE",
                product_count: 5,
                created_at: "2026-12-01T00:00:00Z",
                updated_at: "2026-12-01T00:00:00Z",
                children: [],
              },
            ],
          },
        ]}
      />,
    );

    const gongKinhNav = screen.getByTestId("sf-nav-gong-kinh");
    await user.hover(gongKinhNav);
    const megaMenu = await screen.findByTestId("sf-mega-menu");
    expect(megaMenu).toHaveTextContent("Gọng kính tròn");
    expect(
      screen.getByRole("link", { name: "Gọng kính tròn" }),
    ).toHaveAttribute("href", "/categories/gong-kinh-tron");

    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tìm kiếm" }));
    expect(screen.getByRole("dialog", { name: "Tìm kiếm sản phẩm" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveFocus();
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
    expect(screen.getByRole("navigation", { name: "Điều hướng quản trị" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem cửa hàng" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "Chuyển sang giao diện tối" })).toHaveTextContent(
      "Giao diện sáng",
    );
    expect(screen.getByRole("contentinfo")).toHaveClass("admin-footer");
  });
});
