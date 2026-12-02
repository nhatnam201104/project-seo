import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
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

import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandDetailMeta,
  buildBrandListMeta,
  buildStorefrontBrandsHref,
  DEFAULT_BRAND_CATEGORY_PILLS,
  parseStorefrontBrandQuery,
  STOREFRONT_BRAND_SORT_OPTIONS,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import {
  loader as brandsLoader,
  meta as brandsMeta,
} from "~/routes/brands";
import {
  ErrorBoundary as BrandDetailErrorBoundary,
  loader as brandDetailLoader,
  meta as brandDetailMeta,
} from "~/routes/brands.$slug";

function buildBrand(overrides: Partial<BrandItem> = {}): BrandItem {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    name: "Atelier Mira",
    slug: "atelier-mira",
    logo_url: "https://cdn.projectsale.vn/brands/atelier-mira.webp",
    info: "Thương hiệu gọng kính thủ công kết hợp Acetate Nhật Bản và Beta-Titanium.",
    meta_title: "Mắt kính Atelier Mira chính hãng — ProjectSale",
    meta_description: "Khám phá bộ sưu tập gọng và kính mát Atelier Mira chính hãng.",
    status: "ACTIVE",
    product_count: 4,
    created_at: "2026-11-30T10:15:00Z",
    updated_at: "2026-11-30T11:20:00Z",
    category_lines: [
      { slug: "gong-kinh", name: "Gọng kính" },
      { slug: "trong-kinh", name: "Tròng kính" },
    ],
    preview_products: [
      {
        id: "11111111-1111-4111-8111-000000000001",
        slug: "gong-kinh-tron-acetate-titanium",
        name: "Gọng kính tròn Acetate – Titanium",
        primary_image_url: "/landing/panel-shell-800.webp",
        min_price: 1290000,
        in_stock: true,
      },
      {
        id: "11111111-1111-4111-8111-000000000002",
        slug: "gong-kinh-tron-beta-titanium-s1",
        name: "Gọng kính tròn Beta-Titanium S1",
        primary_image_url: "/landing/panel-boot-800.webp",
        min_price: 1690000,
        in_stock: false,
      },
    ],
    ...overrides,
  };
}

function buildProduct(overrides: Partial<ProductListItem> = {}): ProductListItem {
  return {
    id: "11111111-1111-4111-8111-000000000001",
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
        lens_option: "Chỉ gọng",
        price: 1290000,
        in_stock: true,
      },
    ],
    min_price: 1290000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 5,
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
      name: "Gọng kính tròn",
      slug: "gong-kinh-tron",
    },
    created_at: "2026-11-20T12:00:00Z",
    updated_at: "2026-11-20T12:00:00Z",
    ...overrides,
  };
}

const sampleBrand = buildBrand();

