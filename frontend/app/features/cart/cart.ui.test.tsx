import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import { Toaster } from "~/components/store/Toaster";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { PRODUCT_FIXTURES } from "~/features/product/api/product.fixture";
import ProductDetailRoute from "~/routes/products.$slug";
import { useNotificationStore } from "~/stores/notification.store";
import {
  cartSummaryFromDetail,
  EMPTY_CART_DETAIL,
  type CartDetail,
  type CartItem,
  type SavedItem,
} from "./api/cart.types";
import { CartPage } from "./components/CartPage";
import { MiniCartDrawer } from "./components/MiniCartDrawer";
import {
  CartProvider,
  CHECKOUT_COMING_SOON_MESSAGE,
} from "./context/CartProvider";

const ITEM_ONE: CartItem = {
  item_id: "item-1",
  product_id: "prod-1",
  product_slug: "gong-kinh-tron-acetate-titanium",
  product_name: "Gọng kính tròn Acetate Titanium",
  brand_name: "ProjectSale Studio",
  thumbnail_url: "/landing/panel-shell-800.webp",
  variant_id: "var-1",
  sku: "PS-AT-BLK-4820",
  color: "Đen bóng",
  size: "48□20",
  material: "Acetate",
  lens_option: "Tròng lọc ánh sáng xanh",
  variant_label: "Đen bóng / 48□20 / Tròng lọc ánh sáng xanh",
  quantity: 2,
  unit_price: 1290000,
  line_total: 2580000,
  available_stock: 5,
  issue: null,
  issue_message: null,
};

const ITEM_TWO_EXCEEDS: CartItem = {
  item_id: "item-2",
  product_id: "prod-2",
  product_slug: "kinh-ram-titanium-aviator",
  product_name: "Kính râm Titanium Aviator",
  brand_name: "ProjectSale Studio",
  thumbnail_url: "/landing/hero-800.webp",
  variant_id: "var-2",
  sku: "PS-AV-GLD-5218",
  color: "Vàng nhám",
  size: "52–18",
  material: "Titanium",
  lens_option: "Polarized",
  variant_label: "Vàng nhám / 52–18 / Polarized",
  quantity: 4,
  unit_price: 1650000,
  line_total: 6600000,
  available_stock: 2,
  issue: "EXCEEDS_STOCK",
  issue_message: "Chỉ còn 2 sản phẩm trong kho.",
};

const SAMPLE_CART: CartDetail = {
  id: "cart-1",
  cart_token: null,
  currency: "VND",
  items: [ITEM_ONE],
  item_count: 1,
  total_quantity: 2,
  subtotal: 2580000,
  discount_amount: 0,
  estimated_total: 2580000,
  applied_promotion: null,
  promotion_notice: null,
  has_issues: false,
  can_checkout: true,
  updated_at: "2026-12-01T10:35:00Z",
};

const CART_WITH_ISSUE: CartDetail = {
  ...SAMPLE_CART,
  items: [ITEM_ONE, ITEM_TWO_EXCEEDS],
  item_count: 2,
  total_quantity: 6,
  subtotal: 9180000,
  estimated_total: 9180000,
  has_issues: true,
  can_checkout: false,
};

const SAVED_ITEM: SavedItem = {
  id: "saved-1",
  product_id: "prod-3",
  product_slug: "gong-kinh-vuong-acetate-havana",
  product_name: "Gọng kính vuông Acetate Havana",
  brand_name: "ProjectSale Studio",
  thumbnail_url: "/landing/panel-shell-800.webp",
  variant_id: "var-3",
  sku: "PS-VH-HAV-5020",
  color: "Đồi mồi",
  size: "50–20",
  lens_option: "Tròng tiêu chuẩn",
  variant_label: "Đồi mồi / 50–20 / Tròng tiêu chuẩn",
  unit_price: 1490000,
  in_stock: true,
  available_stock: 8,
  status: "AVAILABLE",
  saved_at: "2026-12-01T10:40:00Z",
};

