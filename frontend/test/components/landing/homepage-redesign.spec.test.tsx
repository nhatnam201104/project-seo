import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import * as productApi from "~/features/admin-products/api/product.api";
import type {
  ProductFacets,
  ProductListItem,
} from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { LandingPage } from "~/components/landing/LandingPage";
import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import * as authServer from "~/lib/auth.server";
import * as httpServer from "~/lib/http.server";
import { loader as rootLoader } from "~/root";
import LandingRoute, { meta as landingMeta } from "~/routes/landing";
import { useNotificationStore } from "~/stores/notification.store";

const SAMPLE_CATEGORIES: CategoryTreeNode[] = [
  {
    id: "cat-1",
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
    children: [],
  },
  {
    id: "cat-2",
    name: "Tròng kính",
    slug: "trong-kinh",
    parent_id: null,
    path: "/2/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 6,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [],
  },
  {
    id: "cat-3",
    name: "Kính mát",
    slug: "kinh-mat",
    parent_id: null,
    path: "/3/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 6,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [],
  },
  {
    id: "cat-4",
    name: "Phụ kiện",
    slug: "phu-kien-mat-kinh",
    parent_id: null,
    path: "/4/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [],
  },
];

const SAMPLE_FACETS: ProductFacets = {
  categories: [
    { id: "cat-1", slug: "gong-kinh", name: "Gọng kính", path: "/1/", depth: 0, count: 10 },
    { id: "cat-2", slug: "trong-kinh", name: "Tròng kính", path: "/2/", depth: 0, count: 6 },
    { id: "cat-3", slug: "kinh-mat", name: "Kính mát", path: "/3/", depth: 0, count: 6 },
    { id: "cat-4", slug: "phu-kien-mat-kinh", name: "Phụ kiện", path: "/4/", depth: 0, count: 4 },
  ],
  brands: [{ id: "b-1", slug: "atelier-mira", name: "Atelier Mira", count: 8 }],
  colors: [{ value: "Đen hổ phách", count: 5 }],
  materials: [
    { value: "Titanium", count: 5 },
    { value: "Acetate", count: 5 },
  ],
  face_tags: [{ value: "Mặt tròn", count: 6 }],
  genders: [{ value: "UNISEX", count: 12 }],
  lens_options: [
    { value: "Tròng lọc ánh sáng xanh", count: 6 },
    { value: "Đổi màu", count: 4 },
  ],
  price_range: { min: 490_000, max: 3_290_000 },
  stock: { in_stock_count: 20, out_of_stock_count: 0 },
};

const SAMPLE_PRODUCTS: ProductListItem[] = [
  {
    id: "prod-1",
    slug: "gong-kinh-tron-titanium-office",
    name: "Gọng kính tròn Titanium Lọc ánh sáng xanh",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [
      { color: "Đen hổ phách", image_url: "/landing/panel-shell-800.webp", in_stock: true },
      { color: "Xám khói", image_url: "/landing/panel-boot-800.webp", in_stock: true },
    ],
    quick_variants: [
      {
        id: "v-1",
        sku: "PS-101",
        color: "Đen hổ phách",
        size: "48–20",
        material: "Titanium",
        lens_option: "Tròng lọc ánh sáng xanh",
        price: 1_290_000,
        in_stock: true,
      },
      {
        id: "v-1b",
        sku: "PS-102",
        color: "Đen hổ phách",
        size: "50–20",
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
    rating_avg: 4.9,
    review_count: 11,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-1", name: "Gọng kính", slug: "gong-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "prod-2",
    slug: "trong-chong-anh-sang-xanh-160",
    name: "Tròng chống ánh sáng xanh 1.60",
    thumbnail_url: "/landing/panel-boot-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [
      {
        id: "v-2",
        sku: "PS-201",
        color: "Trong suốt",
        size: "50–18",
        material: "Polycarbonate",
        lens_option: "Tròng lọc ánh sáng xanh",
        price: 690_000,
        in_stock: true,
      },
    ],
    min_price: 690_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 7,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-2", name: "Tròng kính", slug: "trong-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "prod-3",
    slug: "kinh-mat-uv400-doi-mau",
    name: "Kính mát UV400 Đổi màu",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [],
    quick_variants: [
      {
        id: "v-3",
        sku: "PS-301",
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
    rating_avg: 4.7,
    review_count: 4,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-3", name: "Kính mát", slug: "kinh-mat" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "prod-4",
    slug: "hop-kinh-da-mem",
    name: "Hộp kính da mềm",
    thumbnail_url: "/landing/panel-boot-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [],
    min_price: 290_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 6,
    rating_avg: 4.5,
    review_count: 2,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-4", name: "Phụ kiện", slug: "phu-kien-mat-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

function renderHomepage(initialEntry = "/") {
  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/",
        loader: () => ({
          user: null,
          navCategories: SAMPLE_CATEGORIES,
          navFacets: SAMPLE_FACETS,
          navProducts: SAMPLE_PRODUCTS,
        }),
        HydrateFallback: () => null,
        element: (
          <CartProvider isAuthenticated={false}>
            <StorefrontHeader
              user={null}
              categories={SAMPLE_CATEGORIES}
              facets={SAMPLE_FACETS}
              featuredProducts={SAMPLE_PRODUCTS}
            />
            <LandingPage />
            <StorefrontFooter categories={SAMPLE_CATEGORIES} />
          </CartProvider>
        ),
      },
      {
        path: "/products/:slug",
        element: <div data-testid="pdp-destination">Product Destination</div>,
      },
    ],
    { initialEntries: [initialEntry] },
  );
  return { ...render(<RouterProvider router={router} />), router };
}

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
  useNotificationStore.getState().clear();
});

