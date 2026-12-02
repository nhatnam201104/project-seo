import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import { buildCuratedShowcaseGroups } from "~/components/landing/curated-showcase";
import { LandingPage } from "~/components/landing/LandingPage";
import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import * as productApi from "~/features/admin-products/api/product.api";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import { CartProvider } from "~/features/cart/context/CartProvider";
import * as authServer from "~/lib/auth.server";
import * as httpServer from "~/lib/http.server";
import {
  loadStorefrontCatalogSnapshot,
  resetStorefrontNavCache,
} from "~/lib/storefront-nav.server";
import { loader as rootLoader } from "~/root";
import routes from "~/routes";
import {
  links as landingLinks,
  loader as landingLoader,
  meta as landingMeta,
} from "~/routes/landing";

function makeCategory(slug: string, name: string): CategoryTreeNode {
  return {
    id: `cat-${slug}`,
    name,
    slug,
    parent_id: null,
    path: `/${slug}/`,
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: null,
    updated_at: null,
    children: [],
  };
}

function makeProduct(
  index: number,
  options: {
    name?: string;
    categorySlug?: string;
    material?: string;
    lensOption?: string;
    status?: "ACTIVE" | "INACTIVE";
  } = {},
): ProductListItem {
  const categorySlug = options.categorySlug ?? "gong-kinh";
  return {
    id: `prod-${index}`,
    slug: `san-pham-${index}`,
    name: options.name ?? `Kính quang học mẫu ${index}`,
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
        id: `var-${index}-1`,
        sku: `SKU-${index}-1`,
        color: "Đen hổ phách",
        size: "48□20",
        material: options.material ?? "Acetate",
        lens_option: options.lensOption ?? "Chỉ gọng",
        price: 1_290_000,
        in_stock: true,
      },
    ],
    min_price: 1_290_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 4.9,
    review_count: 88,
    in_stock: true,
    variant_count: 1,
    status: options.status ?? "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: `cat-${categorySlug}`, name: categorySlug, slug: categorySlug },
    created_at: null,
    updated_at: null,
  };
}

const SAMPLE_PRODUCTS: ProductListItem[] = [
  makeProduct(1, { name: "Kính lọc ánh sáng xanh Pro", categorySlug: "gong-kinh", lensOption: "Lọc ánh sáng xanh" }),
  makeProduct(2, { name: "Gọng Titanium siêu nhẹ", categorySlug: "gong-kinh", material: "Titanium" }),
  makeProduct(3, { name: "Kính mát Polarized ngoài trời", categorySlug: "kinh-mat", lensOption: "UV400 Polarized" }),
  makeProduct(4, { name: "Tròng chống ánh sáng xanh 1.67", categorySlug: "trong-kinh", lensOption: "Tròng chống blue-light" }),
  makeProduct(5, { name: "Khăn lau kính nano", categorySlug: "phu-kien-mat-kinh", material: "Microfiber" }),
  makeProduct(6, { name: "Kính ẩn không được hiển thị", categorySlug: "gong-kinh", status: "INACTIVE" }),
];

const SAMPLE_CATEGORIES: CategoryTreeNode[] = [
  makeCategory("gong-kinh", "Gọng kính"),
  makeCategory("trong-kinh", "Tròng kính"),
  makeCategory("kinh-mat", "Kính mát"),
  makeCategory("phu-kien-mat-kinh", "Phụ kiện"),
];

class MockPointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;

  constructor(type: string, params: PointerEventInit = {}) {
    super(type, params);
    this.pointerId = params.pointerId ?? 0;
    this.pointerType = params.pointerType ?? "";
  }
}

let hadPointerEvent = false;
let savedPointerEvent: typeof PointerEvent | undefined;

beforeEach(() => {
  hadPointerEvent = "PointerEvent" in window;
  savedPointerEvent = window.PointerEvent;
  if (typeof window.PointerEvent === "undefined") {
    Object.defineProperty(window, "PointerEvent", {
      configurable: true,
      writable: true,
      value: MockPointerEvent,
    });
  }
  vi.restoreAllMocks();
  resetStorefrontNavCache();
  vi.spyOn(authServer, "getAuth").mockResolvedValue({
    user: null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null,
  } as never);
});