const fiveBrands: BrandItem[] = [
  buildBrand(),
  buildBrand({
    id: "550e8400-e29b-41d4-a716-446655440001",
    name: "Kuro Optics",
    slug: "kuro-optics",
    preview_products: [],
  }),
  buildBrand({
    id: "550e8400-e29b-41d4-a716-446655440002",
    name: "Nordic Frame",
    slug: "nordic-frame",
    preview_products: [],
  }),
  buildBrand({
    id: "550e8400-e29b-41d4-a716-446655440003",
    name: "Sora Eyewear",
    slug: "sora-eyewear",
    preview_products: [],
  }),
  buildBrand({
    id: "550e8400-e29b-41d4-a716-446655440004",
    name: "Veloce Studio",
    slug: "veloce-studio",
    preview_products: [],
  }),
];

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe("storefront-brands query & Technical SEO metadata", () => {
  it("chuẩn hóa query q, category, sort=productCount,desc, page và fallback an toàn", () => {
    expect(
      parseStorefrontBrandQuery(
        new URL(
          "https://projectsale.vn/brands?q=%20Atelier%20&category=%20kinh-mat%20&sort=productCount,desc&page=3&size=24",
        ),
      ),
    ).toEqual({
      q: "Atelier",
      category: "kinh-mat",
      sort: "productCount,desc",
      page: 3,
      apiPage: 2,
      size: 24,
    });

    expect(
      parseStorefrontBrandQuery(
        new URL(
          "https://projectsale.vn/brands?category=%20%20&sort=popular&page=abc&size=999",
        ),
      ),
    ).toEqual({
      q: "",
      category: "",
      sort: "name,asc",
      page: 1,
      apiPage: 0,
      size: 12,
    });

    expect(STOREFRONT_BRAND_SORT_OPTIONS).toEqual([
      { value: "name,asc", label: "Tên A → Z" },
      { value: "name,desc", label: "Tên Z → A" },
      { value: "productCount,desc", label: "Nhiều sản phẩm nhất" },
      { value: "createdAt,desc", label: "Mới nhất" },
    ]);

    expect(DEFAULT_BRAND_CATEGORY_PILLS.map((c) => c.slug)).toEqual([
      "gong-kinh",
      "kinh-mat",
      "trong-kinh",
      "phu-kien-mat-kinh",
    ]);

    const builtHref = buildStorefrontBrandsHref(
      { q: "mira", category: "gong-kinh", sort: "productCount,desc", size: 24 },
      2,
    );
    const builtUrl = new URL(builtHref, "https://projectsale.vn");
    expect(builtUrl.pathname).toBe("/brands");
    expect(builtUrl.searchParams.get("q")).toBe("mira");
    expect(builtUrl.searchParams.get("category")).toBe("gong-kinh");
    expect(builtUrl.searchParams.get("sort")).toBe("productCount,desc");
    expect(builtUrl.searchParams.get("page")).toBe("2");
    expect(builtUrl.searchParams.get("size")).toBe("24");
  });

  it("xuất đúng title, description, canonical, OpenGraph và noindex, follow khi có q, category hoặc sort khác mặc định", () => {
    const defaultMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
      category: "",
      sort: "name,asc",
      page: 1,
    });
    expect(defaultMeta).toContainEqual({
      title: "Thương hiệu mắt kính chính hãng — ProjectSale",
    });
    expect(defaultMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands",
    });
    expect(defaultMeta).toContainEqual({
      property: "og:type",
      content: "website",
    });
    expect(
      defaultMeta.some((item) => "name" in item && item.name === "robots"),
    ).toBe(false);

    const pagedMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
      category: "",
      sort: "name,asc",
      page: 2,
    });
    expect(pagedMeta).toContainEqual({
      title: "Thương hiệu mắt kính chính hãng — Trang 2 — ProjectSale",
    });
    expect(pagedMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands?page=2",
    });

    const categoryMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
      category: "kinh-mat",
      sort: "name,asc",
      page: 2,
    });
    expect(categoryMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands",
    });
    expect(categoryMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    const filteredMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "Mira",
      category: "gong-kinh",
      sort: "productCount,desc",
      page: 1,
    });
    expect(filteredMeta).toContainEqual({
      title: 'Tìm "Mira" — Thương hiệu — ProjectSale',
    });
    expect(filteredMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("xuất đúng SEO metadata ưu tiên meta_title/meta_description và fallback cho trang chi tiết", () => {
    const withSeo = buildBrandDetailMeta({
      origin: "https://projectsale.vn",
      brand: sampleBrand,
    });
    expect(withSeo).toContainEqual({
      title: "Mắt kính Atelier Mira chính hãng — ProjectSale",
    });
    expect(withSeo).toContainEqual({
      name: "description",
      content: "Khám phá bộ sưu tập gọng và kính mát Atelier Mira chính hãng.",
    });
    expect(withSeo).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands/atelier-mira",
    });
    expect(withSeo).toContainEqual({
      property: "og:image",
      content: "https://cdn.projectsale.vn/brands/atelier-mira.webp",
    });

    const fallbackSeo = buildBrandDetailMeta({
      origin: "https://projectsale.vn",
      brand: buildBrand({
        logo_url: "/images/brands/atelier-mira.png",
        info: null,
        meta_title: null,
        meta_description: null,
      }),
    });
    expect(fallbackSeo).toContainEqual({
      title: "Atelier Mira — Thương hiệu mắt kính — ProjectSale",
    });
    expect(fallbackSeo).toContainEqual({
      property: "og:image",
      content: "https://projectsale.vn/images/brands/atelier-mira.png",
    });
  });
});

