import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider, useLoaderData, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const brandApi = vi.hoisted(() => ({
  listBrands: vi.fn(),
  getBrandBySlug: vi.fn(),
}));

const productApi = vi.hoisted(() => ({
  listProducts: vi.fn(),
}));

const createPublicServerApiMock = vi.hoisted(() => vi.fn(() => ({})));

vi.mock("~/features/admin-brands/api/brand.api", () => brandApi);
vi.mock("~/features/admin-products/api/product.api", () => productApi);
vi.mock("~/lib/http.server", () => ({
  createPublicServerApi: createPublicServerApiMock,
}));

import { Toaster } from "~/components/store/Toaster";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { MiniCartDrawer } from "~/features/cart/components/MiniCartDrawer";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandDetailJsonLd,
  buildBrandListJsonLd,
  serializeJsonLd,
} from "~/features/storefront-brands/lib/brand-json-ld";
import {
  buildBrandDetailMeta,
  buildBrandListMeta,
  parseStorefrontBrandQuery,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import { loader as brandsLoader } from "~/routes/brands";
import {
  loader as brandDetailLoader,
  meta as brandDetailMeta,
} from "~/routes/brands.$slug";
import { useNotificationStore } from "~/stores/notification.store";

function makeBrand(overrides: Partial<BrandItem> = {}): BrandItem {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    name: "Atelier Mira",
    slug: "atelier-mira",
    logo_url: "/landing/panel-shell-800.webp",
    info: "Gọng kính thủ công Nhật Bản.",
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: "2026-11-30T10:15:00Z",
    updated_at: "2026-11-30T11:20:00Z",
    category_lines: [{ slug: "gong-kinh", name: "Gọng kính" }],
    preview_products: [],
    ...overrides,
  };
}

function makeProduct(overrides: Partial<ProductListItem> = {}): ProductListItem {
  return {
    id: "11111111-1111-4111-8111-000000000001",
    slug: "gong-kinh-tron-acetate-titanium",
    name: "Gọng kính tròn Acetate – Titanium",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: null,
    color_swatches: [
      {
        color: "Đen",
        image_url: "/landing/panel-shell-800.webp",
        in_stock: true,
      },
    ],
    quick_variants: [
      {
        id: "var-single",
        sku: "SKU-SINGLE",
        color: "Đen",
        size: "48□20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        price: 1290000,
        in_stock: true,
      },
    ],
    min_price: 1290000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.9,
    review_count: 8,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: {
      id: "550e8400-e29b-41d4-a716-446655440000",
      name: "Atelier Mira",
      slug: "atelier-mira",
    },
    category: {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000011",
      name: "Gọng kính",
      slug: "gong-kinh",
    },
    created_at: "2026-11-20T12:00:00Z",
    updated_at: "2026-11-20T12:00:00Z",
    ...overrides,
  };
}

function BrandsLoaderHarness() {
  const data = useLoaderData<typeof brandsLoader>();
  return (
    <StorefrontBrandDirectory
      pageData={data.pageData}
      query={data.query}
      loadError={data.loadError}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  useNotificationStore.getState().clear();
});