const RECOMMENDED_PRODUCT: ProductListItem = {
  id: "rec-1",
  slug: "gong-kinh-oval-titanium",
  name: "Gọng kính Oval Titanium",
  thumbnail_url: "/landing/panel-shell-800.webp",
  min_price: 1590000,
  gender: "UNISEX",
  has_lens: false,
  warranty_months: 12,
  rating_avg: 4.8,
  review_count: 14,
  in_stock: true,
  variant_count: 3,
  status: "ACTIVE",
  brand: { id: "b-1", name: "Atelier", slug: "atelier" },
  category: { id: "c-1", name: "Gọng kính", slug: "gong-kinh" },
  created_at: null,
  updated_at: null,
};

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  useNotificationStore.getState().clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Header badge CART (n), PDP BuyBox qty + Toast & Mini-Cart Drawer", () => {
  it("renders SSR CART (n) on Header, opens Mini-Cart Drawer on click, and closes on Escape", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      mockJsonResponse({
        ok: true,
        cart: SAMPLE_CART,
        summary: cartSummaryFromDetail(SAMPLE_CART),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/products"]}>
        <CartProvider
          initialSummary={cartSummaryFromDetail(SAMPLE_CART)}
          initialDetail={SAMPLE_CART}
        >
          <StorefrontHeader user={null} />
          <MiniCartDrawer />
        </CartProvider>
      </MemoryRouter>,
    );

    const cartTrigger = screen.getByRole("link", {
      name: "Giỏ hàng, 2 sản phẩm",
    });
    expect(cartTrigger).toHaveAttribute("href", "/cart");
    expect(cartTrigger).toHaveTextContent("CART (2)");

    fireEvent.click(cartTrigger);

    const dialog = await screen.findByRole("dialog", { name: "Giỏ hàng (2)" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Xem giỏ hàng" })).toHaveAttribute(
      "href",
      "/cart",
    );
    expect(
      within(dialog).getByRole("button", { name: "Tiến hành thanh toán" }),
    ).toBeEnabled();
    expect(dialog.textContent).not.toContain("\u25a1");
    expect(within(dialog).getByText("Đen bóng / 48–20 / Tròng lọc ánh sáng xanh")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("adds selected quantity on PDP without leaving page, updates CART (n), and shows actionable Toast", async () => {
    const updatedCart: CartDetail = {
      ...SAMPLE_CART,
      total_quantity: 3,
      items: [{ ...ITEM_ONE, quantity: 3, line_total: 3870000 }],
      subtotal: 3870000,
      estimated_total: 3870000,
    };
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        mockJsonResponse({
          ok: true,
          cart: updatedCart,
          summary: cartSummaryFromDetail(updatedCart),
        }),
      );

    const product = PRODUCT_FIXTURES[0]!;
    const routeProps = {
      loaderData: {
        product,
        reviews: {
          content: [],
          page: 0,
          size: 5,
          totalElements: 0,
          totalPages: 0,
        },
        origin: "http://localhost:3000",
      },
    } as unknown as ComponentProps<typeof ProductDetailRoute>;

    render(
      <MemoryRouter initialEntries={[`/products/${product.slug}`]}>
        <CartProvider>
          <StorefrontHeader user={null} />
          <ProductDetailRoute {...routeProps} />
          <MiniCartDrawer />
          <Toaster />
        </CartProvider>
      </MemoryRouter>,
    );

    const stepper = screen.getByRole("group", { name: "Số lượng" });
    const incBtn = within(stepper).getByRole("button", { name: "Tăng số lượng" });
    fireEvent.click(incBtn);
    fireEvent.click(incBtn);
    expect(within(stepper).getByText("3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Thêm vào giỏ" }));

    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: "Giỏ hàng, 3 sản phẩm" }),
      ).toHaveTextContent("CART (3)");
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const toast = await screen.findByRole("status");
    expect(toast).toHaveTextContent("Đã thêm vào giỏ");
    const viewCartBtn = within(toast).getByRole("button", { name: "Xem giỏ" });
    fireEvent.click(viewCartBtn);

    expect(
      await screen.findByRole("dialog", { name: "Giỏ hàng (3)" }),
    ).toBeInTheDocument();
  });

  it("coalesces rapid stepper clicks with 300ms debounce and rolls back on 409 INSUFFICIENT_STOCK", async () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      mockJsonResponse(
        {
          ok: false,
          status: 409,
          error: "Số lượng vượt quá tồn kho hiện có",
          detailMessage: "available_stock=3",
        },
        409,
      ),
    );

    render(
      <MemoryRouter initialEntries={["/cart"]}>
        <CartProvider
          initialSummary={cartSummaryFromDetail(SAMPLE_CART)}
          initialDetail={SAMPLE_CART}
          debounceMs={300}
        >
          <CartPage
            initialCart={SAMPLE_CART}
            initialSavedItems={[]}
            recommendedProducts={[]}
            isAuthenticated
            loadError={null}
          />
          <Toaster />
        </CartProvider>
      </MemoryRouter>,
    );

    const stepper = screen.getByRole("group", {
      name: "Số lượng Gọng kính tròn Acetate Titanium",
    });
    const inc = within(stepper).getByRole("button", { name: "Tăng số lượng" });

    fireEvent.click(inc);
    fireEvent.click(inc);
    fireEvent.click(inc);

    expect(within(stepper).getByText("5")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(within(stepper).getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Chỉ còn 3 sản phẩm trong kho.",
    );
  });
});

