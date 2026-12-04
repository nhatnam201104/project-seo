import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const productApi = vi.hoisted(() => ({
  listProducts: vi.fn(),
  getProductFacets: vi.fn(),
}));

const cartApi = vi.hoisted(() => ({
  getCartDetail: vi.fn(),
  getSavedItems: vi.fn(),
}));

const getAuthMock = vi.hoisted(() =>
  vi.fn(async () => ({
    user: null as { id: string; email: string } | null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null as string | null,
  })),
);

vi.mock("~/features/admin-products/api/product.api", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("~/features/admin-products/api/product.api")
  >();
  return {
    ...actual,
    listProducts: productApi.listProducts,
    getProductFacets: productApi.getProductFacets,
  };
});
vi.mock("~/features/cart/api/cart.api", () => cartApi);
vi.mock("~/lib/auth.server", () => ({
  getAuth: getAuthMock,
}));

import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import { ProductDetailPage } from "~/components/storefront/product/ProductDetailPage";
import { AdminSidebar } from "~/features/admin-shell/components/AdminSidebar";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { ADMIN_PRODUCT_SORT_OPTIONS } from "~/features/admin-products/lib/product-meta";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { PRODUCT_FIXTURES } from "~/features/product/api/product.fixture";
import { buildPdpJsonLd, serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import { HomeFeaturedSection } from "~/features/storefront-home/components/HomeFeaturedSection";
import { StorefrontProductCatalog } from "~/features/storefront-products/components/StorefrontProductCatalog";
import {
  buildProductListMeta,
  buildStorefrontProductsHref,
  countActiveStorefrontFilters,
  parseStorefrontProductQuery,
} from "~/features/storefront-products/lib/storefront-product-query";
import * as httpServer from "~/lib/http.server";
import { loader as cartLoader } from "~/routes/cart";
import { loader as productsLoader } from "~/routes/products";
import { loader as productDetailLoader } from "~/routes/products.$slug";

const FE_ROOT = resolve(__dirname, "../../..");

const SAMPLE_PRODUCT_ITEM: ProductListItem = {
  id: "prod-review-check-1",
  slug: "gong-kinh-tron-acetate-titanium",
  name: "Gọng kính tròn Acetate – Titanium",
  thumbnail_url: "/landing/panel-shell-800.webp",
  secondary_image_url: "/landing/hero-800.webp",
  color_swatches: [
    {
      color: "Đen hổ phách",
      image_url: "/landing/panel-shell-800.webp",
      in_stock: true,
    },
  ],
  quick_variants: [
    {
      id: "var-1",
      sku: "SKU-48",
      color: "Đen hổ phách",
      size: "48□20",
      material: "Acetate",
      lens_option: "Lọc ánh sáng xanh",
      price: 1_290_000,
      in_stock: true,
    },
  ],
  min_price: 1_290_000,
  gender: "UNISEX",
  has_lens: false,
  warranty_months: 12,
  rating_avg: 4.9,
  review_count: 128,
  in_stock: true,
  variant_count: 3,
  status: "ACTIVE",
  brand: { id: "brand-1", name: "Atelier Mira", slug: "atelier-mira" },
  category: { id: "cat-1", name: "Gọng kính", slug: "gong-kinh" },
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const FACETS_WITH_LENS = {
  ...EMPTY_PRODUCT_FACETS,
  lens_options: [
    { value: "Lọc ánh sáng xanh", count: 4 },
    { value: "Tròng đổi màu", count: 2 },
  ],
} as ProductFacets;

beforeEach(() => {
  vi.clearAllMocks();
  getAuthMock.mockResolvedValue({
    user: null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null,
  });
  productApi.listProducts.mockResolvedValue({
    content: [SAMPLE_PRODUCT_ITEM],
    number: 0,
    size: 12,
    totalElements: 1,
    totalPages: 1,
  });
  productApi.getProductFacets.mockResolvedValue(FACETS_WITH_LENS);
  cartApi.getCartDetail.mockResolvedValue(null);
  cartApi.getSavedItems.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Fluid shell axis, Warm Minimalist design tokens & Anti-Slop Web Floor", () => {
  it("shares the --sf-shell-max / --sf-shell-pad fluid axis across storefront CSS files without IBM Plex Mono", () => {
    const rootCss = readFileSync(
      resolve(FE_ROOT, "app/components/storefront/storefront.css"),
      "utf8",
    );
    expect(rootCss).toContain("--sf-shell-max: 2320px;");
    expect(rootCss).toContain("--sf-shell-pad: clamp(20px, 2.8vw, 64px);");
    expect(rootCss).toContain("--sf-shell-pad: clamp(16px, 4vw, 20px);");

    const cssTargets = [
      "app/components/storefront/storefront.css",
      "app/components/storefront/storefront-footer.css",
      "app/features/storefront-home/styles/storefront-home.css",
      "app/features/storefront-products/styles/storefront-products.css",
      "app/features/storefront-categories/styles/storefront-categories.css",
      "app/components/store/store-pages.css",
    ];

    for (const relPath of cssTargets) {
      const fullPath = resolve(FE_ROOT, relPath);
      expect(existsSync(fullPath)).toBe(true);
      const css = readFileSync(fullPath, "utf8");
      expect(css).toMatch(/width: min\(var\(--sf-shell-max[^)]*\)?, 100%\)/);
      expect(css).toMatch(/padding-inline: var\(--sf-shell-pad/);
      expect(css).not.toContain("1760px");
      expect(css).not.toContain("IBM Plex Mono");
    }

    const homeCss = readFileSync(
      resolve(FE_ROOT, "app/features/storefront-home/styles/storefront-home.css"),
      "utf8",
    );
    expect(homeCss).toContain("#f8f6f2");
    expect(homeCss).toContain("#46604d");
    expect(homeCss).toContain("#1f2224");
    expect(homeCss).toContain("Cormorant Garamond");
    expect(homeCss).toContain("Be Vietnam Pro");

    const storefrontCss = readFileSync(
      resolve(FE_ROOT, "app/components/storefront/storefront.css"),
      "utf8",
    );
    expect(storefrontCss).toContain(":focus-visible");
    expect(storefrontCss).toContain("#46604d");
    expect(storefrontCss).toContain("44px");
  });

  it("enforces zero clickable divs and preserves button backdrop in PlpFilterDrawer", () => {
    const query = parseStorefrontProductQuery(
      new URL("https://projectsale.vn/products"),
    );

    const router = createMemoryRouter(
      [
        {
          path: "/products",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontHeader user={null} />
              <StorefrontProductCatalog
                pageData={{
                  content: [SAMPLE_PRODUCT_ITEM],
                  number: 0,
                  size: 12,
                  totalElements: 1,
                  totalPages: 1,
                }}
                query={query}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/products"] },
    );

    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelectorAll('div[role="button"]')).toHaveLength(0);
    expect(container.querySelectorAll('div[role="link"]')).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: /Bộ lọc/i }));
    expect(document.querySelector("button.plp-drawer-backdrop")).not.toBeNull();
    expect(document.querySelector("div.plp-drawer-backdrop")).toBeNull();
  });
});

