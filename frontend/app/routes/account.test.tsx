import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import AccountRoute, { meta as accountMeta } from "./account";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { AuthUser } from "~/features/auth/api/auth.types";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { CartProvider } from "~/features/cart/context/CartProvider";

type AccountProps = ComponentProps<typeof AccountRoute>;
type AccountLoaderData = AccountProps["loaderData"];

const SAMPLE_USER: AuthUser = {
  id: "u-1",
  email: "khach@example.com",
  full_name: "Nguyễn Minh Anh",
  phone: "0901234567",
  role: "USER",
};

const SAMPLE_SAVED_ITEM: SavedItem = {
  id: "saved-1",
  product_id: "prod-1",
  product_slug: "gong-kinh-tron-acetate-titanium",
  product_name: "Gọng kính tròn Acetate Titanium",
  brand_name: "ProjectSale Studio",
  thumbnail_url: "/landing/panel-shell-800.webp",
  variant_id: "var-1",
  sku: "PS-AT-BLK-4820",
  color: "Đen bóng",
  size: "48–20",
  lens_option: "Tròng lọc ánh sáng xanh",
  variant_label: "Đen bóng / 48–20 / Tròng lọc ánh sáng xanh",
  unit_price: 1290000,
  in_stock: true,
  available_stock: 10,
  status: "AVAILABLE",
  saved_at: "2026-12-01T10:36:00Z",
};

const SAMPLE_LOADER_DATA: AccountLoaderData = {
  me: SAMPLE_USER,
  defaultAddress: null,
  addressCount: 2,
  savedItems: [],
  wallet: [],
  publicVouchers: [],
  vouchersError: null,
};

