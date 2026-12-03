import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const brandApiMock = vi.hoisted(() => ({
  listBrands: vi.fn(),
  getBrandBySlug: vi.fn(),
}));

const listProductsMock = vi.hoisted(() => vi.fn());
const getSavedItemsMock = vi.hoisted(() => vi.fn());
const createPublicServerApiMock = vi.hoisted(() => vi.fn(() => ({})));
const getAuthMock = vi.hoisted(() =>
  vi.fn(async () => ({
    isAuthenticated: false,
    client: {},
    commit: async () => null as string | null,
  })),
);

vi.mock("~/features/admin-brands/api/brand.api", () => brandApiMock);
vi.mock("~/features/admin-products/api/product.api", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("~/features/admin-products/api/product.api")
  >();
  return {
    ...actual,
    listProducts: listProductsMock,
  };
});
vi.mock("~/features/cart/api/cart.api", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("~/features/cart/api/cart.api")
  >();
  return {
    ...actual,
    getSavedItems: getSavedItemsMock,
  };
});
vi.mock("~/lib/http.server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/lib/http.server")>();
  return {
    ...actual,
    createPublicServerApi: createPublicServerApiMock,
  };
});
vi.mock("~/lib/auth.server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/lib/auth.server")>();
  return {
    ...actual,
    getAuth: getAuthMock,
  };
});

import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandDetailJsonLd,
  buildBrandListJsonLd,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import {
  ErrorBoundary as BrandDetailErrorBoundary,
  loader as brandDetailLoader,
} from "~/routes/brands.$slug";

const ROOT_CATEGORIES: BrandCategoryLine[] = [
  { slug: "gong-kinh", name: "Gọng kính" },
  { slug: "kinh-mat", name: "Kính mát" },
];

function makeBrand(index: number, overrides?: Partial<BrandItem>): BrandItem {
  const slug = `brand-${index + 1}`;
  return {
    id: `bbbbbbbb-bbbb-4bbb-8bbb-00000000000${index + 1}`,
    name: `Brand ${index + 1}`,
    slug,
    logo_url: `/landing/brand-${index + 1}.webp`,
    info: `Mô tả thương hiệu ${index + 1}`,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 10 - index,
    category_lines: [{ slug: "gong-kinh", name: "Gọng kính" }],
    preview_products: [],
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-01T08:00:00Z",
    ...overrides,
  };
}