describe("PLP lensOption filter & #72 compatibility", () => {
  it("parses, counts, builds href, emits noindex meta and passes lensOption in productsLoader & PlpFilterDrawer", async () => {
    const query = parseStorefrontProductQuery(
      new URL("https://projectsale.vn/products?lensOption=Lọc ánh sáng xanh,Tròng đổi màu"),
    ) as Record<string, unknown>;

    expect(query.lensOptions).toEqual(["Lọc ánh sáng xanh", "Tròng đổi màu"]);
    expect(countActiveStorefrontFilters(query as never)).toBe(2);
    expect(
      buildStorefrontProductsHref(query as never, { page: 2 }),
    ).toContain("lensOption=");

    const meta = buildProductListMeta({
      origin: "https://projectsale.vn",
      query: query as never,
    });
    expect(meta).toContainEqual({ name: "robots", content: "noindex, follow" });

    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    await productsLoader({
      request: new Request(
        "https://projectsale.vn/products?lensOption=L%E1%BB%8Dc+%C3%A1nh+s%C3%A1ng+xanh",
      ),
      params: {},
      context: {},
    } as never);

    expect(productApi.listProducts).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        lensOption: "Lọc ánh sáng xanh",
      }),
      expect.any(AbortSignal),
    );

    const router = createMemoryRouter(
      [
        {
          path: "/products",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontProductCatalog
                pageData={{
                  content: [SAMPLE_PRODUCT_ITEM],
                  number: 0,
                  size: 12,
                  totalElements: 1,
                  totalPages: 1,
                }}
                query={query as never}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/products?lensOption=L%E1%BB%8Dc+%C3%A1nh+s%C3%A1ng+xanh"] },
    );

    render(<RouterProvider router={router} />);
    fireEvent.click(screen.getByRole("button", { name: /Bộ lọc/i }));
    const lensFilterGroup = screen.getByTestId("plp-filter-lens-option");
    expect(
      within(lensFilterGroup).getByText("Lọc ánh sáng xanh"),
    ).toBeInTheDocument();
  });
});

