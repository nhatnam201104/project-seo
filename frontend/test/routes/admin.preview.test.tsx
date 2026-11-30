import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const requireAdminMock = vi.hoisted(() => vi.fn());

vi.mock("~/lib/auth.server", () => ({
  requireAdmin: requireAdminMock,
}));

vi.mock("~/features/admin-dashboard/components/AdminDashboard", () => ({
  AdminDashboard: () => (
    <section>
      <h1>Tổng quan kinh doanh</h1>
      <span>Dữ liệu minh họa</span>
    </section>
  ),
}));

import AdminLayout, * as adminLayoutModule from "~/layouts/admin-layout";
import AdminRoute, * as adminRouteModule from "~/routes/admin";

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("admin layout and dashboard route", () => {
  it("protects admin layout via requireAdmin loader and commits refreshed session cookie", async () => {
    requireAdminMock.mockResolvedValue({
      user: { id: "admin-1", email: "admin@test.local", role: "ADMIN" },
      commit: async () => "ps_session=rotated; HttpOnly",
    });

    expect(typeof adminLayoutModule.loader).toBe("function");
    expect("loader" in adminRouteModule).toBe(false);

    const result = (await adminLayoutModule.loader({
      request: new Request("http://localhost/admin"),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin"),
      pattern: "/admin",
    })) as unknown as {
      data: { user: { id: string; role: string } };
      init?: { headers?: Record<string, string> };
    };

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(result.data.user).toMatchObject({ id: "admin-1", role: "ADMIN" });
    expect(result.init?.headers?.["Set-Cookie"]).toBe("ps_session=rotated; HttpOnly");
  });

  it("renders the dashboard inside the admin shell", async () => {
    const router = createMemoryRouter(
      [
        {
          path: "/admin",
          element: <AdminLayout />,
          children: [{ index: true, element: <AdminRoute /> }],
        },
      ],
      { initialEntries: ["/admin"] },
    );

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("heading", { name: "Tổng quan kinh doanh" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dữ liệu minh họa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Chuyển sang giao diện tối/i })).toBeInTheDocument();
  });
});