function makeProduct(
  index: number,
  overrides?: Partial<ProductListItem>,
): ProductListItem {
  return {
    id: `prod-edge-${index + 1}`,
    slug: `gong-kinh-edge-${index + 1}`,
    name: `Gọng kính Edge ${index + 1}`,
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
        id: `var-edge-${index + 1}`,
        sku: `SKU-EDGE-${index + 1}`,
        color: "Đen",
        size: "48-20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        price: 1_500_000 + index * 100_000,
        in_stock: true,
      },
    ],
    min_price: 1_500_000 + index * 100_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 0,
    review_count: 0,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000001",
      name: "Brand 1",
      slug: "brand-1",
    },
    category: {
      id: "cat-1",
      name: "Gọng kính",
      slug: "gong-kinh",
    },
    created_at: "2026-12-01T02:00:00Z",
    updated_at: "2026-12-01T03:00:00Z",
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  getAuthMock.mockResolvedValue({
    isAuthenticated: false,
    client: {},
    commit: async () => null,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

describe("Phase 2 Adversarial Edge Cases — /brands directory & query", () => {
  it("gộp debounce khi gõ nhanh, submit Enter hủy timer cũ, trim khoảng trắng và reset về trang 1 khi đổi lọc/sắp xếp", () => {
    vi.useFakeTimers();

    const router = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [makeBrand(0)],
                totalElements: 24,
                totalPages: 2,
                number: 1,
                size: 12,
              }}
              rootCategories={ROOT_CATEGORIES}
              query={{
                q: "",
                category: "gong-kinh",
                sort: "name,asc",
                page: 2,
                apiPage: 1,
                size: 12,
              }}
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands?category=gong-kinh&page=2"] },
    );

    render(<RouterProvider router={router} />);

    const input = screen.getByTestId("brand-search-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "a" } });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: "at" } });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: "  atelier  " } });

    expect(router.state.location.search).toBe("?category=gong-kinh&page=2");

    act(() => {
      vi.advanceTimersByTime(310);
    });
    expect(router.state.location.search).toBe("?q=atelier&category=gong-kinh");

    fireEvent.change(input, { target: { value: "   " } });
    const searchForm = screen.getByRole("search", {
      name: "Lọc và tìm kiếm thương hiệu",
    });
    fireEvent.submit(searchForm);
    expect(router.state.location.search).toBe("?category=gong-kinh");

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(router.state.location.search).toBe("?category=gong-kinh");

    const sortSelect = screen.getByTestId("brand-sort-select");
    fireEvent.change(sortSelect, { target: { value: "createdAt,desc" } });
    expect(router.state.location.search).toContain("sort=createdAt%2Cdesc");
    expect(router.state.location.search).not.toContain("page=2");
  });

  it("chặn URL nguy hiểm (javascript:/data:), fallback ảnh lỗi sang initials, ẩn mô tả null và giới hạn tối đa 3 preview products", () => {
    const adversarialBrand = makeBrand(0, {
      name: "Atelier Mira",
      slug: "atelier-mira",
      logo_url: "javascript:alert(1)",
      info: null,
      category_lines: [],
      preview_products: [
        {
          id: "p1",
          slug: "sp-1",
          name: "Gọng Kính Đầu",
          primary_image_url: "data:text/html,<script>alert(1)</script>",
          min_price: 1_200_000,
          in_stock: true,
        },
        {
          id: "p2",
          slug: "sp-2",
          name: "Gọng Kính Hai",
          primary_image_url: "/landing/broken-preview.webp",
          min_price: 1_400_000,
          in_stock: true,
        },
        {
          id: "p3",
          slug: "sp-3",
          name: "Gọng Kính Ba",
          primary_image_url: null,
          min_price: 1_600_000,
          in_stock: false,
        },
        {
          id: "p4",
          slug: "sp-4",
          name: "Gọng Kính Bốn Bị Cắt",
          primary_image_url: "/landing/fourth.webp",
          min_price: 1_800_000,
          in_stock: true,
        },
      ],
    });

    const router = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [adversarialBrand],
                totalElements: 1,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              rootCategories={ROOT_CATEGORIES}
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

    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelector('img[src^="javascript:"]')).toBeNull();
    expect(container.querySelector('img[src^="data:"]')).toBeNull();
    expect(screen.getByText("AM")).toBeInTheDocument();

    expect(document.body.textContent).not.toContain("null");
    expect(
      screen.getByText(
        "Bộ sưu tập mắt kính chính hãng từ Atelier Mira tại ProjectSale.",
      ),
    ).toBeInTheDocument();

    const previews = screen.getAllByTestId("brand-preview-product");
    expect(previews).toHaveLength(3);
    expect(document.body.textContent).not.toContain("Gọng Kính Bốn Bị Cắt");

    const secondPreviewImg = screen.getByRole("img", { name: "Gọng Kính Hai" });
    fireEvent.error(secondPreviewImg);
    expect(screen.queryByRole("img", { name: "Gọng Kính Hai" })).toBeNull();
  });

  it("resolveRequestOrigin và JSON-LD xử lý an toàn proxy headers và logo_url không hợp lệ", () => {
    const reqWithProxy = new Request("http://internal:3000/brands", {
      headers: {
        "X-Forwarded-Host": "projectsale.vn, proxy.internal",
        "X-Forwarded-Proto": "https, http",
      },
    });
    expect(resolveRequestOrigin(reqWithProxy)).toBe("https://projectsale.vn");

    const reqWithBadProto = new Request("https://projectsale.vn/brands", {
      headers: {
        "X-Forwarded-Host": "evil.example",
        "X-Forwarded-Proto": "javascript",
      },
    });
    expect(resolveRequestOrigin(reqWithBadProto)).toBe("https://projectsale.vn");

    const unsafeBrand = makeBrand(0, { logo_url: "javascript:alert(1)" });
    const listLd = buildBrandListJsonLd({
      origin: "https://projectsale.vn",
      brands: [unsafeBrand],
    });
    expect(JSON.stringify(listLd)).not.toContain("javascript:");

    const detailLd = buildBrandDetailJsonLd({
      origin: "https://projectsale.vn",
      brand: unsafeBrand,
      products: [],
    });
    expect(JSON.stringify(detailLd)).not.toContain("javascript:");
    expect(JSON.stringify(detailLd)).not.toContain("aggregateRating");
    expect(detailLd[2]).toMatchObject({
      "@type": "ItemList",
      numberOfItems: 0,
      itemListElement: [],
    });
  });
});