afterEach(() => {
  cleanup();
  if (!hadPointerEvent) {
    delete (window as { PointerEvent?: typeof PointerEvent }).PointerEvent;
  } else {
    Object.defineProperty(window, "PointerEvent", {
      configurable: true,
      writable: true,
      value: savedPointerEvent,
    });
  }
});

describe("storefront-nav.server snapshot and caching", () => {
  it("loads catalog snapshot in parallel, stays fail-open per request, caches for 30s only when all succeed, and never caches failures", async () => {
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    const catSpy = vi.spyOn(categoryApi, "getCategoryTree").mockResolvedValue(SAMPLE_CATEGORIES);
    const facetSpy = vi.spyOn(productApi, "getProductFacets").mockResolvedValue(EMPTY_PRODUCT_FACETS);
    const listSpy = vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: SAMPLE_PRODUCTS.slice(0, 2),
      number: 0,
      size: 48,
      totalElements: 2,
      totalPages: 1,
    });

    const snap1 = await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(snap1.navCategories).toHaveLength(4);
    expect(snap1.navProducts).toHaveLength(2);
    expect(listSpy).toHaveBeenCalledWith(
      expect.anything(),
      { page: 0, size: 48, sort: "createdAt,desc" },
      expect.any(AbortSignal),
    );

    const snap2 = await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(snap2.navProducts).toHaveLength(2);
    expect(catSpy).toHaveBeenCalledTimes(1);
    expect(facetSpy).toHaveBeenCalledTimes(1);
    expect(listSpy).toHaveBeenCalledTimes(1);

    resetStorefrontNavCache();
    catSpy.mockRejectedValueOnce(new Error("CAT_DOWN"));
    facetSpy.mockResolvedValueOnce(EMPTY_PRODUCT_FACETS);
    listSpy.mockResolvedValueOnce({
      content: [SAMPLE_PRODUCTS[0]!],
      number: 0,
      size: 48,
      totalElements: 1,
      totalPages: 1,
    });

    const partial = await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(partial.navCategories).toEqual([]);
    expect(partial.navProducts).toHaveLength(1);

    catSpy.mockResolvedValueOnce(SAMPLE_CATEGORIES);
    const recovered = await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(recovered.navCategories).toHaveLength(4);
    expect(catSpy).toHaveBeenCalledTimes(3);
  });
});

