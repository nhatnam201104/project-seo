import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

if (typeof window !== "undefined" && typeof window.PointerEvent === "undefined") {
  class JsdomPointerEvent extends MouseEvent {
    readonly pointerId: number;
    readonly pointerType: string;

    constructor(type: string, params: PointerEventInit = {}) {
      super(type, params);
      this.pointerId = params.pointerId ?? 0;
      this.pointerType = params.pointerType ?? "mouse";
    }
  }
  Object.defineProperty(window, "PointerEvent", {
    configurable: true,
    writable: true,
    value: JsdomPointerEvent,
  });
}

const productApi = vi.hoisted(() => ({
  listProducts: vi.fn(),
  getProductFacets: vi.fn(),
  getRelatedProducts: vi.fn(),
}));

const productDetailApi = vi.hoisted(() => ({
  getProductDetail: vi.fn(),
}));

const cartApi = vi.hoisted(() => ({
  getCartSummary: vi.fn(),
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
    getRelatedProducts: productApi.getRelatedProducts,
  };
});
vi.mock("~/features/product/api/product.api", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("~/features/product/api/product.api")
  >();
  return {
    ...actual,
    getProductDetail: productDetailApi.getProductDetail,
  };
});
vi.mock("~/features/cart/api/cart.api", () => cartApi);
vi.mock("~/lib/auth.server", () => ({
  getAuth: getAuthMock,
}));
vi.mock("~/lib/http.server", () => ({
  createPublicServerApi: vi.fn(() => ({})),
}));

import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { AdminSidebar } from "~/features/admin-shell/components/AdminSidebar";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { PRODUCT_FIXTURES } from "~/features/product/api/product.fixture";
import { buildPdpJsonLd, serializeJsonLd } from "~/features/product/lib/json-ld";
import { HomeCuratedShowcase } from "~/features/storefront-home/components/HomeCuratedShowcase";
import { HomeFeaturedSection } from "~/features/storefront-home/components/HomeFeaturedSection";
import { buildCuratedGroups } from "~/features/storefront-home/lib/curated-groups";
import type { StorefrontNavData } from "~/features/storefront-home/lib/homepage.types";
import {
  clearPublicNavCache,
  EMPTY_STOREFRONT_NAV_DATA,
  getCachedPublicNavData,
} from "~/features/storefront-home/lib/public-nav-cache.server";
import {
  buildStorefrontProductsHref,
  countActiveStorefrontFilters,
  parseStorefrontProductQuery,
} from "~/features/storefront-products/lib/storefront-product-query";
import { loader as policyLoader } from "~/routes/policies.$slug";
import { loader as productsLoader } from "~/routes/products";
import { loader as productDetailLoader } from "~/routes/products.$slug";

function makeProduct(
  overrides: Partial<ProductListItem> & { id: string; slug: string; name: string },
): ProductListItem {
  return {
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [],
    quick_variants: [
      {
        id: `var-${overrides.id}`,
        sku: `SKU-${overrides.id}`,
        color: "Đen",
        size: "48□20",
        material: "Titanium",
        lens_option: "Chỉ gọng",
        price: 1_200_000,
        in_stock: true,
      },
    ],
    min_price: 1_200_000,
    gender: "UNISEX",
    has_lens: false,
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
    ...overrides,
  };
}

const BRANCH_CATEGORIES: CategoryTreeNode[] = [
  {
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
    product_count: 5,
    created_at: null,
    updated_at: null,
    children: [],
  },
  {
    id: "cat-2",
    name: "Tròng kính",
    slug: "trong-kinh",
    parent_id: null,
    path: "/2/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 3,
    created_at: null,
    updated_at: null,
    children: [],
  },
];