describe("storefront-brands query, proxy origin, SEO & JSON-LD edge cases", () => {
  it("clamps negative/zero/over-limit query params, caps q & category lengths, and validates forwarded origin", () => {
    const longQ = "x".repeat(135);
    const longCat = "y".repeat(170);
    const parsed = parseStorefrontBrandQuery(
      new URL(
        `https://projectsale.vn/brands?q=${longQ}&category=${longCat}&sort=%20productCount,desc%20&page=-4&size=0`,
      ),
    );
    expect(parsed.q).toHaveLength(120);
    expect(parsed.category).toHaveLength(150);
    expect(parsed.sort).toBe("productCount,desc");
    expect(parsed.page).toBe(1);
    expect(parsed.apiPage).toBe(0);
    expect(parsed.size).toBe(12);

    const invalidSortAndOverSize = parseStorefrontBrandQuery(
      new URL("https://projectsale.vn/brands?sort=productCount,asc&page=0&size=49"),
    );
    expect(invalidSortAndOverSize.sort).toBe("name,asc");
    expect(invalidSortAndOverSize.page).toBe(1);
    expect(invalidSortAndOverSize.size).toBe(12);

    const proxiedReq = new Request("http://internal:3000/brands", {
      headers: {
        "X-Forwarded-Host": "shop.projectsale.vn, edge-proxy.internal",
        "X-Forwarded-Proto": "https, http",
      },
    });
    expect(resolveRequestOrigin(proxiedReq)).toBe("https://shop.projectsale.vn");

    const unsafeProtoReq = new Request("https://projectsale.vn/brands", {
      headers: {
        "X-Forwarded-Host": "evil.example",
        "X-Forwarded-Proto": "javascript",
      },
    });
    expect(resolveRequestOrigin(unsafeProtoReq)).toBe("https://projectsale.vn");
  });

  it("handles paged search meta, truncated detail description, unsafe logo URLs, and empty JSON-LD", () => {
    const pagedSearchMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "Mira",
      category: "",
      sort: "name,asc",
      page: 2,
    });
    expect(pagedSearchMeta).toContainEqual({
      title: 'Tìm "Mira" — Trang 2 — Thương hiệu — ProjectSale',
    });
    expect(pagedSearchMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands",
    });
    expect(pagedSearchMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    const sortedPagedMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
      category: "",
      sort: "productCount,desc",
      page: 2,
    });
    expect(sortedPagedMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands?page=2",
    });
    expect(sortedPagedMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    const longWhitespaceInfo = `Gọng   kính ${"rất bền ".repeat(30)}chính hãng`;
    const unsafeLogoDetailMeta = buildBrandDetailMeta({
      origin: "https://projectsale.vn",
      brand: makeBrand({
        logo_url: "javascript:alert(1)",
        info: longWhitespaceInfo,
        meta_title: "   ",
        meta_description: null,
      }),
    });
    const descDescriptor = unsafeLogoDetailMeta.find(
      (d) => "name" in d && d.name === "description",
    ) as { name: string; content: string };
    expect(descDescriptor.content.length).toBeLessThanOrEqual(160);
    expect(descDescriptor.content.endsWith("…")).toBe(true);
    expect(descDescriptor.content).not.toContain("   ");
    expect(
      unsafeLogoDetailMeta.some((d) => "property" in d && d.property === "og:image"),
    ).toBe(false);

    const emptyListJsonLd = buildBrandListJsonLd({
      origin: "https://projectsale.vn",
      brands: [],
    });
    const serializedEmpty = serializeJsonLd(emptyListJsonLd);
    expect(serializedEmpty).toContain('"itemListElement":[]');
    expect(serializedEmpty).not.toContain("aggregateRating");

    const unsafeBrandJsonLd = buildBrandDetailJsonLd({
      origin: "https://projectsale.vn",
      brand: makeBrand({
        logo_url: "javascript:alert(1)",
        info: null,
        meta_description: null,
      }),
    });
    const serializedUnsafeBrand = serializeJsonLd(unsafeBrandJsonLd);
    expect(serializedUnsafeBrand).not.toContain("javascript:alert");
    expect(serializedUnsafeBrand).not.toContain('"logo"');
    expect(serializedUnsafeBrand).not.toContain("null");
    expect(serializedUnsafeBrand).not.toContain("aggregateRating");
  });
});

function StatefulDirectoryHarness() {
  const location = useLocation();
  const query = parseStorefrontBrandQuery(
    new URL(`http://localhost${location.pathname}${location.search}`),
  );
  return (
    <StorefrontBrandDirectory
      pageData={{
        content: [makeBrand()],
        totalElements: 24,
        totalPages: 2,
        number: query.apiPage,
        size: query.size,
      }}
      query={query}
      loadError={null}
    />
  );
}