describe("landing route loader, meta, links and client-layout integration", () => {
  it("places landing index route inside client-layout and exposes SEO meta & hero preload links", async () => {
    const routeTree = routes as Array<{
      file?: string;
      children?: Array<{ file?: string }>;
    }>;
    const clientLayout = routeTree.find(
      (entry) => entry.file === "layouts/client-layout.tsx",
    );
    expect(
      clientLayout?.children?.some((child) => child.file === "routes/landing.tsx"),
    ).toBe(true);

    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    vi.spyOn(categoryApi, "getCategoryTree").mockResolvedValue(SAMPLE_CATEGORIES);
    vi.spyOn(productApi, "getProductFacets").mockResolvedValue({
      ...EMPTY_PRODUCT_FACETS,
      lens_options: [{ value: "Lọc ánh sáng xanh", count: 4 }],
    });
    vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: SAMPLE_PRODUCTS,
      number: 0,
      size: 48,
      totalElements: SAMPLE_PRODUCTS.length,
      totalPages: 1,
    });
    const savedSpy = vi.spyOn(cartApi, "getSavedItems").mockResolvedValue([]);

    const rootLoaded = (await rootLoader({
      request: new Request("https://projectsale.vn/"),
      context: {},
      params: {},
    } as never)) as {
      data: {
        navCategories: CategoryTreeNode[];
        navFacets: { lens_options: Array<{ value: string; count: number }> };
        navProducts: ProductListItem[];
      };
    };
    expect(rootLoaded.data.navCategories).toHaveLength(4);
    expect(rootLoaded.data.navFacets.lens_options).toEqual([
      { value: "Lọc ánh sáng xanh", count: 4 },
    ]);
    expect(rootLoaded.data.navProducts.length).toBeGreaterThan(0);

    const adminRootLoaded = (await rootLoader({
      request: new Request("https://projectsale.vn/admin/products"),
      context: {},
      params: {},
    } as never)) as {
      data: {
        navCategories: CategoryTreeNode[];
        navFacets: { lens_options: Array<{ value: string; count: number }> };
        navProducts: ProductListItem[];
      };
    };
    expect(adminRootLoaded.data.navCategories).toEqual([]);
    expect(adminRootLoaded.data.navFacets.lens_options).toEqual([]);
    expect(adminRootLoaded.data.navProducts).toEqual([]);

    const loaded = (await landingLoader({
      request: new Request("https://projectsale.vn/"),
      context: {},
      params: {},
    } as never)) as {
      origin: string;
      categories: CategoryTreeNode[];
      products: ProductListItem[];
      savedItems: unknown;
    };

    expect(savedSpy).not.toHaveBeenCalled();
    expect(loaded.categories).toHaveLength(4);
    expect(loaded.products.length).toBeGreaterThan(0);
    expect(loaded.savedItems).toBeNull();

    const metaTags = landingMeta({
      loaderData: { origin: "https://projectsale.vn" },
    } as never);
    expect(metaTags).toContainEqual({
      title: "ProjectSale — Mắt kính chính hãng, thiết kế tối giản & giá minh bạch",
    });
    expect(metaTags).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/",
    });
    expect(metaTags).toContainEqual({
      property: "og:type",
      content: "website",
    });
    expect(metaTags).toContainEqual({
      property: "og:url",
      content: "https://projectsale.vn/",
    });
    const descTag = metaTags.find(
      (item): item is { name: string; content: string } =>
        "name" in item && item.name === "description",
    );
    expect(descTag?.content.length).toBeGreaterThanOrEqual(80);

    const linkTags = landingLinks();
    expect(linkTags).toContainEqual(
      expect.objectContaining({
        rel: "preload",
        as: "image",
        href: "/landing/hero-1600.webp",
        fetchPriority: "high",
      }),
    );
    expect(linkTags).toContainEqual(
      expect.objectContaining({
        rel: "preload",
        as: "image",
        href: "/landing/hero-800.webp",
        fetchPriority: "high",
      }),
    );
  });
});

describe("curated showcase helper", () => {
  it("builds 4 fixed Curated Showcase groups, caps each at 8 active products, and falls back to 6 when unmatched", () => {
    const groups = buildCuratedShowcaseGroups(SAMPLE_PRODUCTS);
    expect(groups.map((g) => g.id)).toEqual([
      "office-blue-light",
      "ultralight-frames",
      "outdoor-uv-photochromic",
      "everyday-shapes",
    ]);
    expect(groups[0]!.ctaHref).toContain("/products?lensOption=");
    expect(groups[1]!.ctaHref).toBe("/products?material=Titanium,Beta-Titanium,Acetate");
    expect(groups[2]!.ctaHref).toBe("/products?category=kinh-mat");
    expect(groups[3]!.ctaHref).toBe("/categories/gong-kinh");

    const manyActive = Array.from({ length: 12 }, (_, idx) =>
      makeProduct(100 + idx, { categorySlug: "gong-kinh", material: "Acetate" }),
    );
    const largeGroups = buildCuratedShowcaseGroups(manyActive);
    for (const group of largeGroups) {
      expect(group.products.length).toBeLessThanOrEqual(8);
      expect(group.products.every((item) => item.status === "ACTIVE")).toBe(true);
    }

    const unmatched = Array.from({ length: 9 }, (_, idx) =>
      makeProduct(200 + idx, { categorySlug: "phu-kien-mat-kinh", material: "Microfiber" }),
    );
    const fallbackGroups = buildCuratedShowcaseGroups(unmatched);
    expect(fallbackGroups[0]!.products).toHaveLength(6);
  });
});

function ProductRouteProbe() {
  const location = useLocation();
  return <p data-testid="test-route-path">{location.pathname}</p>;
}