function renderAccount(
  initialEntry = "/account",
  loaderData: AccountLoaderData = SAMPLE_LOADER_DATA,
) {
  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/",
        loader: () => ({ user: SAMPLE_USER, navCategories: [] }),
        HydrateFallback: () => null,
        children: [
          {
            path: "account",
            element: (
              <CartProvider isAuthenticated initialSavedItems={loaderData.savedItems}>
                <AccountRoute
                  {...({ loaderData } as unknown as AccountProps)}
                />
              </CartProvider>
            ),
          },
          {
            path: "account/addresses",
            element: <div>Addresses Page</div>,
          },
          {
            path: "account/profile",
            element: <div>Profile Page</div>,
          },
          {
            path: "products",
            element: <div>Products Page</div>,
          },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  const view = render(<RouterProvider router={router} />);
  return { ...view, router };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Account route navigation and saved tab behavior", () => {
  it("highlights Saved tab without hash jump or auto-scroll when clicking Đã lưu", async () => {
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    const { router } = renderAccount("/account");

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    const overviewLink = within(nav).getByRole("link", { name: "Tổng quan" });
    const ordersLink = within(nav).getByRole("link", { name: "Đơn hàng" });
    const savedLink = within(nav).getByRole("link", { name: "Đã lưu" });

    expect(overviewLink).toHaveAttribute("aria-current", "page");
    expect(ordersLink).not.toHaveAttribute("aria-current");
    expect(savedLink).not.toHaveAttribute("aria-current");
    expect(savedLink).toHaveAttribute("href", "/account?tab=saved");
    expect(ordersLink).toHaveAttribute("href", "/account?tab=orders");
    expect(document.getElementById("saved")).toBeNull();
    expect(document.getElementById("orders")).toBeNull();

    fireEvent.click(savedLink);

    await waitFor(() => {
      expect(savedLink).toHaveAttribute("aria-current", "page");
    });

    expect(overviewLink).not.toHaveAttribute("aria-current");
    expect(ordersLink).not.toHaveAttribute("aria-current");
    expect(router.state.location.pathname).toBe("/account");
    expect(router.state.location.search).toBe("?tab=saved");
    expect(router.state.location.hash).toBe("");
    expect(screen.getByRole("heading", { level: 1, name: "Đã lưu" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Sản phẩm đã lưu" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Khám phá sản phẩm" })).toHaveAttribute(
      "href",
      "/products",
    );
    expect(scrollToSpy).not.toHaveBeenCalled();
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
  });

  it("switches active highlight cleanly between Đơn hàng and Tổng quan", async () => {
    const { router } = renderAccount("/account");

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    const overviewLink = within(nav).getByRole("link", { name: "Tổng quan" });
    const ordersLink = within(nav).getByRole("link", { name: "Đơn hàng" });
    const savedLink = within(nav).getByRole("link", { name: "Đã lưu" });

    fireEvent.click(ordersLink);

    await waitFor(() => {
      expect(ordersLink).toHaveAttribute("aria-current", "page");
    });
    expect(overviewLink).not.toHaveAttribute("aria-current");
    expect(savedLink).not.toHaveAttribute("aria-current");
    expect(router.state.location.search).toBe("?tab=orders");
    expect(screen.getByRole("heading", { level: 2, name: "Đơn hàng của bạn" })).toBeInTheDocument();

    fireEvent.click(overviewLink);

    await waitFor(() => {
      expect(overviewLink).toHaveAttribute("aria-current", "page");
    });
    expect(ordersLink).not.toHaveAttribute("aria-current");
    expect(router.state.location.search).toBe("");
  });

  it("activates Saved immediately on direct SSR-compatible /account?tab=saved load", async () => {
    renderAccount("/account?tab=saved");

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    expect(within(nav).getByRole("link", { name: "Đã lưu" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Tổng quan" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("heading", { level: 2, name: "Sản phẩm đã lưu" })).toBeInTheDocument();
  });

  it("derives the Saved tab from legacy /account#saved links without rewriting the URL or scrolling", async () => {
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const { router } = renderAccount("/account#saved");

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });

    await waitFor(() => {
      expect(within(nav).getByRole("link", { name: "Đã lưu" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
    expect(screen.getByRole("heading", { level: 2, name: "Sản phẩm đã lưu" })).toBeInTheDocument();
    expect(router.state.location.search).toBe("");
    expect(router.state.location.hash).toBe("#saved");
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it("lets ?tab= win over a conflicting legacy hash", async () => {
    renderAccount("/account?tab=orders#saved");

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    expect(within(nav).getByRole("link", { name: "Đơn hàng" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("does not call useEffect in the account routes (ratchet)", () => {
    for (const file of ["./account.tsx", "./account.profile.tsx", "./account.addresses.tsx"]) {
      const source = readFileSync(resolve(__dirname, file), "utf8");
      expect(source).not.toMatch(/\buseEffect\b/);
    }
  });

  it("activates Saved tab when clicking the overview Saved stat card", async () => {
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const { router } = renderAccount("/account");

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    fireEvent.click(screen.getByRole("link", { name: /Đã lưu\s*Xem đã lưu/i }));

    await waitFor(() => {
      expect(within(nav).getByRole("link", { name: "Đã lưu" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
    expect(router.state.location.search).toBe("?tab=saved");
    expect(router.state.location.hash).toBe("");
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it("uses query-param account links in StorefrontHeader dropdown", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <StorefrontHeader user={SAMPLE_USER} />,
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={router} />);

    fireEvent.click(screen.getByRole("button", { name: /ACCOUNT/i }));

    expect(screen.getByRole("link", { name: "My orders" })).toHaveAttribute(
      "href",
      "/account?tab=orders",
    );
    expect(screen.getByRole("link", { name: "Saved items" })).toHaveAttribute(
      "href",
      "/account?tab=saved",
    );
  });

  it("configures preventScrollReset on same-route account tab links", () => {
    const shellSource = readFileSync(
      resolve(__dirname, "../components/store/AccountShell.tsx"),
      "utf8",
    );
    expect(shellSource).toContain("preventScrollReset");
    expect(shellSource).not.toContain("/account#saved");
    expect(shellSource).not.toContain("/account#orders");
  });

  it("displays live saved items count on Overview and renders saved cards on /account?tab=saved", async () => {
    renderAccount("/account", {
      ...SAMPLE_LOADER_DATA,
      savedItems: [SAMPLE_SAVED_ITEM],
    });

    const savedStatLink = await screen.findByRole("link", {
      name: /1\s*Đã lưu/i,
    });
    expect(savedStatLink).toBeInTheDocument();
    const preview = screen.getByTestId("account-saved-preview");
    expect(
      within(preview).getByRole("link", { name: "Gọng kính tròn Acetate Titanium" }),
    ).toHaveAttribute("href", "/products/gong-kinh-tron-acetate-titanium");

    fireEvent.click(savedStatLink);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Sản phẩm đã lưu" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Gọng kính tròn Acetate Titanium",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Chuyển vào giỏ" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", {
        name: "Xóa Gọng kính tròn Acetate Titanium khỏi danh sách đã lưu",
      }),
    ).toBeInTheDocument();
  });

  it("removes a saved item on /account?tab=saved without reverting and updates overview count to 0", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderAccount("/account?tab=saved", {
      ...SAMPLE_LOADER_DATA,
      savedItems: [SAMPLE_SAVED_ITEM],
    });

    const removeBtn = await screen.findByRole("button", {
      name: "Xóa Gọng kính tròn Acetate Titanium khỏi danh sách đã lưu",
    });
    fireEvent.click(removeBtn);

    expect(
      await screen.findByText("Chưa có sản phẩm đã lưu"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 3,
        name: "Gọng kính tròn Acetate Titanium",
      }),
    ).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const nav = screen.getByRole("navigation", { name: "Điều hướng tài khoản" });
    fireEvent.click(within(nav).getByRole("link", { name: "Tổng quan" }));

    expect(
      await screen.findByRole("link", { name: /0\s*Đã lưu/i }),
    ).toBeInTheDocument();
  });

  it("moves a saved item to cart on /account?tab=saved without reverting and updates overview count to 0", async () => {
    const movedCart = {
      id: "cart-1",
      cart_token: null,
      currency: "VND",
      items: [],
      item_count: 1,
      total_quantity: 1,
      subtotal: 1290000,
      discount_amount: 0,
      estimated_total: 1290000,
      applied_promotion: null,
      promotion_notice: null,
      has_issues: false,
      can_checkout: true,
      updated_at: "2026-12-01T10:40:00Z",
    };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          cart: movedCart,
          savedItems: [],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    renderAccount("/account?tab=saved", {
      ...SAMPLE_LOADER_DATA,
      savedItems: [SAMPLE_SAVED_ITEM],
    });

    fireEvent.click(
      await screen.findByRole("button", { name: "Chuyển vào giỏ" }),
    );

    expect(
      await screen.findByText("Chưa có sản phẩm đã lưu"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 3,
        name: "Gọng kính tròn Acetate Titanium",
      }),
    ).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const nav = screen.getByRole("navigation", { name: "Điều hướng tài khoản" });
    fireEvent.click(within(nav).getByRole("link", { name: "Tổng quan" }));

    expect(
      await screen.findByRole("link", { name: /0\s*Đã lưu/i }),
    ).toBeInTheDocument();
  });

  it("renders Ví voucher nav link between Đã lưu and Địa chỉ giao hàng, switches to vouchers panel, and sets noindex meta", async () => {
    expect(accountMeta({} as never)).toEqual(
      expect.arrayContaining([{ name: "robots", content: "noindex, nofollow" }]),
    );

    const { router } = renderAccount("/account");
    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    const links = within(nav).getAllByRole("link");
    const labels = links.map((link) => link.textContent?.trim());
    expect(labels.indexOf("Ví voucher")).toBeGreaterThan(labels.indexOf("Đã lưu"));
    expect(labels.indexOf("Địa chỉ giao hàng")).toBeGreaterThan(labels.indexOf("Ví voucher"));

    const vouchersLink = within(nav).getByRole("link", { name: "Ví voucher" });
    expect(vouchersLink).toHaveAttribute("href", "/account?tab=vouchers");

    fireEvent.click(vouchersLink);

    await waitFor(() => {
      expect(vouchersLink).toHaveAttribute("aria-current", "page");
    });
    expect(router.state.location.search).toBe("?tab=vouchers");
    expect(screen.getByTestId("account-vouchers-panel")).toBeInTheDocument();
  });
});