const MIXED_BRANDS: BrandItem[] = [
  {
    id: "b-active",
    name: "Atelier Mira",
    slug: "atelier-mira",
    info: null,
    logo_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: null,
    updated_at: null,
  },
  {
    id: "b-inactive",
    name: "Hidden Internal Brand",
    slug: "hidden-internal-brand",
    info: null,
    logo_url: null,
    meta_title: null,
    meta_description: null,
    status: "INACTIVE",
    product_count: 1,
    created_at: null,
    updated_at: null,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  clearPublicNavCache();
  getAuthMock.mockResolvedValue({
    user: null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Phase 2 Edge Cases — public-nav-cache concurrency & fail-open", () => {
  it("deduplicates concurrent in-flight requests and does not poison cache on rejection or timeout", async () => {
    let resolveFetch!: (val: StorefrontNavData) => void;
    const deferredFetcher = vi.fn(
      () =>
        new Promise<StorefrontNavData>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const p1 = getCachedPublicNavData(deferredFetcher, 10_000);
    const p2 = getCachedPublicNavData(deferredFetcher, 10_500);
    expect(deferredFetcher).toHaveBeenCalledTimes(1);

    const resolvedData: StorefrontNavData = {
      categories: BRANCH_CATEGORIES,
      brands: MIXED_BRANDS.slice(0, 1),
      facets: EMPTY_PRODUCT_FACETS,
      featuredProducts: [],
    };
    resolveFetch(resolvedData);
    await expect(Promise.all([p1, p2])).resolves.toEqual([
      resolvedData,
      resolvedData,
    ]);

    clearPublicNavCache();
    const failingFetcher = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    const failedResult = await getCachedPublicNavData(failingFetcher, 20_000);
    expect(failedResult).toEqual(EMPTY_STOREFRONT_NAV_DATA);

    const recoveryFetcher = vi.fn().mockResolvedValue(resolvedData);
    const recovered = await getCachedPublicNavData(recoveryFetcher, 21_000);
    expect(recovered).toEqual(resolvedData);
    expect(recoveryFetcher).toHaveBeenCalledTimes(1);

    clearPublicNavCache();
    vi.useFakeTimers();
    const slowFetcher = vi.fn(() => new Promise<StorefrontNavData>(() => {}));
    const timedOutPromise = getCachedPublicNavData(slowFetcher, 30_000);
    await vi.advanceTimersByTimeAsync(2_100);
    await expect(timedOutPromise).resolves.toEqual(EMPTY_STOREFRONT_NAV_DATA);

    vi.useRealTimers();
    const afterTimeout = await getCachedPublicNavData(recoveryFetcher, 33_000);
    expect(afterTimeout).toEqual(resolvedData);
  });
});

describe("Phase 2 Edge Cases — HomeCuratedShowcase & HomeFeaturedSection", () => {
  it("handles empty groups, keyboard wrapping, input guard, micro-drag threshold and pointerCancel", () => {
    const emptyGroups = buildCuratedGroups([]);
    expect(emptyGroups).toHaveLength(4);
    for (const group of emptyGroups) {
      expect(group.products).toEqual([]);
    }

    const nfdProduct = makeProduct({
      id: "p-nfd",
      slug: "gong-nfd",
      name: "Gọng Kính Ánh Sáng Xanh".normalize("NFD"),
      quick_variants: [],
      category: { id: "c-2", name: "Tròng kính", slug: "trong-kinh" },
    });
    const groupsWithMinimal = buildCuratedGroups([nfdProduct]);
    expect(groupsWithMinimal[0]?.products).toHaveLength(1);

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <input aria-label="Tìm nhanh trong trang" />
              <HomeCuratedShowcase groups={groupsWithMinimal} />
            </CartProvider>
          ),
        },
        {
          path: "/products/:slug",
          element: <div>Detail Screen</div>,
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    const showcase = screen.getByTestId("home-curated-showcase");
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");

    fireEvent.keyDown(showcase, { key: "ArrowLeft" });
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("4 / 4");

    fireEvent.keyDown(showcase, { key: "ArrowRight" });
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");

    const input = screen.getByLabelText("Tìm nhanh trong trang");
    fireEvent.keyDown(input, { key: "ArrowRight" });
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");

    const carousel = screen.getByTestId("curated-carousel");
    Object.defineProperty(carousel, "scrollWidth", { value: 1200, configurable: true });
    Object.defineProperty(carousel, "clientWidth", { value: 400, configurable: true });
    Object.defineProperty(carousel, "scrollLeft", {
      value: 0,
      writable: true,
      configurable: true,
    });

    fireEvent.pointerDown(carousel, { clientX: 200, pointerId: 2, button: 0 });
    fireEvent.pointerMove(carousel, { clientX: 160, pointerId: 2 });
    expect(carousel).toHaveClass("is-dragging");
    fireEvent.pointerCancel(carousel, { pointerId: 2 });
    expect(carousel).not.toHaveClass("is-dragging");

    fireEvent.click(carousel.querySelector("a")!);
    expect(router.state.location.pathname).toBe("/");

    fireEvent.pointerDown(carousel, { clientX: 200, pointerId: 3, button: 0 });
    fireEvent.pointerMove(carousel, { clientX: 196, pointerId: 3 });
    fireEvent.pointerUp(carousel, { clientX: 196, pointerId: 3 });
    expect(carousel).not.toHaveClass("is-dragging");

    fireEvent.click(carousel.querySelector("a")!);
    expect(router.state.location.pathname).toBe("/products/gong-nfd");
  });

  it("shows empty tab fallback, disables out-of-stock quick-add, and recovers from /api/cart network failure", async () => {
    const outOfStockProduct = makeProduct({
      id: "p-oos",
      slug: "gong-het-hang",
      name: "Gọng Tạm Hết Hàng",
      in_stock: false,
      quick_variants: [
        {
          id: "v-oos",
          sku: "OOS-1",
          color: "Đen",
          size: "48□20",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 900_000,
          in_stock: false,
        },
      ],
    });
    const inStockProduct = makeProduct({
      id: "p-ok",
      slug: "gong-san-sang",
      name: "Gọng Sẵn Sàng",
    });

    const fetchMock = vi.fn().mockRejectedValue(new Error("Network Timeout"));
    vi.stubGlobal("fetch", fetchMock);

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomeFeaturedSection
                featuredByTab={{
                  all: [outOfStockProduct, inStockProduct],
                  "gong-kinh": [inStockProduct],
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

    const grid = screen.getByTestId("home-featured-grid");
    const outButton = within(grid).getByRole("button", { name: "Hết hàng" });
    expect(outButton).toBeDisabled();

    const quickAddButton = within(grid).getByRole("button", {
      name: "+ Thêm nhanh",
    });
    fireEvent.click(quickAddButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(
        within(grid).getByRole("button", { name: "+ Thêm nhanh" }),
      ).toBeEnabled();
    });

    fireEvent.click(screen.getByTestId("home-featured-tab-trong-kinh"));
    expect(
      screen.getByRole("link", { name: /Khám phá tất cả sản phẩm/i }),
    ).toHaveAttribute("href", "/products");
    expect(
      screen.getByRole("link", { name: /Xem thêm sản phẩm/i }),
    ).toHaveAttribute("href", "/categories/trong-kinh");
  });
});

describe("Phase 2 Edge Cases — StorefrontHeader, Escape focus & AdminSidebar", () => {
  it("filters INACTIVE brands, switches branches on hover, closes Search/Mobile/Mega with Escape and preserves cart count", () => {
    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontHeader
                user={null}
                cartCount={3}
                navData={{
                  categories: BRANCH_CATEGORIES,
                  brands: MIXED_BRANDS,
                  facets: EMPTY_PRODUCT_FACETS,
                  featuredProducts: [],
                }}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    const cartLink = screen.getByRole("link", { name: "Giỏ hàng, 3 sản phẩm" });
    expect(cartLink).toHaveTextContent("Giỏ hàng (3)");

    const gongLink = screen.getByTestId("sf-nav-gong-kinh");
    const trongLink = screen.getByTestId("sf-nav-trong-kinh");
    const aboutLink = screen.getByTestId("sf-nav-about");

    fireEvent.mouseEnter(gongLink);
    const mega1 = screen.getByTestId("sf-mega-menu");
    expect(mega1).toHaveAttribute("aria-label", "Menu Gọng kính");
    expect(within(mega1).getByText("Atelier Mira")).toBeInTheDocument();
    expect(
      within(mega1).queryByText("Hidden Internal Brand"),
    ).not.toBeInTheDocument();

    fireEvent.mouseEnter(trongLink);
    expect(screen.getByTestId("sf-mega-menu")).toHaveAttribute(
      "aria-label",
      "Menu Tròng kính",
    );

    fireEvent.mouseEnter(aboutLink);
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    fireEvent.mouseEnter(gongLink);
    expect(screen.getByTestId("sf-mega-menu")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(gongLink);

    const searchBtn = screen.getByRole("button", { name: "Tìm kiếm" });
    fireEvent.click(searchBtn);
    expect(
      screen.getByRole("dialog", { name: "Tìm kiếm sản phẩm" }),
    ).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: "Tìm kiếm sản phẩm" }),
    ).not.toBeInTheDocument();
    expect(document.activeElement).toBe(searchBtn);

    const mobileBtn = screen.getByRole("button", { name: "Mở điều hướng" });
    fireEvent.click(mobileBtn);
    expect(screen.getByTestId("sf-mobile-drawer")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("sf-mobile-drawer")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(mobileBtn);
  });

  it("closes AdminSidebar mobile drawer on Escape and never exposes /admin/reviews", () => {
    const onCloseMobile = vi.fn();
    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <AdminSidebar
              collapsed={true}
              mobileOpen={true}
              onCollapseToggle={vi.fn()}
              onCloseMobile={onCloseMobile}
            />
          ),
        },
      ],
      { initialEntries: ["/admin"] },
    );

    render(<RouterProvider router={router} />);
    expect(screen.getAllByRole("link")).toHaveLength(8);
    expect(
      screen.queryByRole("link", { name: "Đánh giá" }),
    ).not.toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(onCloseMobile).toHaveBeenCalledTimes(1);
  });
});