describe("LandingPage 5-section Warm Minimalist Optical rendering & interactions", () => {
  it("renders SSR with single h1, 5 sections, Tất cả tab active immediately without useEffect flicker, and zero stars", () => {
    const html = renderToString(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <LandingPage categories={SAMPLE_CATEGORIES} products={SAMPLE_PRODUCTS} />
        </CartProvider>
      </MemoryRouter>,
    );

    expect(html).toContain('data-testid="home-hero-section"');
    expect(html).toContain('data-testid="home-services-section"');
    expect(html).toContain('data-testid="home-categories-section"');
    expect(html).toContain('data-testid="home-featured-section"');
    expect(html).toContain('data-testid="home-curated-showcase"');
    expect(html).toContain('id="curated-showcase"');
    expect(html).not.toContain("★");
    expect(html).not.toContain("Chưa có đánh giá");
    expect(html).not.toContain("Mỗi sản phẩm tại ProjectSale đều đi kèm");
    expect(html).not.toContain("Tự động đồng bộ từ kho sản phẩm");

    const h1Count = (html.match(/<h1\b/g) ?? []).length;
    expect(h1Count).toBe(1);
  });

  it("wires Hero, 4 Services, 4 Categories, Featured Tabs + Cart Quick Add, and Curated Showcase pager/pills/drag-guard", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        summary: {
          cart_token: "guest-home-tok",
          item_count: 1,
          total_quantity: 1,
          estimated_total: 1_290_000,
          has_issues: false,
          can_checkout: true,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <Routes>
            <Route
              path="/"
              element={
                <LandingPage categories={SAMPLE_CATEGORIES} products={SAMPLE_PRODUCTS} />
              }
            />
            <Route path="/products/:slug" element={<ProductRouteProbe />} />
          </Routes>
          <StorefrontFooter categories={SAMPLE_CATEGORIES} />
        </CartProvider>
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const heroMainImg = within(screen.getByTestId("home-hero-main")).getByRole("img");
    expect(heroMainImg).toHaveAttribute("loading", "eager");
    expect(heroMainImg).toHaveAttribute("fetchpriority", "high");
    expect(within(screen.getByTestId("home-hero-sub-1")).getByRole("img")).toHaveAttribute(
      "loading",
      "lazy",
    );
    expect(within(screen.getByTestId("home-hero-sub-2")).getByRole("img")).toHaveAttribute(
      "loading",
      "lazy",
    );

    expect(screen.getByTestId("home-service-card-tu-van")).toHaveAttribute(
      "href",
      "/policies/tu-van-chon-kinh",
    );
    expect(screen.getByTestId("home-service-card-do-mat")).toHaveAttribute(
      "href",
      "/policies/do-mat-mien-phi",
    );
    expect(screen.getByTestId("home-service-card-xuat-xu")).toHaveAttribute(
      "href",
      "/policies/minh-bach-xuat-xu",
    );
    expect(screen.getByTestId("home-service-card-tan-tam")).toHaveAttribute(
      "href",
      "/policies/dich-vu-tan-tam",
    );

    expect(screen.getByTestId("home-category-card-gong-kinh")).toHaveAttribute(
      "href",
      "/categories/gong-kinh",
    );
    expect(screen.getByTestId("home-category-card-trong-kinh")).toHaveAttribute(
      "href",
      "/categories/trong-kinh",
    );
    expect(screen.getByTestId("home-category-card-kinh-mat")).toHaveAttribute(
      "href",
      "/categories/kinh-mat",
    );
    expect(screen.getByTestId("home-category-card-phu-kien-mat-kinh")).toHaveAttribute(
      "href",
      "/categories/phu-kien-mat-kinh",
    );

    const tabList = screen.getByTestId("home-featured-tabs");
    expect(within(tabList).getAllByRole("tab")).toHaveLength(5);
    expect(within(tabList).getByRole("tab", { name: "Tất cả" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    const grid = screen.getByTestId("home-featured-grid");
    expect(within(grid).queryByText("Kính ẩn không được hiển thị")).not.toBeInTheDocument();

    fireEvent.click(within(tabList).getByRole("tab", { name: "Tròng kính" }));
    expect(within(tabList).getByRole("tab", { name: "Tròng kính" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(grid).getByText("Tròng chống ánh sáng xanh 1.67")).toBeInTheDocument();

    fireEvent.click(within(tabList).getByRole("tab", { name: "Tất cả" }));
    const firstQuickAdd = within(grid).getAllByRole("button", { name: "+ Thêm nhanh" })[0]!;
    fireEvent.click(firstQuickAdd);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const pager = screen.getByTestId("curated-pager");
    expect(pager).toHaveTextContent("1 / 4");
    fireEvent.click(screen.getByTestId("curated-prev-btn"));
    expect(pager).toHaveTextContent("4 / 4");
    fireEvent.click(screen.getByTestId("curated-next-btn"));
    expect(pager).toHaveTextContent("1 / 4");

    const pills = screen.getByTestId("curated-group-pills");
    expect(within(pills).getAllByRole("button")).toHaveLength(4);
    expect(screen.getByTestId("curated-progress-bar")).toBeInTheDocument();

    const track = screen.getByTestId("curated-carousel-track");
    track.scrollBy = vi.fn();
    fireEvent.keyDown(track, { key: "ArrowRight" });
    fireEvent.keyDown(track, { key: "ArrowLeft" });
    expect(track.scrollBy).toHaveBeenCalledTimes(2);

    expect(screen.getByRole("link", { name: /Về ProjectSale/ })).toHaveAttribute(
      "href",
      "/#curated-showcase",
    );

    fireEvent.pointerDown(track, { pointerId: 1, pointerType: "mouse", button: 0, clientX: 100 });
    fireEvent.pointerMove(track, { pointerId: 1, pointerType: "mouse", clientX: 130 });
    fireEvent.pointerUp(track, { pointerId: 1, pointerType: "mouse", clientX: 130 });
    const trackLink = within(track).getAllByRole("link")[0]!;
    const targetHref = trackLink.getAttribute("href");
    const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
    trackLink.dispatchEvent(clickEvent);
    expect(clickEvent.defaultPrevented).toBe(true);
    expect(screen.queryByTestId("test-route-path")).not.toBeInTheDocument();

    fireEvent.pointerDown(track, { pointerId: 2, pointerType: "mouse", button: 0, clientX: 100 });
    fireEvent.pointerMove(track, { pointerId: 2, pointerType: "mouse", clientX: 103 });
    fireEvent.pointerUp(track, { pointerId: 2, pointerType: "mouse", clientX: 103 });
    fireEvent.click(trackLink);
    expect(screen.getByTestId("test-route-path")).toHaveTextContent(targetHref!);
  });

  it("removes GSAP ScrollTrigger/Lenis/obsolete sections and enforces landing CSS responsive, palette, reduced-motion & 1760px rules", () => {
    const landingTsx = readFileSync(
      resolve(process.cwd(), "app/components/landing/LandingPage.tsx"),
      "utf8",
    );
    const landingRouteTsx = readFileSync(
      resolve(process.cwd(), "app/routes/landing.tsx"),
      "utf8",
    );
    const landingCss = readFileSync(
      resolve(process.cwd(), "app/components/landing/landing.css"),
      "utf8",
    );

    for (const forbidden of [
      "useLenis",
      "GallerySection",
      "ShowcaseSection",
      "useShowcasePreview",
      "StatementSection",
      "ManifestoSection",
      "FinalSection",
      "SigilMorph",
      "SiteHeader",
      "ScrollTrigger",
    ]) {
      expect(landingTsx).not.toContain(forbidden);
      expect(landingRouteTsx).not.toContain(forbidden);
    }

    expect(landingTsx).not.toMatch(/useEffect\s*\(/);
    expect(landingCss).toContain("1760px");
    expect(landingCss).toContain("#f8f6f2");
    expect(landingCss).toContain("#ffffff");
    expect(landingCss).toContain("#fcfbf9");
    expect(landingCss).toContain("#f1ede5");
    expect(landingCss).toContain("#1f2224");
    expect(landingCss).toContain("#46604d");
    expect(landingCss).toContain("24px");
    expect(landingCss).toContain("18px");
    expect(landingCss).toContain("9999px");
    expect(landingCss).not.toContain("1px solid #101010");
    expect(landingCss).toContain("100dvh");
    expect(landingCss).toContain(
      "@media (min-width: 1024px) and (min-aspect-ratio: 1/1) and (hover: hover) and (pointer: fine)",
    );
    expect(landingCss).toContain("@media (max-width: 760px)");
    expect(landingCss).toContain("@media (max-width: 560px)");
    expect(landingCss).toContain("prefers-reduced-motion: reduce");
    expect(landingCss).toContain("touch-action: pan-x pan-y");
    expect(landingCss).toContain("overscroll-behavior-x: contain");
    expect(landingCss).not.toContain("IBM Plex Mono");
    expect(
      existsSync(resolve(process.cwd(), "app/components/landing/ShowcaseSection.tsx")) &&
        landingTsx.includes("ShowcaseSection"),
    ).toBe(false);
  });
});

describe("LandingPage, curated-showcase and storefront-nav edge cases", () => {
  it("renders SSR and client cleanly with omitted, empty, or all-inactive product lists", () => {
    const emptySsrHtml = renderToString(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <LandingPage />
        </CartProvider>
      </MemoryRouter>,
    );
    expect((emptySsrHtml.match(/<h1\b/g) ?? []).length).toBe(1);
    expect(emptySsrHtml).toContain("Chưa có sản phẩm phù hợp trong nhóm này.");

    const inactiveOnly = [
      makeProduct(901, { name: "Gọng ẩn", categorySlug: "gong-kinh", status: "INACTIVE" }),
    ];
    render(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <LandingPage categories={[]} products={inactiveOnly} />
        </CartProvider>
      </MemoryRouter>,
    );

    const grid = screen.getByTestId("home-featured-grid");
    expect(within(grid).queryByText("Gọng ẩn")).not.toBeInTheDocument();
    expect(within(grid).getByRole("link", { name: "Xem toàn bộ sản phẩm" })).toHaveAttribute(
      "href",
      "/products",
    );
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");
    expect(
      within(screen.getByTestId("curated-carousel-track")).queryAllByRole("link"),
    ).toHaveLength(0);
  });

  it("normalizes NFD/mixed-case inputs, ignores missing quick_variants, and excludes INACTIVE items in curated groups", () => {
    const nfdBlueLight: ProductListItem = {
      ...makeProduct(301, {
        name: "Gọng kính thanh lịch",
        categorySlug: "trong-kinh",
        lensOption: "Lo\u0323c a\u0301nh sa\u0301ng xanh",
      }),
    };
    const mixedCaseTitanium: ProductListItem = {
      ...makeProduct(302, {
        name: "Kính gọng TiTanIum",
        categorySlug: "gong-kinh",
        material: "BETA-TITANIUM",
      }),
    };
    const noVariantsOutdoor: ProductListItem = {
      ...makeProduct(303, {
        name: "Kính mát Uv400 ngoài trời",
        categorySlug: "kinh-mat",
      }),
      quick_variants: undefined as unknown as ProductListItem["quick_variants"],
    };
    const inactiveMatch = makeProduct(304, {
      name: "Tròng lọc ánh sáng xanh ẩn",
      categorySlug: "trong-chong-anh-sang-xanh",
      lensOption: "Lọc ánh sáng xanh",
      status: "INACTIVE",
    });

    const groups = buildCuratedShowcaseGroups([
      nfdBlueLight,
      mixedCaseTitanium,
      noVariantsOutdoor,
      inactiveMatch,
    ]);

    expect(groups[0]!.products.map((item) => item.id)).toContain("prod-301");
    expect(groups[0]!.products.map((item) => item.id)).not.toContain("prod-303");
    expect(groups[1]!.products.map((item) => item.id)).toContain("prod-302");
    expect(groups[1]!.products.map((item) => item.id)).not.toContain("prod-303");
    expect(groups[2]!.products.map((item) => item.id)).toContain("prod-303");
    expect(groups[2]!.products.map((item) => item.id)).not.toContain("prod-301");
    for (const group of groups) {
      expect(group.products.some((item) => item.id === "prod-304")).toBe(false);
    }
  });

  it("supports fail-open category slug prefix filtering, skeleton transition lifecycle, and empty tab state", () => {
    const products: ProductListItem[] = [
      makeProduct(401, { name: "Gọng tròn cổ điển", categorySlug: "gong-kinh-tron" }),
      makeProduct(402, { name: "Tròng chống chói", categorySlug: "trong-doi-mau" }),
    ];

    render(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <LandingPage categories={[]} products={products} />
        </CartProvider>
      </MemoryRouter>,
    );

    const tabList = screen.getByTestId("home-featured-tabs");
    const skeleton = screen.getByTestId("home-featured-skeleton");
    expect(skeleton).not.toHaveClass("is-active");

    fireEvent.click(within(tabList).getByRole("tab", { name: "Tất cả" }));
    expect(skeleton).not.toHaveClass("is-active");

    fireEvent.click(within(tabList).getByRole("tab", { name: "Gọng kính" }));
    expect(skeleton).toHaveClass("is-active");
    fireEvent.animationEnd(skeleton);
    expect(skeleton).not.toHaveClass("is-active");

    const grid = screen.getByTestId("home-featured-grid");
    expect(within(grid).getByText("Gọng tròn cổ điển")).toBeInTheDocument();
    expect(within(grid).queryByText("Tròng chống chói")).not.toBeInTheDocument();

    fireEvent.click(within(tabList).getByRole("tab", { name: "Phụ kiện" }));
    expect(
      within(screen.getByTestId("home-featured-grid")).getByText(
        "Chưa có sản phẩm phù hợp trong nhóm này.",
      ),
    ).toBeInTheDocument();
  });

  it("ignores touch and non-primary mouse drags and recovers cleanly after pointercancel", () => {
    const renderLandingRoute = () => {
      render(
        <MemoryRouter initialEntries={["/"]}>
          <CartProvider>
            <Routes>
              <Route
                path="/"
                element={
                  <LandingPage categories={SAMPLE_CATEGORIES} products={SAMPLE_PRODUCTS} />
                }
              />
              <Route path="/products/:slug" element={<ProductRouteProbe />} />
            </Routes>
          </CartProvider>
        </MemoryRouter>,
      );
      const track = screen.getByTestId("curated-carousel-track");
      const trackLink = within(track).getAllByRole("link")[0]!;
      return {
        track,
        trackLink,
        targetHref: trackLink.getAttribute("href")!,
      };
    };

    const touchCase = renderLandingRoute();
    fireEvent.pointerDown(touchCase.track, {
      pointerId: 10,
      pointerType: "touch",
      button: 0,
      clientX: 100,
    });
    expect(touchCase.track).not.toHaveClass("is-dragging");
    fireEvent.pointerMove(touchCase.track, {
      pointerId: 10,
      pointerType: "touch",
      clientX: 20,
    });
    expect(touchCase.track.scrollLeft).toBe(0);
    fireEvent.pointerUp(touchCase.track, {
      pointerId: 10,
      pointerType: "touch",
      clientX: 20,
    });
    fireEvent.click(touchCase.trackLink);
    expect(screen.getByTestId("test-route-path")).toHaveTextContent(touchCase.targetHref);

    cleanup();

    const secondaryMouseCase = renderLandingRoute();
    fireEvent.pointerDown(secondaryMouseCase.track, {
      pointerId: 11,
      pointerType: "mouse",
      button: 2,
      clientX: 100,
    });
    expect(secondaryMouseCase.track).not.toHaveClass("is-dragging");
    fireEvent.pointerMove(secondaryMouseCase.track, {
      pointerId: 11,
      pointerType: "mouse",
      clientX: 20,
    });
    expect(secondaryMouseCase.track.scrollLeft).toBe(0);
    fireEvent.pointerUp(secondaryMouseCase.track, {
      pointerId: 11,
      pointerType: "mouse",
      clientX: 20,
    });
    fireEvent.click(secondaryMouseCase.trackLink);
    expect(screen.getByTestId("test-route-path")).toHaveTextContent(
      secondaryMouseCase.targetHref,
    );

    cleanup();

    const cancelCase = renderLandingRoute();
    fireEvent.pointerDown(cancelCase.track, {
      pointerId: 12,
      pointerType: "mouse",
      button: 0,
      clientX: 100,
    });
    expect(cancelCase.track).toHaveClass("is-dragging");
    fireEvent.pointerMove(cancelCase.track, {
      pointerId: 12,
      pointerType: "mouse",
      clientX: 20,
    });
    expect(cancelCase.track.scrollLeft).toBe(80);
    fireEvent.pointerCancel(cancelCase.track, {
      pointerId: 12,
      pointerType: "mouse",
      clientX: 20,
    });
    expect(cancelCase.track).not.toHaveClass("is-dragging");
    fireEvent.pointerMove(cancelCase.track, {
      pointerId: 12,
      pointerType: "mouse",
      clientX: -40,
    });
    expect(cancelCase.track.scrollLeft).toBe(80);
    fireEvent.pointerDown(cancelCase.track, {
      pointerId: 13,
      pointerType: "mouse",
      button: 0,
      clientX: 100,
    });
    fireEvent.pointerUp(cancelCase.track, {
      pointerId: 13,
      pointerType: "mouse",
      clientX: 100,
    });
    fireEvent.click(cancelCase.trackLink);
    expect(screen.getByTestId("test-route-path")).toHaveTextContent(cancelCase.targetHref);
  });

  it("expires public nav cache after 30s, survives facet timeout, and fails open for authenticated savedItems error", async () => {
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    const catSpy = vi.spyOn(categoryApi, "getCategoryTree").mockResolvedValue(SAMPLE_CATEGORIES);
    const facetSpy = vi
      .spyOn(productApi, "getProductFacets")
      .mockResolvedValue(EMPTY_PRODUCT_FACETS);
    const listSpy = vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: SAMPLE_PRODUCTS.slice(0, 2),
      number: 0,
      size: 48,
      totalElements: 2,
      totalPages: 1,
    });
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );

    nowSpy.mockReturnValue(1_029_999);
    await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(catSpy).toHaveBeenCalledTimes(1);
    expect(listSpy).toHaveBeenCalledTimes(1);

    nowSpy.mockReturnValue(1_030_001);
    await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(catSpy).toHaveBeenCalledTimes(2);
    expect(listSpy).toHaveBeenCalledTimes(2);

    resetStorefrontNavCache();
    facetSpy.mockRejectedValueOnce(new DOMException("Aborted", "TimeoutError"));
    const timedOutSnapshot = await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(timedOutSnapshot.navFacets).toEqual(EMPTY_PRODUCT_FACETS);
    expect(timedOutSnapshot.navCategories).toHaveLength(4);
    expect(timedOutSnapshot.navProducts).toHaveLength(2);

    await loadStorefrontCatalogSnapshot(
      new Request("https://projectsale.vn/"),
      {},
      { forceCache: true },
    );
    expect(facetSpy).toHaveBeenCalledTimes(4);

    const commitSpy = vi.fn().mockResolvedValue("session=rotated; Path=/");
    vi.spyOn(authServer, "getAuth").mockResolvedValue({
      user: {
        id: "u-1",
        email: "khach@projectsale.vn",
        full_name: "An",
        phone: null,
        role: "USER",
      },
      isAuthenticated: true,
      client: {} as never,
      commit: commitSpy,
    } as never);
    vi.spyOn(cartApi, "getSavedItems").mockRejectedValueOnce(new Error("SAVED_TIMEOUT"));

    const authedLoaded = (await landingLoader({
      request: new Request("https://projectsale.vn/"),
      context: {},
      params: {},
    } as never)) as {
      data: { savedItems: unknown[] };
    };
    expect(authedLoaded.data.savedItems).toEqual([]);
    expect(commitSpy).toHaveBeenCalledTimes(1);
  });
});