describe("routes/brands & routes/brands.$slug SSR loaders", () => {
  it("loader /brands gọi createPublicServerApi với includePreview=true, category và sort=productCount,desc", async () => {
    const pageData = {
      content: [sampleBrand],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    };
    brandApi.listBrands.mockResolvedValue(pageData);

    const res = await brandsLoader({
      request: new Request(
        "https://projectsale.vn/brands?q=mira&category=kinh-mat&sort=productCount,desc&page=2",
      ),
      params: {},
      context: {} as never,
      url: new URL(
        "https://projectsale.vn/brands?q=mira&category=kinh-mat&sort=productCount,desc&page=2",
      ),
      pattern: "/brands",
    });

    expect(createPublicServerApiMock).toHaveBeenCalledOnce();
    expect(brandApi.listBrands).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        q: "mira",
        category: "kinh-mat",
        sort: "productCount,desc",
        includePreview: true,
        page: 1,
        size: 12,
      }),
      expect.anything(),
    );
    expect(res.loadError).toBeNull();
    expect(res.origin).toBe("https://projectsale.vn");

    const routeMeta = brandsMeta({ loaderData: res } as never);
    expect(routeMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("loader /brands trả về graceful fallback thay vì crash 500 khi backend lỗi", async () => {
    brandApi.listBrands.mockRejectedValue(new Error("ECONNREFUSED"));

    const res = await brandsLoader({
      request: new Request("https://projectsale.vn/brands"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/brands"),
      pattern: "/brands",
    });

    expect(res.pageData.content).toEqual([]);
    expect(res.loadError).toBeTruthy();
  });

  it("loader /brands/:slug gọi song song brand, products (sort=createdAt,desc, size=8), otherBrands (size=5) và degrade graceful lỗi phụ", async () => {
    brandApi.getBrandBySlug.mockResolvedValueOnce(sampleBrand);
    productApi.listProducts.mockResolvedValueOnce({
      content: [buildProduct()],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 8,
    });
    brandApi.listBrands.mockResolvedValueOnce({
      content: fiveBrands,
      totalElements: 5,
      totalPages: 1,
      number: 0,
      size: 5,
    });

    const ok = await brandDetailLoader({
      request: new Request("https://projectsale.vn/brands/atelier-mira"),
      params: { slug: "atelier-mira" },
      context: {} as never,
      url: new URL("https://projectsale.vn/brands/atelier-mira"),
      pattern: "/brands/:slug",
    });

    expect(brandApi.getBrandBySlug).toHaveBeenCalledWith(
      expect.anything(),
      "atelier-mira",
      expect.anything(),
    );
    expect(productApi.listProducts).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        brand: "atelier-mira",
        sort: "createdAt,desc",
        page: 0,
        size: 8,
      }),
      expect.anything(),
    );
    expect(productApi.listProducts).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ sort: "popular" }),
      expect.anything(),
    );
    expect(brandApi.listBrands).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        sort: "productCount,desc",
        page: 0,
        size: 5,
      }),
      expect.anything(),
    );
    expect(ok.brand.slug).toBe("atelier-mira");
    expect(ok.products).toHaveLength(1);
    expect(ok.otherBrands).toHaveLength(4);
    expect(ok.otherBrands.some((b) => b.slug === "atelier-mira")).toBe(false);

    const detailMeta = brandDetailMeta({ loaderData: ok } as never);
    expect(detailMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands/atelier-mira",
    });

    brandApi.getBrandBySlug.mockResolvedValueOnce(sampleBrand);
    productApi.listProducts.mockRejectedValueOnce(new Error("timeout"));
    brandApi.listBrands.mockRejectedValueOnce(new Error("timeout"));
    const degraded = await brandDetailLoader({
      request: new Request("https://projectsale.vn/brands/atelier-mira"),
      params: { slug: "atelier-mira" },
      context: {} as never,
      url: new URL("https://projectsale.vn/brands/atelier-mira"),
      pattern: "/brands/:slug",
    });
    expect(degraded.brand.slug).toBe("atelier-mira");
    expect(degraded.products).toEqual([]);
    expect(degraded.otherBrands).toEqual([]);
  });

  it("loader /brands/:slug ném 404 khi slug không tồn tại và 503 khi backend gặp lỗi", async () => {
    brandApi.getBrandBySlug.mockRejectedValueOnce({
      status: 404,
      message: "Không tìm thấy thương hiệu",
    });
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

    let notFoundErr: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/hidden-brand"),
        params: { slug: "hidden-brand" },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/hidden-brand"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      notFoundErr = error;
    }
    expect(notFoundErr).toMatchObject({ init: { status: 404 } });

    brandApi.getBrandBySlug.mockRejectedValueOnce(new Error("ECONNREFUSED"));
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

    let upstreamErr: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/atelier-mira"),
        params: { slug: "atelier-mira" },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/atelier-mira"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      upstreamErr = error;
    }
    expect(upstreamErr).toMatchObject({ init: { status: 503 } });
  });
});