describe("Phase 2 Edge Cases — PLP query, PDP loader errors, JSON-LD & Policies 404", () => {
  it("safely downgrades legacy sort=ratingAvg,desc, caps lensOption at 10 deduplicated items, and degrades productsLoader on error", async () => {
    const legacyUrl = new URL(
      "https://projectsale.vn/products?sort=ratingAvg,desc&lensOption="
        + "Opt1,opt1,Opt2,Opt3,Opt4,Opt5,Opt6,Opt7,Opt8,Opt9,Opt10,Opt11,"
        + "x".repeat(70),
    );
    const parsed = parseStorefrontProductQuery(legacyUrl);
    expect(parsed.sort).toBe("createdAt,desc");
    expect(parsed.lensOptions).toHaveLength(10);
    expect(countActiveStorefrontFilters(parsed)).toBe(10);

    const builtHref = buildStorefrontProductsHref(parsed, {
      sort: "ratingAvg,desc",
    });
    expect(builtHref).not.toContain("ratingAvg");

    productApi.listProducts.mockRejectedValue(new Error("BE down"));
    productApi.getProductFacets.mockRejectedValue(new Error("BE down"));

    const loaded = await productsLoader({
      request: new Request("https://projectsale.vn/products?sort=ratingAvg,desc"),
      params: {},
      context: {},
    } as never);
    expect(loaded).toMatchObject({
      pageData: { content: [] },
      facets: EMPTY_PRODUCT_FACETS,
    });
    expect((loaded as { loadError: string | null }).loadError).toBeTruthy();
  });

  it("returns 404/503 appropriately in productDetailLoader, emits OutOfStock JSON-LD without aggregateRating, and rejects invalid policy slugs", async () => {
    await expect(
      productDetailLoader({
        params: { slug: "   " },
        request: new Request("https://projectsale.vn/products/"),
        context: {},
      } as never),
    ).rejects.toMatchObject({ init: { status: 404 } });

    productDetailApi.getProductDetail.mockResolvedValueOnce(null);
    await expect(
      productDetailLoader({
        params: { slug: "san-pham-khong-ton-tai" },
        request: new Request(
          "https://projectsale.vn/products/san-pham-khong-ton-tai",
        ),
        context: {},
      } as never),
    ).rejects.toMatchObject({ init: { status: 404 } });

    productDetailApi.getProductDetail.mockRejectedValueOnce(new Error("503"));
    await expect(
      productDetailLoader({
        params: { slug: "gong-kinh-tron" },
        request: new Request("https://projectsale.vn/products/gong-kinh-tron"),
        context: {},
      } as never),
    ).rejects.toMatchObject({ init: { status: 503 } });

    const baseProduct = PRODUCT_FIXTURES[0]!;
    const outOfStockNoImgProduct = {
      ...baseProduct,
      images: [],
      thumbnail_url: null,
      variants: baseProduct.variants.map((v) => ({ ...v, in_stock: false })),
    };
    const jsonLd = buildPdpJsonLd({
      origin: "https://projectsale.vn",
      product: outOfStockNoImgProduct,
    });
    const rawJsonLd = serializeJsonLd(jsonLd);
    expect(rawJsonLd).toContain("https://schema.org/OutOfStock");
    expect(rawJsonLd).not.toContain("aggregateRating");

    for (const badSlug of ["", "TU-VAN-CHON-KINH", "../etc/passwd", "unknown"]) {
      let caught: unknown;
      try {
        policyLoader({
          request: new Request(`https://projectsale.vn/policies/${badSlug}`),
          params: { slug: badSlug },
          context: {},
        } as never);
      } catch (err) {
        caught = err;
      }
      expect(caught).toMatchObject({ init: { status: 404 } });
    }
  });
});