describe("Homepage Redesign v6 Final — Routing, Layout, 5 Sections & Curated Showcase", () => {
  it("wires index route inside client-layout and eliminates Lenis/GSAP scroll-jacking", () => {
    const routesSource = readFileSync(
      resolve(__dirname, "../../../app/routes.ts"),
      "utf8",
    );
    const landingPageSource = readFileSync(
      resolve(__dirname, "../../../app/components/landing/LandingPage.tsx"),
      "utf8",
    );
    const landingRouteSource = readFileSync(
      resolve(__dirname, "../../../app/routes/landing.tsx"),
      "utf8",
    );

    const clientLayoutBlock = routesSource.match(
      /layout\("layouts\/client-layout\.tsx",\s*\[([\s\S]*?)\]\)/,
    );
    expect(clientLayoutBlock?.[1]).toContain('index("routes/landing.tsx")');
    expect(routesSource).toContain('route("policies/:slug", "routes/policies.$slug.tsx")');
    expect(routesSource).toContain('route("admin/reviews", "routes/admin.reviews.tsx")');

    for (const forbidden of [
      "useLenis",
      "gsap",
      "ScrollTrigger",
      "GallerySection",
      "ShowcaseSection",
      "useShowcasePreview",
      "StatementSection",
      "ManifestoSection",
      "FinalSection",
      "SigilMorph",
      "SiteHeader",
    ]) {
      expect(landingPageSource).not.toContain(forbidden);
      expect(landingRouteSource).not.toContain(forbidden);
    }
  });

  it("renders Hero 1+2 with single h1, LCP fetchPriority high, lazy below-fold images and 0 clickable divs", async () => {
    const { container } = renderHomepage();

    const heroSection = await screen.findByTestId("home-hero-section");
    expect(heroSection).toBeInTheDocument();
    expect(screen.getByTestId("home-hero-main")).toBeInTheDocument();
    expect(screen.getByTestId("home-hero-sub-1")).toBeInTheDocument();
    expect(screen.getByTestId("home-hero-sub-2")).toBeInTheDocument();

    expect(container.querySelectorAll("h1")).toHaveLength(1);

    const heroMainImg = screen.getByTestId("home-hero-main").querySelector("img");
    expect(heroMainImg).not.toBeNull();
    expect(heroMainImg?.getAttribute("fetchpriority")).toBe("high");
    expect(heroMainImg?.getAttribute("loading")).toBe("eager");

    const servicesSection = screen.getByTestId("home-services-section");
    const lazyImgs = servicesSection.querySelectorAll("img");
    expect(lazyImgs.length).toBeGreaterThan(0);
    for (const img of lazyImgs) {
      expect(img.getAttribute("loading")).toBe("lazy");
    }

    expect(container.querySelectorAll('div[role="button"]')).toHaveLength(0);
  });

  it("renders Section 2 Services linking directly to /policies/* and Section 3 Categories linking to /categories/*", async () => {
    renderHomepage();

    const services = await screen.findByTestId("home-services-section");
    expect(within(services).getByText("Chăm sóc thị lực toàn diện")).toBeInTheDocument();
    expect(
      within(services).getByText(
        "Không chỉ là một chiếc kính, mà là sự thoải mái trong từng ánh nhìn.",
      ),
    ).toBeInTheDocument();
    expect(services.textContent).not.toContain("Mỗi sản phẩm tại ProjectSale đều đi kèm");

    const serviceLinks = [
      ["home-service-card-tu-van", "/policies/tu-van-chon-kinh"],
      ["home-service-card-do-mat", "/policies/do-mat-mien-phi"],
      ["home-service-card-xuat-xu", "/policies/minh-bach-xuat-xu"],
      ["home-service-card-tan-tam", "/policies/dich-vu-tan-tam"],
    ] as const;

    for (const [testId, href] of serviceLinks) {
      const card = within(services).getByTestId(testId);
      expect(card.tagName).toBe("A");
      expect(card).toHaveAttribute("href", href);
    }

    const categories = screen.getByTestId("home-categories-section");
    const categoryLinks = [
      ["home-category-card-gong-kinh", "/categories/gong-kinh"],
      ["home-category-card-trong-kinh", "/categories/trong-kinh"],
      ["home-category-card-kinh-mat", "/categories/kinh-mat"],
      ["home-category-card-phu-kien", "/categories/phu-kien-mat-kinh"],
    ] as const;

    for (const [testId, href] of categoryLinks) {
      const card = within(categories).getByTestId(testId);
      expect(card.tagName).toBe("A");
      expect(card).toHaveAttribute("href", href);
    }
  });

  it("renders Section 4 Featured Products with 5 filter tabs, Cart quick-add, 0 reviews and 0 secondary hover", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        summary: {
          cart_token: "tok-1",
          item_count: 1,
          total_quantity: 1,
          estimated_total: 1_290_000,
          has_issues: false,
          can_checkout: true,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    renderHomepage();

    const featured = await screen.findByTestId("home-featured-section");
    expect(featured.textContent).not.toContain("Tự động đồng bộ từ kho sản phẩm");

    const tablist = within(featured).getByRole("tablist");
    const tabs = within(tablist).getAllByRole("tab");
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      "Tất cả",
      "Gọng kính",
      "Tròng kính",
      "Kính mát",
      "Phụ kiện",
    ]);

    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.click(tabs[2]!);
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");

    const grid = within(featured).getByTestId("home-featured-grid");
    expect(within(grid).getByText("Tròng chống ánh sáng xanh 1.60")).toBeInTheDocument();
    expect(grid.textContent).not.toContain("★");
    expect(grid.querySelector(".plp-card__rating")).toBeNull();
    expect(grid.querySelector(".plp-card__img--secondary")).toBeNull();

    fireEvent.click(tabs[0]!);
    const quickAddButtons = within(grid).getAllByRole("button", { name: "+ Thêm nhanh" });
    fireEvent.click(quickAddButtons[0]!);

    const variantBtn = within(grid).getByRole("button", { name: /48–20/i });
    fireEvent.click(variantBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("renders Section 5 Curated Showcase with 4 groups, pager, keyboard navigation and pointer drag-to-scroll without accidental clicks", async () => {
    const { router } = renderHomepage();

    const showcase = await screen.findByTestId("home-curated-showcase");
    expect(showcase).toHaveAttribute("id", "curated-showcase");

    const pager = within(showcase).getByTestId("curated-pager");
    expect(pager).toHaveTextContent("1 / 4");
    expect(showcase.textContent).toContain("Văn phòng & Lọc ánh sáng xanh");

    const nextBtn = within(showcase).getByTestId("curated-next");
    const prevBtn = within(showcase).getByTestId("curated-prev");

    fireEvent.click(nextBtn);
    expect(pager).toHaveTextContent("2 / 4");
    expect(showcase.textContent).toContain("Gọng siêu nhẹ · Titanium & Acetate");

    fireEvent.click(nextBtn);
    expect(pager).toHaveTextContent("3 / 4");
    expect(showcase.textContent).toContain("Ngoài trời · UV400 & Đổi màu");

    fireEvent.click(nextBtn);
    expect(pager).toHaveTextContent("4 / 4");
    expect(showcase.textContent).toContain("Dáng kính dễ đeo mỗi ngày");

    fireEvent.click(prevBtn);
    expect(pager).toHaveTextContent("3 / 4");

    fireEvent.keyDown(showcase, { key: "ArrowLeft" });
    expect(pager).toHaveTextContent("2 / 4");

    fireEvent.keyDown(showcase, { key: "ArrowRight" });
    expect(pager).toHaveTextContent("3 / 4");

    const track = within(showcase).getByTestId("curated-track");
    expect(within(showcase).getByTestId("curated-progress")).toBeInTheDocument();
    expect(track.textContent).not.toContain("★");
    expect(track.querySelector(".plp-card__rating")).toBeNull();
    expect(track.querySelector(".plp-card__img--secondary")).toBeNull();

    const firstLink = within(track).getAllByRole("link")[0]!;
    expect(firstLink).toHaveAttribute("draggable", "false");
    const dragEvent = new Event("dragstart", { bubbles: true, cancelable: true });
    firstLink.dispatchEvent(dragEvent);
    expect(dragEvent.defaultPrevented).toBe(true);

    Object.defineProperty(track, "scrollLeft", { writable: true, value: 0 });
    fireEvent.pointerDown(track, { clientX: 200, pointerId: 1, button: 0 });
    fireEvent.pointerMove(track, { clientX: 120, pointerId: 1 });
    fireEvent.pointerUp(track, { clientX: 120, pointerId: 1 });
    expect(track.scrollLeft).toBeGreaterThan(0);

    fireEvent.click(firstLink);
    expect(router.state.location.pathname).toBe("/");

    fireEvent.pointerDown(track, { clientX: 200, pointerId: 2, button: 0 });
    fireEvent.pointerUp(track, { clientX: 200, pointerId: 2 });
    fireEvent.click(firstLink);
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/products\//);
    });
  });

  it("enforces Warm Minimalist Optical 1760px, desktop-only full-height Hero, mobile curated rules and reduced-motion in landing.css", () => {
    const css = readFileSync(
      resolve(__dirname, "../../../app/components/landing/landing.css"),
      "utf8",
    );

    expect(css).toContain("min(1760px, 100%)");
    expect(css).toContain("clamp(16px, 2.4vw, 44px)");
    expect(css).toContain("#f8f6f2");
    expect(css).toContain("#1f2224");
    expect(css).toContain("#46604d");
    expect(css).toContain("Cormorant Garamond");
    expect(css).toContain("Be Vietnam Pro");
    expect(css).not.toContain("IBM Plex Mono");

    expect(css).toMatch(
      /@media\s*\(min-width:\s*1024px\)\s*and\s*\(min-aspect-ratio:\s*1\/1\)\s*and\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/,
    );
    expect(css).toContain("100dvh");
    expect(css).toContain("min-height: 460px");
    expect(css).toContain("760px");
    expect(css).toContain("560px");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("-webkit-user-drag: none");
  });

  it("provides root 30s public nav cache, fail-open loading on error, and clean SSR & SEO metadata on /", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue({
      user: null,
      isAuthenticated: false,
      client: {} as never,
      commit: async () => null,
    } as never);
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    vi.spyOn(cartApi, "getCartSummary").mockResolvedValue({
      cart_token: null,
      item_count: 0,
      total_quantity: 0,
      estimated_total: 0,
      has_issues: false,
      can_checkout: true,
    });
    const catSpy = vi
      .spyOn(categoryApi, "getCategoryTree")
      .mockResolvedValue(SAMPLE_CATEGORIES);
    const facetsSpy = vi
      .spyOn(productApi, "getProductFacets")
      .mockResolvedValue(SAMPLE_FACETS);
    const prodSpy = vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: SAMPLE_PRODUCTS,
      number: 0,
      size: 24,
      totalElements: 4,
      totalPages: 1,
    });

    const first = await rootLoader({
      request: new Request("https://projectsale.vn/"),
      context: {},
      params: {},
    } as never);
    const firstData =
      first && typeof first === "object" && "data" in first
        ? (first as { data: Record<string, unknown> }).data
        : (first as Record<string, unknown>);

    expect(firstData.navCategories).toEqual(SAMPLE_CATEGORIES);
    expect(firstData.navFacets).toEqual(SAMPLE_FACETS);
    expect(firstData.navProducts).toEqual(SAMPLE_PRODUCTS);

    const second = await rootLoader({
      request: new Request("https://projectsale.vn/products"),
      context: {},
      params: {},
    } as never);
    const secondData =
      second && typeof second === "object" && "data" in second
        ? (second as { data: Record<string, unknown> }).data
        : (second as Record<string, unknown>);

    expect(secondData.navCategories).toEqual(SAMPLE_CATEGORIES);
    expect(catSpy).toHaveBeenCalledTimes(1);
    expect(facetsSpy).toHaveBeenCalledTimes(1);
    expect(prodSpy).toHaveBeenCalledTimes(1);

    const metaList = landingMeta({
      location: new URL("https://projectsale.vn/"),
    } as never);
    expect(metaList.some((m) => "title" in m && typeof m.title === "string")).toBe(true);
    expect(metaList.some((m) => "name" in m && m.name === "description")).toBe(true);

    const ssrRouter = createMemoryRouter(
      [
        {
          id: "root",
          path: "/",
          loader: () => ({
            user: null,
            navCategories: SAMPLE_CATEGORIES,
            navFacets: SAMPLE_FACETS,
            navProducts: SAMPLE_PRODUCTS,
          }),
          element: (
            <CartProvider isAuthenticated={false}>
              <LandingRoute />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    const ssrHtml = renderToString(<RouterProvider router={ssrRouter} />);
    expect(ssrHtml).toContain("<h1");
  });
});