describe("Complete Reviews & Star Ratings removal across Storefront and Admin", () => {
  it("hides star ratings on ProductCard across Home, PLP and Category pages", () => {
    const query = parseStorefrontProductQuery(
      new URL("https://projectsale.vn/products"),
    );

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomeFeaturedSection
                featuredByTab={{
                  all: [SAMPLE_PRODUCT_ITEM],
                  "gong-kinh": [],
                  "trong-kinh": [],
                  "kinh-mat": [],
                  "phu-kien-mat-kinh": [],
                }}
              />
              <StorefrontProductCatalog
                pageData={{
                  content: [SAMPLE_PRODUCT_ITEM],
                  number: 0,
                  size: 12,
                  totalElements: 1,
                  totalPages: 1,
                }}
                query={query}
                facets={FACETS_WITH_LENS}
              />
              <StorefrontCategoryDetail
                category={{
                  id: "cat-1",
                  name: "Gọng kính",
                  slug: "gong-kinh",
                  parent_id: null,
                  path: "/1/",
                  depth: 1,
                  image_url: null,
                  meta_title: null,
                  meta_description: null,
                  status: "ACTIVE",
                  product_count: 1,
                  created_at: null,
                  updated_at: null,
                  breadcrumb: [{ id: "cat-1", name: "Gọng kính", slug: "gong-kinh" }],
                  children: [],
                }}
                pageData={{
                  content: [SAMPLE_PRODUCT_ITEM],
                  number: 0,
                  size: 12,
                  totalElements: 1,
                  totalPages: 1,
                }}
                query={query as never}
                facets={FACETS_WITH_LENS}
                productsLoadError={null}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelectorAll(".plp-card__rating")).toHaveLength(0);
    expect(screen.queryByText(/★/)).not.toBeInTheDocument();
    expect(screen.queryByText(/128\s*đánh giá/i)).not.toBeInTheDocument();
  });

  it("removes ratingAvg,desc sort from PLP, /cart recommendations and Admin product sort options", async () => {
    const legacyPlpQuery = parseStorefrontProductQuery(
      new URL("https://projectsale.vn/products?sort=ratingAvg,desc"),
    );
    expect(legacyPlpQuery.sort).toBe("createdAt,desc");

    expect(
      ADMIN_PRODUCT_SORT_OPTIONS.some((opt) => opt.value === "ratingAvg,desc"),
    ).toBe(false);

    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    await cartLoader({
      request: new Request("https://projectsale.vn/cart"),
      params: {},
      context: {},
    } as never);

    expect(productApi.listProducts).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        sort: "createdAt,desc",
      }),
      expect.any(AbortSignal),
    );
    expect(productApi.listProducts).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        sort: "ratingAvg,desc",
      }),
      expect.anything(),
    );

    const router = createMemoryRouter(
      [
        {
          path: "/products",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontProductCatalog
                pageData={{
                  content: [SAMPLE_PRODUCT_ITEM],
                  number: 0,
                  size: 12,
                  totalElements: 1,
                  totalPages: 1,
                }}
                query={legacyPlpQuery}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/products"] },
    );
    render(<RouterProvider router={router} />);

    const sortSelect = screen.getByLabelText("Sắp xếp sản phẩm");
    expect(
      within(sortSelect).queryByRole("option", { name: /Đánh giá cao nhất/i }),
    ).not.toBeInTheDocument();
  });

  it("removes ProductReviews, stars, #product-reviews, /reviews API call and JSON-LD aggregateRating on PDP", async () => {
    const product = PRODUCT_FIXTURES[0]!;
    expect(product.review_count).toBeGreaterThan(0);

    const mockGet = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith("/related")) {
        return Promise.resolve({
          data: { error: null, data: [], pagination: null },
        });
      }
      if (url.endsWith("/reviews")) {
        throw new Error("REVIEWS_ENDPOINT_MUST_NOT_BE_CALLED");
      }
      return Promise.resolve({
        data: { error: null, data: product, pagination: null },
      });
    });
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({
      get: mockGet,
    } as never);

    await productDetailLoader({
      params: { slug: product.slug },
      request: new Request(`https://projectsale.vn/products/${product.slug}`),
      context: {},
    } as never);

    expect(
      mockGet.mock.calls.some(([url]) => String(url).endsWith("/reviews")),
    ).toBe(false);

    const jsonLd = buildPdpJsonLd({
      origin: "https://projectsale.vn",
      product,
    });
    expect(serializeJsonLd(jsonLd)).not.toContain("aggregateRating");

    const router = createMemoryRouter(
      [
        {
          path: "/products/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <ProductDetailPage product={product} onAddToCart={vi.fn()} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: [`/products/${product.slug}`] },
    );

    const { container } = render(<RouterProvider router={router} />);
    expect(container.querySelector("#product-reviews")).toBeNull();
    expect(container.querySelector('a[href="#product-reviews"]')).toBeNull();
    expect(
      screen.queryByRole("group", { name: "Lọc đánh giá theo số sao" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/★/)).not.toBeInTheDocument();
  });

  it("hides Đánh giá from AdminSidebar while keeping 8 destinations and preserving admin/reviews route", () => {
    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <AdminSidebar
              collapsed={false}
              mobileOpen={false}
              onCollapseToggle={vi.fn()}
              onCloseMobile={vi.fn()}
            />
          ),
        },
      ],
      { initialEntries: ["/admin/products"] },
    );

    render(<RouterProvider router={router} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(8);
    expect(
      screen.queryByRole("link", { name: "Đánh giá" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sản phẩm & kho" })).toHaveClass(
      "is-active",
    );
    expect(screen.getByRole("link", { name: "Danh mục" })).toHaveAttribute(
      "href",
      "/admin/categories",
    );
    expect(screen.getByRole("link", { name: "Thương hiệu" })).toHaveAttribute(
      "href",
      "/admin/brands",
    );

    const routesTs = readFileSync(resolve(FE_ROOT, "app/routes.ts"), "utf8");
    expect(routesTs).toContain("admin/reviews");
  });
});
