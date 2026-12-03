import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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

const getCategoryTreeMock = vi.hoisted(() => vi.fn(async () => []));

const listProductsMock = vi.hoisted(() =>
  vi.fn(async () => ({
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 8,
  })),
);

const createPublicServerApiMock = vi.hoisted(() => vi.fn(() => ({})));

vi.mock("~/features/admin-brands/api/brand.api", () => brandApi);
vi.mock("~/features/admin-categories/api/category.api", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("~/features/admin-categories/api/category.api")
  >();
  return {
    ...actual,
    getCategoryTree: getCategoryTreeMock,
    getPublicCategoryTree: getCategoryTreeMock,
  };
});
vi.mock("~/features/admin-products/api/product.api", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("~/features/admin-products/api/product.api")
  >();
  return {
    ...actual,
    listProducts: listProductsMock,
  };
});
vi.mock("~/lib/http.server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/lib/http.server")>();
  return {
    ...actual,
    createPublicServerApi: createPublicServerApiMock,
  };
});

import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandDetailMeta,
  buildBrandListMeta,
  parseStorefrontBrandQuery,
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

const sampleBrand: BrandItem = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  name: "Ray-Ban",
  slug: "ray-ban",
  logo_url: "https://cdn.projectsale.vn/brands/ray-ban.webp",
  info: "Thương hiệu mắt kính biểu tượng từ 1937.",
  meta_title: "Mắt kính Ray-Ban chính hãng — ProjectSale",
  meta_description: "Khám phá bộ sưu tập gọng và kính mát Ray-Ban chính hãng.",
  status: "ACTIVE",
  product_count: 12,
  created_at: "2026-11-30T10:15:00Z",
  updated_at: "2026-11-30T11:20:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("storefront-brands query & Technical SEO metadata", () => {
  it("chuẩn hóa tham số query 1-based sang 0-based và đặt fallback an toàn", () => {
    expect(
      parseStorefrontBrandQuery(
        new URL(
          "https://projectsale.vn/brands?q=%20Ray-Ban%20&sort=createdAt,desc&page=3&size=24",
        ),
      ),
    ).toEqual({
      q: "Ray-Ban",
      category: "",
      sort: "createdAt,desc",
      page: 3,
      apiPage: 2,
      size: 24,
    });

    expect(
      parseStorefrontBrandQuery(
        new URL(
          "https://projectsale.vn/brands?sort=invalid&page=abc&size=999",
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
  });

  it("xuất đúng title, description, canonical, OpenGraph và noindex, follow khi có q hoặc sort khác mặc định", () => {
    const defaultMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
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

    const filteredMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "Ray",
      sort: "name,desc",
      page: 1,
    });
    expect(filteredMeta).toContainEqual({
      title: 'Tìm "Ray" — Thương hiệu — ProjectSale',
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
      title: "Mắt kính Ray-Ban chính hãng — ProjectSale",
    });
    expect(withSeo).toContainEqual({
      name: "description",
      content: "Khám phá bộ sưu tập gọng và kính mát Ray-Ban chính hãng.",
    });
    expect(withSeo).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands/ray-ban",
    });
    expect(withSeo).toContainEqual({
      property: "og:image",
      content: "https://cdn.projectsale.vn/brands/ray-ban.webp",
    });

    const fallbackSeo = buildBrandDetailMeta({
      origin: "https://projectsale.vn",
      brand: {
        ...sampleBrand,
        logo_url: "/images/brands/ray-ban.png",
        info: null,
        meta_title: null,
        meta_description: null,
      },
    });
    expect(fallbackSeo).toContainEqual({
      title: "Ray-Ban — Thương hiệu mắt kính — ProjectSale",
    });
    expect(fallbackSeo).toContainEqual({
      property: "og:image",
      content: "https://projectsale.vn/images/brands/ray-ban.png",
    });
  });
});