describe("StorefrontBrandDirectory debounce cancellation, toggle, recovery & visual boundaries", () => {
  it("cancels pending 300ms debounce on Enter submit, category toggle, sort change, and unmount", async () => {
    vi.useFakeTimers();
    const router = createMemoryRouter(
      [
        {
          path: "/brands",
          element: <StatefulDirectoryHarness />,
        },
      ],
      { initialEntries: ["/brands?category=kinh-mat"] },
    );

    const { unmount } = render(<RouterProvider router={router} />);

    const searchInput = screen.getByTestId("brand-search-input");
    fireEvent.change(searchInput, { target: { value: "veloce" } });
    fireEvent.submit(screen.getByRole("search", { name: "Tìm kiếm thương hiệu" }));
    expect(router.state.location.search).toBe("?q=veloce&category=kinh-mat");

    fireEvent.click(screen.getByRole("link", { name: "Trang sau →" }));
    expect(router.state.location.search).toBe("?q=veloce&category=kinh-mat&page=2");

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(router.state.location.search).toBe("?q=veloce&category=kinh-mat&page=2");

    fireEvent.change(searchInput, { target: { value: "kuro" } });
    fireEvent.change(screen.getByTestId("brand-sort-select"), {
      target: { value: "productCount,desc" },
    });
    expect(router.state.location.search).toContain("q=kuro");
    expect(router.state.location.search).toContain("sort=productCount%2Cdesc");

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(router.state.location.search).toContain("q=kuro");
    expect(router.state.location.search).toContain("sort=productCount%2Cdesc");
    expect(router.state.location.search).toContain("category=kinh-mat");

    fireEvent.change(searchInput, { target: { value: "solis" } });
    fireEvent.click(screen.getByTestId("brand-category-pill-gong-kinh"));
    expect(router.state.location.search).toContain("category=gong-kinh");
    expect(router.state.location.search).toContain("q=solis");

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(router.state.location.search).toContain("category=gong-kinh");
    expect(router.state.location.search).toContain("q=solis");
    expect(router.state.location.search).toContain("sort=productCount%2Cdesc");

    fireEvent.click(screen.getByTestId("brand-category-pill-gong-kinh"));
    expect(router.state.location.search).not.toContain("category=");

    fireEvent.click(screen.getByTestId("brand-category-pill-kinh-mat"));
    expect(router.state.location.search).toContain("category=kinh-mat");

    fireEvent.change(searchInput, { target: { value: "lumiere" } });
    fireEvent.click(screen.getByTestId("brand-category-pill-all"));
    expect(router.state.location.search).not.toContain("category=");
    expect(router.state.location.search).toContain("q=lumiere");

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(router.state.location.search).not.toContain("category=");
    expect(router.state.location.search).toContain("q=lumiere");

    fireEvent.change(searchInput, { target: { value: "pending-clear" } });
    fireEvent.click(screen.getByTestId("brand-search-clear"));
    expect(router.state.location.search).not.toContain("q=");

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(router.state.location.search).not.toContain("q=");

    fireEvent.change(searchInput, { target: { value: "temp" } });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(router.state.location.search).toContain("q=temp");

    fireEvent.change(searchInput, { target: { value: "   " } });
    expect(screen.getByTestId("brand-search-clear")).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(router.state.location.search).not.toContain("q=");

    fireEvent.change(searchInput, { target: { value: "unmount-pending" } });
    unmount();
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(router.state.location.search).not.toContain("unmount-pending");
  });

  it("recovers from error state on Retry click and hides clear-filters button when catalog is empty without filters", async () => {
    brandApi.listBrands
      .mockRejectedValueOnce(new Error("Upstream timeout"))
      .mockResolvedValueOnce({
        content: [makeBrand()],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 12,
      });

    const recoveryRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          loader: brandsLoader,
          element: <BrandsLoaderHarness />,
        },
      ],
      { initialEntries: ["/brands"] },
    );

    render(<RouterProvider router={recoveryRouter} />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Hệ thống đang bận");

    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));

    await waitFor(() => {
      expect(screen.getByTestId("brand-card-atelier-mira")).toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).toBeNull();

    cleanup();
    const emptyNoFilterRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [],
                totalElements: 0,
                totalPages: 0,
                number: 0,
                size: 12,
              }}
              query={{
                q: "",
                category: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );
    render(<RouterProvider router={emptyNoFilterRouter} />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Chưa có thương hiệu nào đang hiển thị" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("brands-clear-filters")).toBeNull();
  });

  it("caps preview products at 3, handles unsafe/broken logo images, renders 1-odd vs 2-even layouts, and overrides pills", () => {
    const fivePreviews = Array.from({ length: 5 }, (_, idx) => ({
      id: `11111111-1111-4111-8111-00000000000${idx + 1}`,
      slug: `sp-${idx + 1}`,
      name: `Sản phẩm ${idx + 1}`,
      primary_image_url: idx === 0 ? "/landing/panel-shell-800.webp" : "javascript:alert(1)",
      min_price: 1000000 + idx * 100000,
      in_stock: true,
    }));

    const singleBrandRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [
                  makeBrand({
                    logo_url: "javascript:alert(1)",
                    preview_products: fivePreviews,
                  }),
                ],
                totalElements: 1,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              query={{
                q: "",
                category: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              categories={[{ slug: "custom-cat", name: "Bộ sưu tập riêng" }]}
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );

    render(<RouterProvider router={singleBrandRouter} />);
    expect(screen.getByTestId("brands-showcase-grid")).toHaveAttribute(
      "data-layout",
      "odd-featured",
    );
    expect(screen.getByTestId("brand-card-atelier-mira")).toHaveAttribute(
      "data-featured",
      "true",
    );
    expect(screen.getByTestId("brand-category-pill-custom-cat")).toHaveTextContent(
      "Bộ sưu tập riêng",
    );
    expect(screen.queryByTestId("brand-category-pill-kinh-mat")).toBeNull();

    expect(screen.getByText("AM")).toBeInTheDocument();
    const previewLinks = screen
      .getAllByRole("link")
      .filter((el) => el.getAttribute("data-testid")?.startsWith("brand-preview-product-"));
    expect(previewLinks).toHaveLength(3);

    const previewImg = screen.getByRole("img", { name: "Sản phẩm 1" });
    fireEvent.error(previewImg);
    expect(within(screen.getByTestId("brand-preview-product-sp-1")).getByText("SP")).toBeInTheDocument();

    cleanup();
    const twoBrandRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [
                  makeBrand(),
                  makeBrand({
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    name: "Kuro Optics",
                    slug: "kuro-optics",
                    preview_products: undefined,
                    category_lines: undefined,
                  }),
                ],
                totalElements: 2,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              query={{
                q: "",
                category: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              categories={[]}
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );
    render(<RouterProvider router={twoBrandRouter} />);
    expect(screen.getByTestId("brands-showcase-grid")).toHaveAttribute("data-layout", "even-grid");
    expect(screen.getByTestId("brand-card-atelier-mira")).not.toHaveAttribute("data-featured");
    expect(screen.getByTestId("brand-category-pill-kinh-mat")).toBeInTheDocument();
  });

  it("renders SSR error state cleanly without hydration crash", () => {
    const ssrRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [],
                totalElements: 0,
                totalPages: 0,
                number: 0,
                size: 12,
              }}
              query={{
                q: "",
                category: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              loadError="Lỗi tải dữ liệu SSR"
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );
    const html = renderToString(<RouterProvider router={ssrRouter} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Lỗi tải dữ liệu SSR");
    expect(html).toContain("Thử lại");
  });
});

