import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { HomeCuratedShowcase } from "~/features/storefront-home/components/HomeCuratedShowcase";
import { HomeFeaturedSection } from "~/features/storefront-home/components/HomeFeaturedSection";
import { buildCuratedGroups } from "~/features/storefront-home/lib/curated-groups";

const MULTI_VARIANT_FRAME: ProductListItem = {
  id: "p-multi-1",
  slug: "gong-titanium-nhieu-size",
  name: "Gọng Titanium nhiều kích cỡ",
  thumbnail_url: "/landing/panel-shell-800.webp",
  secondary_image_url: null,
  color_swatches: [
    {
      color: "Bạc",
      image_url: "/landing/panel-shell-800.webp",
      in_stock: true,
    },
  ],
  quick_variants: [
    {
      id: "v-48",
      sku: "TI-48",
      color: "Bạc",
      size: "48□20",
      material: "Beta-Titanium",
      lens_option: "Chỉ gọng",
      price: 1_890_000,
      in_stock: true,
    },
    {
      id: "v-50",
      sku: "TI-50",
      color: "Bạc",
      size: "50□20",
      material: "Beta-Titanium",
      lens_option: "Chỉ gọng",
      price: 1_890_000,
      in_stock: true,
    },
  ],
  min_price: 1_890_000,
  gender: "UNISEX",
  has_lens: false,
  warranty_months: 12,
  rating_avg: 0,
  review_count: 0,
  in_stock: true,
  variant_count: 2,
  status: "ACTIVE",
  brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
  category: { id: "c-1", name: "Gọng kính", slug: "gong-kinh" },
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

class PointerEventPolyfill extends MouseEvent {
  pointerId: number;
  pointerType: string;
  constructor(type: string, params: PointerEventInit = {}) {
    super(type, params);
    this.pointerId = params.pointerId ?? 1;
    this.pointerType = params.pointerType ?? "mouse";
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("HomeCuratedShowcase drag-to-scroll & HomeFeaturedSection quick-add", () => {
  it("scrolls carousel on pointer drag, blocks accidental click, and allows normal click without drag", () => {
    vi.stubGlobal("PointerEvent", PointerEventPolyfill);

    const groups = buildCuratedGroups([MULTI_VARIANT_FRAME]);
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomeCuratedShowcase groups={groups} />
            </CartProvider>
          ),
        },
        {
          path: "/products/:slug",
          element: <div>Product Detail Route</div>,
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    const carousel = screen.getByTestId("curated-carousel");
    Object.defineProperty(carousel, "scrollWidth", {
      value: 1200,
      configurable: true,
    });
    Object.defineProperty(carousel, "clientWidth", {
      value: 400,
      configurable: true,
    });
    Object.defineProperty(carousel, "scrollLeft", {
      value: 0,
      writable: true,
      configurable: true,
    });

    const firstLink = carousel.querySelector("a");
    expect(firstLink).not.toBeNull();

    fireEvent.pointerDown(carousel, {
      clientX: 200,
      pointerId: 1,
      button: 0,
      pointerType: "mouse",
    });
    fireEvent.pointerMove(carousel, {
      clientX: 120,
      pointerId: 1,
      pointerType: "mouse",
    });
    fireEvent.pointerUp(carousel, {
      clientX: 120,
      pointerId: 1,
      pointerType: "mouse",
    });
    expect(carousel.scrollLeft).toBeGreaterThan(0);

    fireEvent.click(firstLink!);
    expect(router.state.location.pathname).toBe("/");

    fireEvent.click(firstLink!);
    expect(router.state.location.pathname).toBe("/products/gong-titanium-nhieu-size");
  });

  it("opens size popover for multi-variant frame and submits selected variant to /api/cart", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        summary: {
          cart_token: "guest-tok",
          item_count: 1,
          total_quantity: 1,
          estimated_total: 1_890_000,
          has_issues: false,
          can_checkout: true,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomeFeaturedSection
                featuredByTab={{
                  all: [MULTI_VARIANT_FRAME],
                  "gong-kinh": [MULTI_VARIANT_FRAME],
                  "trong-kinh": [],
                  "kinh-mat": [],
                  "phu-kien-mat-kinh": [],
                }}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    fireEvent.click(screen.getByTestId("home-featured-tab-gong-kinh"));
    const grid = screen.getByTestId("home-featured-grid");
    fireEvent.click(within(grid).getByRole("button", { name: "+ Thêm nhanh" }));
    fireEvent.click(within(grid).getByRole("button", { name: "50–20" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });
});