describe("/cart page Prototype v1.4 layout, stock warnings, promotion, clear dialog & saved items", () => {
  it("enforces Prototype v1.4 item layout: no variant-change button, heart top-right, price next to stepper, trash right-aligned, size dash without U+25A1", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/cart"]}>
        <CartProvider
          initialSummary={cartSummaryFromDetail(CART_WITH_ISSUE)}
          initialDetail={CART_WITH_ISSUE}
        >
          <CartPage
            initialCart={CART_WITH_ISSUE}
            initialSavedItems={[SAVED_ITEM]}
            recommendedProducts={[]}
            isAuthenticated
            loadError={null}
          />
          <Toaster />
        </CartProvider>
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.textContent).not.toContain("\u25a1");
    expect(screen.queryByText(/Đổi biến thể/i)).not.toBeInTheDocument();

    const firstRow = container.querySelector('[data-item-id="item-1"]')!;
    const topRow = firstRow.querySelector(".sf-cart-item__top")!;
    expect(
      within(topRow as HTMLElement).getByRole("button", {
        name: "Lưu lại sau",
      }),
    ).toBeInTheDocument();

    const controlsRow = firstRow.querySelector(".sf-cart-item__controls")!;
    expect(
      within(controlsRow as HTMLElement).getByText("2.580.000 ₫"),
    ).toBeInTheDocument();
    expect(
      within(controlsRow as HTMLElement).getByText("1.290.000 ₫ / chiếc"),
    ).toBeInTheDocument();
    const trashBtn = within(controlsRow as HTMLElement).getByRole("button", {
      name: "Xóa Gọng kính tròn Acetate Titanium khỏi giỏ",
    });
    expect(trashBtn).toHaveClass("sf-cart-icon-btn--remove");

    expect(
      screen.getByRole("button", { name: "Cập nhật về 2" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tiến hành thanh toán" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "THANH TOÁN (6)" }),
    ).toBeDisabled();
  });

  it("applies and removes promotion code, displays auto-removed notice, and confirms clear all dialog", async () => {
    const promoCart: CartDetail = {
      ...SAMPLE_CART,
      discount_amount: 258000,
      estimated_total: 2322000,
      applied_promotion: {
        code: "SALE10",
        name: "Giảm 10%",
        type: "PERCENT",
        value: 10,
        min_value: 1000000,
        discount_amount: 258000,
      },
      promotion_notice: null,
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          ok: true,
          cart: promoCart,
          summary: cartSummaryFromDetail(promoCart),
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          ok: true,
          cart: EMPTY_CART_DETAIL,
          summary: cartSummaryFromDetail(EMPTY_CART_DETAIL),
        }),
      );

    render(
      <MemoryRouter initialEntries={["/cart"]}>
        <CartProvider
          initialSummary={cartSummaryFromDetail(SAMPLE_CART)}
          initialDetail={SAMPLE_CART}
        >
          <CartPage
            initialCart={SAMPLE_CART}
            initialSavedItems={[]}
            recommendedProducts={[RECOMMENDED_PRODUCT]}
            isAuthenticated
            loadError={null}
          />
          <Toaster />
        </CartProvider>
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Tiến hành thanh toán" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      CHECKOUT_COMING_SOON_MESSAGE,
    );

    const promoInput = screen.getByLabelText("Mã giảm giá");
    fireEvent.change(promoInput, { target: { value: "sale10" } });
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));

    expect(await screen.findByText("SALE10")).toBeInTheDocument();
    expect(screen.getByText("−258.000 ₫")).toBeInTheDocument();
    expect(screen.getAllByText("2.322.000 ₫").length).toBeGreaterThan(0);

    fireEvent.click(
      screen.getByRole("button", { name: "Xóa toàn bộ giỏ hàng" }),
    );
    const alertDialog = await screen.findByRole("alertdialog", {
      name: "Xóa toàn bộ giỏ hàng?",
    });
    fireEvent.click(
      within(alertDialog).getByRole("button", { name: "Xóa tất cả" }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Giỏ hàng của bạn đang trống",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Gọng kính Oval Titanium",
      }),
    ).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("redirects guest clicking heart save-for-later to /login?redirectTo=%2Fcart", async () => {
    const router = createMemoryRouter(
      [
        {
          path: "/cart",
          element: (
            <CartProvider
              initialSummary={cartSummaryFromDetail(SAMPLE_CART)}
              initialDetail={SAMPLE_CART}
              isAuthenticated={false}
            >
              <CartPage
                initialCart={SAMPLE_CART}
                initialSavedItems={[]}
                recommendedProducts={[]}
                isAuthenticated={false}
                loadError={null}
              />
            </CartProvider>
          ),
        },
        {
          path: "/login",
          element: <div>Login Route</div>,
        },
      ],
      { initialEntries: ["/cart"] },
    );

    render(<RouterProvider router={router} />);

    fireEvent.click(screen.getByRole("button", { name: "Lưu lại sau" }));

    expect(await screen.findByText("Login Route")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.search).toBe("?redirectTo=%2Fcart");
  });

  it("enforces Frameless Soft-Surface v1.4 CSS tokens, zero Google Fonts, and mobile header badge", () => {
    const cartCss = readFileSync(
      resolve(__dirname, "components/cart.css"),
      "utf8",
    );
    const storefrontCss = readFileSync(
      resolve(__dirname, "../../components/storefront/storefront.css"),
      "utf8",
    );

    expect(cartCss).toContain("--cart-canvas: #faf9f6;");
    expect(cartCss).toContain("--cart-surface-soft: #f1efe9;");
    expect(cartCss).toContain("--cart-surface-elevated: #ffffff;");
    expect(cartCss).toContain("--cart-hairline: rgba(20, 20, 19, 0.06);");
    expect(cartCss).toContain(
      'Arial, "Helvetica Neue", "Noto Sans", Helvetica, sans-serif',
    );
    expect(cartCss).not.toContain("fonts.googleapis.com");
    expect(cartCss).toContain(
      "repeat(auto-fill, minmax(min(300px, 100%), 1fr))",
    );
    expect(cartCss).toMatch(/\.sf-cart-icon-btn--remove\s*\{[^}]*margin-left:\s*auto/s);
    expect(cartCss).toContain("white-space: nowrap");
    expect(cartCss).toContain("prefers-reduced-motion: reduce");

    expect(storefrontCss).toContain(".sf-header__cart-mobile-count");
    expect(storefrontCss).toContain(
      'Arial, "Helvetica Neue", "Noto Sans", Helvetica, sans-serif',
    );
  });
});