describe("StorefrontBrandDetail, ProductCard Quick-Add concurrency & brandDetailLoader boundaries", () => {
  it("derives deduplicated category pills from products when brand.category_lines is absent, caps 8 products, and filters otherBrands by id", () => {
    const tenProducts = Array.from({ length: 10 }, (_, idx) =>
      makeProduct({
        id: `11111111-1111-4111-8111-00000000001${idx}`,
        slug: `prod-${idx}`,
        name: `Sản phẩm ${idx}`,
        min_price: idx === 7 ? 990000 : 1290000 + idx * 50000,
        category:
          idx % 2 === 0
            ? { id: "c-1", name: "Gọng kính", slug: "gong-kinh" }
            : { id: "c-2", name: "Tròng kính", slug: "trong-kinh" },
      }),
    );

    const detailRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={makeBrand({ category_lines: [] })}
                products={tenProducts}
                otherBrands={[
                  makeBrand({ slug: "renamed-same-id" }),
                  makeBrand({
                    id: "550e8400-e29b-41d4-a716-446655440099",
                    name: "Kuro Optics",
                    slug: "kuro-optics",
                  }),
                ]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    render(<RouterProvider router={detailRouter} />);

    const hero = screen.getByTestId("brand-story-hero");
    expect(within(hero).getAllByText("Gọng kính")).toHaveLength(1);
    expect(within(hero).getAllByText("Tròng kính")).toHaveLength(1);
    expect(within(hero).getByText(/Giá từ 990\.000/)).toBeInTheDocument();

    const featured = screen.getByTestId("brand-featured-products");
    expect(featured.querySelectorAll("article.plp-card")).toHaveLength(8);

    const otherSection = screen.getByTestId("brand-other-brands");
    const otherLinks = within(otherSection).getAllByRole("link");
    expect(otherLinks).toHaveLength(1);
    expect(otherLinks[0]).toHaveAttribute("href", "/brands/kuro-optics");
  });

  it("auto-adds single in-stock variant, guards double-submit while adding, recovers from API failure, and swaps broken product image", async () => {
    let postCallCount = 0;
    let resolveFirstPost: ((value: unknown) => void) | null = null;

    const cartDetail = {
      id: "cart-1",
      cart_token: "guest-tok",
      currency: "VND" as const,
      items: [
        {
          item_id: "item-1",
          product_id: "11111111-1111-4111-8111-000000000001",
          product_slug: "gong-kinh-tron-acetate-titanium",
          product_name: "Gọng kính tròn Acetate – Titanium",
          brand_name: "Atelier Mira",
          thumbnail_url: "/landing/panel-shell-800.webp",
          variant_id: "var-single",
          sku: "SKU-SINGLE",
          color: "Đen",
          size: "48□20",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          variant_label: "Đen / 48–20",
          quantity: 1,
          unit_price: 1290000,
          line_total: 1290000,
          available_stock: 3,
          issue: null,
          issue_message: null,
        },
      ],
      item_count: 1,
      total_quantity: 1,
      subtotal: 1290000,
      discount_amount: 0,
      estimated_total: 1290000,
      applied_promotion: null,
      promotion_notice: null,
      has_issues: false,
      can_checkout: true,
      updated_at: "2026-12-02T09:00:00Z",
    };

    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/cart" && init?.method === "POST") {
        postCallCount += 1;
        if (postCallCount === 1) {
          return await new Promise((resolve) => {
            resolveFirstPost = resolve;
          });
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            cart: cartDetail,
            summary: {
              cart_token: "guest-tok",
              item_count: 1,
              total_quantity: 1,
              estimated_total: 1290000,
              has_issues: false,
              can_checkout: true,
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, cart: cartDetail }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const singleVariantProduct = makeProduct();
    const router = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={makeBrand()}
                products={[singleVariantProduct]}
                otherBrands={[]}
              />
              <MiniCartDrawer />
              <Toaster />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    render(<RouterProvider router={router} />);

    const card = document.querySelector<HTMLElement>(
      `[data-product-id="${singleVariantProduct.id}"]`,
    )!;
    const primaryImg = card.querySelector<HTMLImageElement>(".plp-card__img--primary")!;
    fireEvent.error(primaryImg);
    expect(card.querySelector(".plp-card__initials")).toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: /^Lưu yêu thích/i }));
    expect(
      await screen.findByText("Đăng nhập để lưu sản phẩm yêu thích."),
    ).toBeInTheDocument();

    const quickBtn = within(card).getByRole("button", { name: "+ Thêm nhanh" });
    fireEvent.click(quickBtn);
    expect(within(card).getByRole("button", { name: "Đang thêm..." })).toBeDisabled();
    fireEvent.click(within(card).getByRole("button", { name: "Đang thêm..." }));
    expect(postCallCount).toBe(1);

    await act(async () => {
      resolveFirstPost?.({
        ok: false,
        status: 500,
        json: async () => ({ ok: false, error: "Hết tồn kho tạm thời" }),
      });
    });

    expect(await screen.findByText("Hết tồn kho tạm thời")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: /Giỏ hàng/i })).toBeNull();

    const retryQuickBtn = within(card).getByRole("button", { name: "+ Thêm nhanh" });
    expect(retryQuickBtn).not.toBeDisabled();
    fireEvent.click(retryQuickBtn);

    await waitFor(() => {
      expect(postCallCount).toBe(2);
    });
    const viewCartBtn = await screen.findByRole("button", { name: "Xem giỏ" });
    fireEvent.click(viewCartBtn);
    expect(await screen.findByRole("dialog", { name: /Giỏ hàng/i })).toBeInTheDocument();
  });

  it("opens quick variant picker for mixed in-stock/out-of-stock variants without showing star ratings", () => {
    const mixedProduct = makeProduct({
      quick_variants: [
        {
          id: "var-ok",
          sku: "SKU-OK",
          color: "Đen",
          size: "48□20",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 1290000,
          in_stock: true,
        },
        {
          id: "var-oos",
          sku: "SKU-OOS",
          color: "Đen",
          size: "52□20",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 1290000,
          in_stock: false,
        },
      ],
    });

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <ProductCard
              product={mixedProduct}
              showRating={false}
              outOfStockLabel="Tạm hết hàng"
            />
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);
    expect(screen.queryByText("★")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm nhanh" }));
    expect(screen.getByRole("button", { name: "48–20" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "52–20" })).toBeDisabled();
  });

  it("throws 404 on blank slug or null brand from brandDetailLoader and outputs noindex meta when missing", async () => {
    let blankSlugErr: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/%20%20"),
        params: { slug: "   " },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/%20%20"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      blankSlugErr = error;
    }
    expect(blankSlugErr).toMatchObject({ init: { status: 404 } });
    expect(brandApi.getBrandBySlug).not.toHaveBeenCalled();

    brandApi.getBrandBySlug.mockResolvedValueOnce(null);
    productApi.listProducts.mockResolvedValueOnce({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 8,
    });
    brandApi.listBrands.mockResolvedValueOnce({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 5,
    });

    let nullBrandErr: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/null-brand"),
        params: { slug: "null-brand" },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/null-brand"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      nullBrandErr = error;
    }
    expect(nullBrandErr).toMatchObject({ init: { status: 404 } });

    expect(brandDetailMeta({ loaderData: undefined } as never)).toEqual([
      { title: "Không tìm thấy thương hiệu — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ]);
  });
});
