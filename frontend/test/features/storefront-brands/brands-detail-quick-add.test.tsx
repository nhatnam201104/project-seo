import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import {
  deriveBrandCategoryLines,
  deriveBrandMinPrice,
} from "~/features/storefront-brands/lib/storefront-brand-query";

const SAMPLE_BRAND: BrandItem = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  name: "Atelier Mira",
  slug: "atelier-mira",
  logo_url: "/landing/panel-shell-800.webp",
  info: "Thương hiệu gọng kính thủ công.",
  meta_title: null,
  meta_description: null,
  status: "ACTIVE",
  product_count: 2,
  created_at: "2026-11-01T08:00:00Z",
  updated_at: "2026-11-01T08:00:00Z",
};

function makeMultiSizeProduct(): ProductListItem {
  return {
    id: "prod-multi",
    slug: "gong-kinh-multi-size",
    name: "Gọng kính Multi Size",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [
      {
        color: "Đen hổ phách",
        image_url: "/landing/panel-shell-800.webp",
        in_stock: true,
      },
      {
        color: "Nâu trà",
        image_url: "/landing/hero-800.webp",
        in_stock: true,
      },
    ],
    quick_variants: [
      {
        id: "var-48",
        sku: "SKU-48",
        color: "Đen hổ phách",
        size: "48-20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        price: 1_650_000,
        in_stock: true,
      },
      {
        id: "var-50",
        sku: "SKU-50",
        color: "Đen hổ phách",
        size: "50-20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        price: 1_750_000,
        in_stock: true,
      },
    ],
    min_price: 1_650_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 0,
    review_count: 0,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: {
      id: SAMPLE_BRAND.id,
      name: SAMPLE_BRAND.name,
      slug: SAMPLE_BRAND.slug,
    },
    category: {
      id: "cat-1",
      name: "Gọng kính",
      slug: "gong-kinh",
    },
    created_at: "2026-12-01T02:00:00Z",
    updated_at: "2026-12-01T03:00:00Z",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe("StorefrontBrandDetail Quick-Add & derived brand metrics", () => {
  it("opens variant size picker when selected swatch has multiple variants and posts to /api/cart", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          status: 200,
          cart: {
            items: [],
            subtotal: 1_650_000,
            discount_amount: 0,
            estimated_total: 1_650_000,
            item_count: 1,
            total_quantity: 1,
            has_issues: false,
            can_checkout: true,
            applied_promotion: null,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const router = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={SAMPLE_BRAND}
                products={[makeMultiSizeProduct()]}
                totalProducts={1}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    render(<RouterProvider router={router} />);

    const featured = screen.getByTestId("brand-featured-products");
    fireEvent.click(within(featured).getByRole("button", { name: "+ Thêm nhanh" }));

    const sizeButton = await within(featured).findByRole("button", {
      name: /48.*20/,
    });
    await act(async () => {
      fireEvent.click(sizeButton);
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("prefers non-empty brand.category_lines and handles non-finite product prices", () => {
    const product = makeMultiSizeProduct();
    expect(
      deriveBrandMinPrice([
        { ...product, min_price: Number.NaN },
        { ...product, min_price: -100 },
        { ...product, min_price: 2_100_000 },
      ]),
    ).toBe(2_100_000);

    expect(
      deriveBrandCategoryLines(
        {
          ...SAMPLE_BRAND,
          category_lines: [{ slug: "kinh-mat", name: "Kính mát" }],
        },
        [product],
      ),
    ).toEqual([{ slug: "kinh-mat", name: "Kính mát" }]);
  });
});