describe("Phase 2 Adversarial Edge Cases — /brands/:slug loader, boundary & resilience", () => {
  it("loader /brands/:slug ném 404 với slug khoảng trắng và 503 khi backend gặp lỗi mạng; ErrorBoundary 503 hiển thị đúng", async () => {
    let blankSlugThrown: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/%20%20"),
        params: { slug: "   " },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/%20%20"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      blankSlugThrown = error;
    }
    expect(blankSlugThrown).toMatchObject({ init: { status: 404 } });

    brandApiMock.getBrandBySlug.mockRejectedValueOnce(new Error("ETIMEDOUT"));
    let networkThrown: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/atelier-mira"),
        params: { slug: "atelier-mira" },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/atelier-mira"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      networkThrown = error;
    }
    expect(networkThrown).toMatchObject({ init: { status: 503 } });

    const errorRouter = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <BrandDetailErrorBoundary
              params={{ slug: "atelier-mira" }}
              error={{
                status: 503,
                statusText: "Service Unavailable",
                data: { message: "Busy" },
                internal: false,
              }}
            />
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    const { container } = render(<RouterProvider router={errorRouter} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Không thể tải trang thương hiệu",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách thương hiệu" }),
    ).toHaveAttribute("href", "/brands");
  });

  it("loader /brands/:slug xử lý graceful fallback khi getSavedItems lỗi/timeout và gắn Set-Cookie khi auth.commit trả cookie", async () => {
    const brand = makeBrand(0);
    getAuthMock.mockResolvedValueOnce({
      isAuthenticated: true,
      client: {},
      commit: async () => "ps_session=rotated; Path=/; HttpOnly",
    });
    brandApiMock.getBrandBySlug.mockResolvedValueOnce(brand);
    listProductsMock.mockResolvedValueOnce({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 8,
    });
    brandApiMock.listBrands.mockRejectedValueOnce(new Error("other brands down"));
    getSavedItemsMock.mockRejectedValueOnce(new Error("saved items timeout"));

    const res = (await brandDetailLoader({
      request: new Request("https://projectsale.vn/brands/brand-1"),
      params: { slug: "brand-1" },
      context: {} as never,
      url: new URL("https://projectsale.vn/brands/brand-1"),
      pattern: "/brands/:slug",
    })) as unknown as {
      data: {
        brand: BrandItem;
        otherBrands: BrandItem[];
        savedItems: unknown[];
        savedProductIds: string[];
      };
      init?: { headers?: Headers };
    };

    expect(res.data.brand.slug).toBe("brand-1");
    expect(res.data.otherBrands).toEqual([]);
    expect(res.data.savedItems).toEqual([]);
    expect(res.data.savedProductIds).toEqual([]);
    expect(res.init?.headers?.getSetCookie()).toContain(
      "ps_session=rotated; Path=/; HttpOnly",
    );
  });

  it("StorefrontBrandDetail giới hạn tối đa 8 sản phẩm, lọc trùng & giới hạn 4 thương hiệu khác, ẩn Giá từ khi trống và chịu lỗi Quick-Add 500", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({ ok: false, error: "Kho tạm hết hàng" }),
          { status: 500, headers: { "Content-Type": "application/json" } },
        ),
      );

    const currentBrand = makeBrand(0, { info: null, product_count: 10 });
    const tenProducts = Array.from({ length: 10 }, (_, idx) => makeProduct(idx));
    const sixOtherBrands = [
      currentBrand,
      makeBrand(1),
      makeBrand(2),
      makeBrand(3),
      makeBrand(4),
      makeBrand(5),
    ];

    const router = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={currentBrand}
                products={tenProducts}
                totalProducts={10}
                otherBrands={sixOtherBrands}
                savedProductIds={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/brand-1"] },
    );

    render(<RouterProvider router={router} />);

    const featured = screen.getByTestId("brand-featured-products");
    expect(within(featured).getAllByRole("article")).toHaveLength(8);

    const others = screen.getByTestId("brand-other-brands");
    const otherLinks = within(others).getAllByTestId("other-brand-card");
    expect(otherLinks).toHaveLength(4);
    expect(
      otherLinks.some((el) => el.getAttribute("href") === "/brands/brand-1"),
    ).toBe(false);

    const quickAddBtns = within(featured).getAllByRole("button", {
      name: "+ Thêm nhanh",
    });
    await act(async () => {
      fireEvent.click(quickAddBtns[0]!);
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "POST" }),
    );
    expect(screen.getByTestId("storefront-brand-detail-page")).toBeInTheDocument();

    cleanup();
    const noPriceRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={makeBrand(0, { product_count: 0 })}
                products={[]}
                totalProducts={0}
                otherBrands={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/brand-1"] },
    );
    render(<RouterProvider router={noPriceRouter} />);
    const statsText = screen.getByTestId("brand-story-stats").textContent ?? "";
    expect(statsText).not.toContain("Giá từ");
    expect(statsText).not.toContain("NaN");
    expect(screen.queryByTestId("brand-other-brands")).toBeNull();
  });
});