describe("routes/brands & routes/brands.$slug SSR loaders", () => {
  it("loader /brands gọi createPublicServerApi không cần cookie và trả dữ liệu chuẩn", async () => {
    const pageData = {
      content: [sampleBrand],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    };
    brandApi.listBrands.mockResolvedValue(pageData);

    const res = await brandsLoader({
      request: new Request("https://projectsale.vn/brands?q=ray&page=2"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/brands?q=ray&page=2"),
      pattern: "/brands",
    });

    expect(createPublicServerApiMock).toHaveBeenCalledOnce();
    expect(brandApi.listBrands).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        q: "ray",
        sort: "name,asc",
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

  it("loader /brands/:slug trả brand ACTIVE và ném 404 khi slug không tồn tại hoặc INACTIVE", async () => {
    brandApi.getBrandBySlug.mockResolvedValueOnce(sampleBrand);
    brandApi.listBrands.mockResolvedValueOnce({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 5,
    });

    const ok = await brandDetailLoader({
      request: new Request("https://projectsale.vn/brands/ray-ban"),
      params: { slug: "ray-ban" },
      context: {} as never,
      url: new URL("https://projectsale.vn/brands/ray-ban"),
      pattern: "/brands/:slug",
    });

    expect(ok.brand.slug).toBe("ray-ban");
    const detailMeta = brandDetailMeta({ loaderData: ok } as never);
    expect(detailMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands/ray-ban",
    });

    brandApi.getBrandBySlug.mockRejectedValueOnce({
      status: 404,
      message: "Không tìm thấy thương hiệu",
    });

    let thrown: unknown;
    try {
      await brandDetailLoader({
        request: new Request("https://projectsale.vn/brands/hidden-brand"),
        params: { slug: "hidden-brand" },
        context: {} as never,
        url: new URL("https://projectsale.vn/brands/hidden-brand"),
        pattern: "/brands/:slug",
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({ init: { status: 404 } });
  });
});

describe("Storefront Brand UI components & navigation entrypoints", () => {
  it("render StorefrontBrandDirectory với duy nhất 1 thẻ h1, fallback logo lỗi, phân trang và trạng thái rỗng/lỗi", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [sampleBrand],
                totalElements: 24,
                totalPages: 2,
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

    const { container } = render(<RouterProvider router={router} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      container.querySelector('a[href="/brands/ray-ban"]'),
    ).not.toBeNull();
    expect(
      screen.getByRole("link", { name: /Trang sau/ }),
    ).toHaveAttribute("href", "/brands?page=2");

    const logoImg = screen.getByRole("img", { name: "Ray-Ban" });
    fireEvent.error(logoImg);
    expect(screen.queryByRole("img", { name: "Ray-Ban" })).toBeNull();
    expect(screen.getByText("RA")).toBeInTheDocument();

    cleanup();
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
      { initialEntries: ["/brands?q=khong-ton-tai"] },
    );
    render(<RouterProvider router={emptyRouter} />);
    expect(
      screen.getByText("Không tìm thấy thương hiệu phù hợp"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("brand-reset-filters"),
    ).toHaveTextContent("Xóa bộ lọc");
  });

  it("render StorefrontBrandDetail với breadcrumb, duy nhất 1 thẻ h1 và ErrorBoundary 404 có link về /brands", () => {
    const detailRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: <StorefrontBrandDetail brand={sampleBrand} />,
        },
      ],
      { initialEntries: ["/brands/ray-ban"] },
    );
    const { container } = render(<RouterProvider router={detailRouter} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Ray-Ban" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();

    cleanup();
    const errorRouter = createMemoryRouter(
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
    render(<RouterProvider router={errorRouter} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Không tìm thấy thương hiệu" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách thương hiệu" }),
    ).toHaveAttribute("href", "/brands");
  });

  it("gắn liên kết thương hiệu trong Mega Menu & Mobile Drawer của StorefrontHeader và trên StorefrontFooter", () => {
    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <>
              <StorefrontHeader
                user={null}
                navData={{
                  categories: [],
                  brands: [sampleBrand],
                  featuredProducts: [],
                }}
              />
              <StorefrontFooter />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);
    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));
    const megaMenu = screen.getByTestId("sf-mega-menu");
    expect(within(megaMenu).getByRole("link", { name: "Ray-Ban" })).toHaveAttribute(
      "href",
      "/brands/ray-ban",
    );
    expect(
      within(screen.getByRole("contentinfo")).getByRole("link", {
        name: "Thương hiệu",
      }),
    ).toHaveAttribute("href", "/brands");
  });
});