describe("StorefrontBrandDirectory Warm Minimalist Editorial UI (AC-07..AC-10)", () => {
  it("render Editorial Header, bỏ nút LỌC THƯƠNG HIỆU/nhãn thô/sao đánh giá, tự cân lưới lẻ vs chẵn và preview products", () => {
    const oddRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: fiveBrands,
                totalElements: 5,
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
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );

    const { container } = render(<RouterProvider router={oddRouter} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Thương hiệu mắt kính chính hãng" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByText(/5 thương hiệu/i)).toBeInTheDocument();

    expect(screen.queryByText(/LỌC THƯƠNG HIỆU/i)).toBeNull();
    expect(screen.queryByText(/BRAND DIRECTORY/i)).toBeNull();
    expect(screen.queryByText("★")).toBeNull();
    expect(screen.queryByText(/Chưa có đánh giá/i)).toBeNull();
    expect(screen.queryByText("/atelier-mira")).toBeNull();

    const oddGrid = screen.getByTestId("brands-showcase-grid");
    expect(oddGrid).toHaveAttribute("data-layout", "odd-featured");
    expect(screen.getByTestId("brand-card-atelier-mira")).toHaveAttribute("data-featured", "true");
    expect(screen.getByTestId("brand-card-kuro-optics")).not.toHaveAttribute("data-featured", "true");

    const preview1 = screen.getByTestId("brand-preview-product-gong-kinh-tron-acetate-titanium");
    expect(preview1).toHaveAttribute("href", "/products/gong-kinh-tron-acetate-titanium");
    const preview2 = screen.getByTestId("brand-preview-product-gong-kinh-tron-beta-titanium-s1");
    expect(within(preview2).getByText("Tạm hết hàng")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Khám phá bộ sưu tập →" })[0]).toHaveAttribute(
      "href",
      "/brands/atelier-mira",
    );

    const logoImg = screen.getAllByRole("img", { name: "Atelier Mira" })[0]!;
    fireEvent.error(logoImg);
    expect(screen.getByText("AM")).toBeInTheDocument();

    cleanup();
    const evenRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: fiveBrands.slice(0, 4),
                totalElements: 4,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              query={{
                q: "",
                category: "kinh-mat",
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
      { initialEntries: ["/brands?category=kinh-mat"] },
    );

    render(<RouterProvider router={evenRouter} />);
    expect(screen.getByTestId("brands-showcase-grid")).toHaveAttribute("data-layout", "even-grid");
    expect(screen.getByTestId("brand-card-atelier-mira")).not.toHaveAttribute("data-featured", "true");
    expect(screen.getByTestId("brand-category-pill-kinh-mat")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("hỗ trợ search debounce 300ms, nút xóa nhanh, chọn category pill và đổi sort cập nhật URL", async () => {
    vi.useFakeTimers();
    const router = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: fiveBrands,
                totalElements: 24,
                totalPages: 2,
                number: 0,
                size: 12,
              }}
              query={{
                q: "",
                category: "",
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
      { initialEntries: ["/brands?page=2"] },
    );

    render(<RouterProvider router={router} />);

    const searchInput = screen.getByTestId("brand-search-input");
    fireEvent.change(searchInput, { target: { value: "kuro" } });

    const clearBtn = screen.getByTestId("brand-search-clear");
    expect(clearBtn).toHaveAttribute("aria-label", "Xóa từ khóa tìm kiếm");

    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(router.state.location.search).toContain("q=kuro");
    expect(router.state.location.search).not.toContain("page=2");

    fireEvent.click(screen.getByTestId("brand-category-pill-kinh-mat"));
    expect(router.state.location.search).toContain("category=kinh-mat");

    const sortSelect = screen.getByTestId("brand-sort-select");
    fireEvent.change(sortSelect, { target: { value: "productCount,desc" } });
    expect(router.state.location.search).toContain("sort=productCount%2Cdesc");

    fireEvent.click(screen.getByTestId("brand-search-clear"));
    expect(router.state.location.search).not.toContain("q=kuro");
  });

  it("hiển thị Empty state với nút Xóa bộ lọc, Error state với Thử lại và link phân trang giữ nguyên filter", () => {
    const emptyRouter = createMemoryRouter(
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
                q: "khong-ton-tai",
                category: "kinh-mat",
                sort: "productCount,desc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands?q=khong-ton-tai&category=kinh-mat"] },
    );
    render(<RouterProvider router={emptyRouter} />);
    const clearFilters = screen.getByTestId("brands-clear-filters");
    expect(clearFilters).toHaveTextContent("Xóa bộ lọc");

    cleanup();
    const errorRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: fiveBrands.slice(0, 2),
                totalElements: 24,
                totalPages: 2,
                number: 0,
                size: 12,
              }}
              query={{
                q: "a",
                category: "gong-kinh",
                sort: "productCount,desc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              loadError="Không thể kết nối máy chủ"
            />
          ),
        },
      ],
      { initialEntries: ["/brands?q=a&category=gong-kinh&sort=productCount,desc"] },
    );
    render(<RouterProvider router={errorRouter} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Không thể kết nối máy chủ");
    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeInTheDocument();
    const nextPageLink = screen.getByRole("link", { name: /Trang sau/ });
    const nextUrl = new URL(nextPageLink.getAttribute("href") ?? "", "https://projectsale.vn");
    expect(nextUrl.pathname).toBe("/brands");
    expect(nextUrl.searchParams.get("q")).toBe("a");
    expect(nextUrl.searchParams.get("category")).toBe("gong-kinh");
    expect(nextUrl.searchParams.get("sort")).toBe("productCount,desc");
    expect(nextUrl.searchParams.get("page")).toBe("2");
  });
});

