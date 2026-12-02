import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { LandingPage } from "~/components/landing/LandingPage";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";

const CURATED_PRODUCTS: ProductListItem[] = [
  {
    id: "cur-1",
    slug: "gong-kinh-van-phong-titanium",
    name: "Gọng kính Văn phòng Titanium",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [
      {
        id: "cv-1",
        sku: "CV-01",
        color: "Đen",
        size: "48–20",
        material: "Titanium",
        lens_option: "Tròng lọc ánh sáng xanh",
        price: 1_290_000,
        in_stock: true,
      },
    ],
    min_price: 1_290_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 0,
    review_count: 0,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "c-1", name: "Gọng kính", slug: "gong-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "cur-2",
    slug: "kinh-mat-doi-mau-uv400",
    name: "Kính mát Đổi màu UV400",
    thumbnail_url: "/landing/panel-boot-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [
      {
        id: "cv-2",
        sku: "CV-02",
        color: "Nâu trà",
        size: "52–18",
        material: "Acetate",
        lens_option: "Đổi màu",
        price: 1_890_000,
        in_stock: true,
      },
    ],
    min_price: 1_890_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 0,
    review_count: 0,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "c-2", name: "Kính mát", slug: "kinh-mat" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

function renderLandingCurated() {
  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/",
        loader: () => ({
          user: null,
          navCategories: [],
          navFacets: undefined,
          navProducts: CURATED_PRODUCTS,
        }),
        HydrateFallback: () => null,
        element: (
          <CartProvider isAuthenticated={false}>
            <LandingPage />
          </CartProvider>
        ),
      },
    ],
    { initialEntries: ["/"] },
  );
  return render(<RouterProvider router={router} />);
}

afterEach(cleanup);

describe("Curated Showcase replacement (replaces legacy GSAP ShowcaseSection)", () => {
  it("renders #curated-showcase without legacy GSAP preview overlay and cycles 4 curated collections", async () => {
    const { container } = renderLandingCurated();

    expect(container.querySelector(".lp-showcase-preview")).toBeNull();
    expect(container.querySelector(".lp-showcase-list")).toBeNull();

    const curated = await screen.findByTestId("home-curated-showcase");
    expect(curated).toHaveAttribute("id", "curated-showcase");

    const pager = within(curated).getByTestId("curated-pager");
    expect(pager).toHaveTextContent("1 / 4");

    fireEvent.click(within(curated).getByTestId("curated-next"));
    expect(pager).toHaveTextContent("2 / 4");

    fireEvent.click(within(curated).getByTestId("curated-prev"));
    expect(pager).toHaveTextContent("1 / 4");
  });
});