describe("StorefrontBrandDetail Brand Story Hero, Featured Products, Other Brands & ErrorBoundary (AC-12, AC-14)", () => {
  it("render Brand Story Hero với thông số thực, lưới sản phẩm nổi bật, tối đa 4 hãng khác và không có bộ lọc PLP", () => {
    const products = [
      buildProduct({ min_price: 1890000 }),
      buildProduct({
        id: "11111111-1111-4111-8111-000000000002",
        slug: "gong-kinh-tron-beta-titanium-s1",
        name: "Gọng kính tròn Beta-Titanium S1",
        min_price: 1290000,
      }),
    ];

    const detailRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={sampleBrand}
                products={products}
                otherBrands={fiveBrands}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    const { container } = render(<RouterProvider router={detailRouter} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();

    const hero = screen.getByTestId("brand-story-hero");
    expect(within(hero).getByText("— Câu chuyện thương hiệu")).toBeInTheDocument();
    expect(within(hero).getByRole("heading", { level: 1, name: "Atelier Mira" })).toBeInTheDocument();
    expect(within(hero).getByText("4 sản phẩm đang bán")).toBeInTheDocument();
    expect(within(hero).getByText(/Giá từ 1\.290\.000/)).toBeInTheDocument();
    expect(within(hero).getByText("Gọng kính")).toBeInTheDocument();
    expect(within(hero).getByText("Tròng kính")).toBeInTheDocument();
    expect(
      within(hero).getByRole("link", { name: "Xem toàn bộ trên cửa hàng →" }),
    ).toHaveAttribute("href", "/products?brand=atelier-mira");
    expect(
      within(hero).getByRole("link", { name: "← Tất cả thương hiệu" }),
    ).toHaveAttribute("href", "/brands");

    const featured = screen.getByTestId("brand-featured-products");
    expect(
      within(featured).getByRole("link", { name: "Xem toàn bộ bộ sưu tập →" }),
    ).toHaveAttribute("href", "/products?brand=atelier-mira");
    expect(featured.querySelectorAll("article.plp-card")).toHaveLength(2);
    expect(screen.queryByRole("dialog", { name: "Bộ lọc sản phẩm" })).toBeNull();
    expect(screen.queryByText(/OFFICIAL BRAND/i)).toBeNull();

    const otherSection = screen.getByTestId("brand-other-brands");
    const otherLinks = within(otherSection).getAllByRole("link");
    expect(otherLinks.length).toBeLessThanOrEqual(4);
    expect(within(otherSection).queryByRole("link", { name: /Atelier Mira/ })).toBeNull();
  });

  it("ẩn Giá từ và khối Thương hiệu khác khi rỗng; hiển thị Empty products và ErrorBoundary 404/503", () => {
    const emptyDetailRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={buildBrand({ product_count: 0, category_lines: [] })}
                products={[]}
                otherBrands={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );
    render(<RouterProvider router={emptyDetailRouter} />);
    expect(screen.queryByText(/Giá từ/)).toBeNull();
    expect(screen.queryByTestId("brand-other-brands")).toBeNull();
    expect(screen.getByTestId("brand-featured-products")).toBeInTheDocument();
    expect(
      within(screen.getByTestId("brand-featured-products")).getByRole("link", {
        name: /Khám phá/i,
      }),
    ).toHaveAttribute("href", "/products");

    cleanup();
    const error404Router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <BrandDetailErrorBoundary
              params={{ slug: "missing" }}
              error={{ status: 404, statusText: "Not Found", data: null, internal: false }}
            />
          ),
        },
      ],
      { initialEntries: ["/brands/missing"] },
    );
    render(<RouterProvider router={error404Router} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Không tìm thấy thương hiệu" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách thương hiệu" }),
    ).toHaveAttribute("href", "/brands");

    cleanup();
    const error503Router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <BrandDetailErrorBoundary
              params={{ slug: "atelier-mira" }}
              error={{ status: 503, statusText: "Service Unavailable", data: null, internal: false }}
            />
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );
    render(<RouterProvider router={error503Router} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách thương hiệu" }),
    ).toHaveAttribute("href", "/brands");
  });

  it("gắn liên kết BRANDS trên StorefrontHeader và Thương hiệu trên StorefrontFooter", () => {
    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <>
              <StorefrontHeader user={null} />
              <StorefrontFooter />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);
    expect(screen.getByRole("link", { name: "BRANDS" })).toHaveAttribute("href", "/brands");
    expect(screen.getByRole("link", { name: "Thương hiệu" })).toHaveAttribute("href", "/brands");
  });
});
