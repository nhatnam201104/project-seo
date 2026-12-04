import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, createRoutesStub, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const categoryApi = vi.hoisted(() => ({
  listCategories: vi.fn(),
  getCategoryTree: vi.fn(),
  getCategoryBySlug: vi.fn(),
}));

const productApi = vi.hoisted(() => ({
  listProducts: vi.fn(),
  getProductFacets: vi.fn(),
}));

const cartApi = vi.hoisted(() => ({
  getSavedItems: vi.fn(),
}));

const createPublicServerApiMock = vi.hoisted(() => vi.fn(() => ({})));
const getAuthMock = vi.hoisted(() =>
  vi.fn(async () => ({
    user: null as { id: string; email: string } | null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null as string | null,
  })),
);

vi.mock("~/features/admin-categories/api/category.api", () => categoryApi);
vi.mock("~/features/admin-products/api/product.api", () => productApi);
vi.mock("~/features/cart/api/cart.api", () => cartApi);
vi.mock("~/lib/http.server", () => ({
  createPublicServerApi: createPublicServerApiMock,
}));
vi.mock("~/lib/auth.server", () => ({
  getAuth: getAuthMock,
}));

import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type {
  CategoryDetail,
  CategoryItem,
  CategoryTreeNode,
} from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import { StorefrontCategoryDirectory } from "~/features/storefront-categories/components/StorefrontCategoryDirectory";
import {
  buildCategoryDetailJsonLd,
  buildCategoryDetailMeta,
  buildCategoryListMeta,
  parseCategoryProductQuery,
  parseStorefrontCategoryQuery,
} from "~/features/storefront-categories/lib/storefront-category-query";
import { loader as rootLoader } from "~/root";
import {
  loader as categoriesLoader,
  meta as categoriesMeta,
} from "~/routes/categories";
import CategoryDetailRoute, {
  ErrorBoundary as CategoryDetailErrorBoundary,
  loader as categoryDetailLoader,
  meta as categoryDetailMeta,
} from "~/routes/categories.$slug";

function unwrapLoaderResult<T>(value: T | { data: T }): T {
  if (value && typeof value === "object" && "data" in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

const ROOT_ID = "11111111-1111-4111-8111-111111111111";
const CHILD_ID = "22222222-2222-4222-8222-222222222222";
const GRAND_ID = "33333333-3333-4333-8333-333333333333";

const sampleCategoryItem: CategoryItem = {
  id: ROOT_ID,
  name: "Mắt kính",
  slug: "mat-kinh",
  parent_id: null,
  path: "/1/",
  depth: 1,
  image_url: "https://cdn.projectsale.vn/categories/mat-kinh.webp",
  meta_title: "Mắt kính chính hãng — ProjectSale",
  meta_description: "Khám phá bộ sưu tập mắt kính tối giản tại ProjectSale.",
  status: "ACTIVE",
  product_count: 14,
  created_at: "2026-12-01T02:00:00Z",
  updated_at: "2026-12-01T03:00:00Z",
};

const sampleChildItem: CategoryItem = {
  id: CHILD_ID,
  name: "Kính râm",
  slug: "kinh-ram",
  parent_id: ROOT_ID,
  path: "/1/2/",
  depth: 2,
  image_url: "/images/categories/kinh-ram.webp",
  meta_title: null,
  meta_description: "Kính râm chống UV400 bảo vệ mắt tối ưu.",
  status: "ACTIVE",
  product_count: 6,
  created_at: "2026-12-01T02:10:00Z",
  updated_at: "2026-12-01T03:10:00Z",
};

const sampleTree: CategoryTreeNode[] = [
  {
    ...sampleCategoryItem,
    children: [
      {
        ...sampleChildItem,
        children: [
          {
            id: GRAND_ID,
            name: "Kính râm phân cực",
            slug: "kinh-ram-phan-cuc",
            parent_id: CHILD_ID,
            path: "/1/2/3/",
            depth: 3,
            image_url: null,
            meta_title: null,
            meta_description: null,
            status: "ACTIVE",
            product_count: 3,
            created_at: "2026-12-01T02:20:00Z",
            updated_at: "2026-12-01T03:20:00Z",
            children: [],
          },
        ],
      },
    ],
  },
];

const sampleDetail: CategoryDetail = {
  ...sampleCategoryItem,
  breadcrumb: [{ id: ROOT_ID, name: "Mắt kính", slug: "mat-kinh" }],
  children: [sampleChildItem],
};

const sampleFacets: ProductFacets = {
  categories: [
    {
      id: ROOT_ID,
      slug: "mat-kinh",
      name: "Mắt kính",
      path: "/1/",
      depth: 0,
      count: 28,
    },
    {
      id: CHILD_ID,
      slug: "kinh-ram",
      name: "Kính râm",
      path: "/1/2/",
      depth: 1,
      count: 9,
    },
  ],
  brands: [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
      slug: "atelier-mira",
      name: "Atelier Mira",
      count: 6,
    },
  ],
  colors: [{ value: "Đen hổ phách", count: 6 }],
  materials: [{ value: "Acetate", count: 7 }],
  face_tags: [{ value: "Mặt tròn", count: 8 }],
  genders: [{ value: "UNISEX", count: 12 }],
  price_range: { min: 490_000, max: 3_290_000 },
  stock: { in_stock_count: 17, out_of_stock_count: 1 },
};

const sampleProducts: ProductListItem[] = [
  {
    id: "44444444-4444-4444-8444-000000000001",
    slug: "kinh-ram-mira-acetate",
    name: "Kính râm Mira Acetate",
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
        id: "var-cat-1",
        sku: "CAT-48",
        color: "Đen hổ phách",
        size: "48□20",
        material: "Acetate",
        lens_option: "Chống tia UV",
        price: 1_290_000,
        in_stock: true,
      },
    ],
    min_price: 1_290_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 5,
    in_stock: true,
    variant_count: 3,
    status: "ACTIVE",
    brand: {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
      name: "Atelier Mira",
      slug: "atelier-mira",
    },
    category: {
      id: CHILD_ID,
      name: "Kính râm",
      slug: "kinh-ram",
    },
    created_at: "2026-12-01T02:00:00Z",
    updated_at: "2026-12-01T03:00:00Z",
  },
];

const sampleSavedItems: SavedItem[] = [
  {
    id: "saved-1",
    product_id: "44444444-4444-4444-8444-000000000001",
    product_slug: "kinh-ram-mira-acetate",
    product_name: "Kính râm Mira Acetate",
    brand_name: "Atelier Mira",
    thumbnail_url: "/landing/panel-shell-800.webp",
    variant_id: "var-cat-1",
    sku: "CAT-48",
    color: "Đen hổ phách",
    size: "48□20",
    lens_option: "Chống tia UV",
    variant_label: "Đen hổ phách · 48□20",
    unit_price: 1_290_000,
    in_stock: true,
    available_stock: 5,
    status: "AVAILABLE",
    saved_at: "2026-12-01T03:00:00Z",
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  getAuthMock.mockResolvedValue({
    user: null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null,
  });
  productApi.listProducts.mockResolvedValue({
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 12,
  });
  productApi.getProductFacets.mockResolvedValue(EMPTY_PRODUCT_FACETS);
  cartApi.getSavedItems.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});

describe("storefront-categories query & Technical SEO metadata", () => {
  it("chuẩn hóa tham số query 1-based sang 0-based và đặt fallback an toàn", () => {
    expect(
      parseStorefrontCategoryQuery(
        new URL(
          "https://projectsale.vn/categories?q=%20Kính%20râm%20&sort=createdAt,desc&page=3&size=24",
        ),
      ),
    ).toEqual({
      q: "Kính râm",
      sort: "createdAt,desc",
      page: 3,
      apiPage: 2,
      size: 24,
    });

    expect(
      parseStorefrontCategoryQuery(
        new URL(
          "https://projectsale.vn/categories?sort=invalid&page=0&size=999",
        ),
      ),
    ).toEqual({
      q: "",
      sort: "name,asc",
      page: 1,
      apiPage: 0,
      size: 12,
    });
  });

  it("xuất đúng title, description, canonical, OpenGraph và noindex, follow khi có q hoặc sort khác mặc định", () => {
    const defaultMeta = buildCategoryListMeta({
      origin: "https://projectsale.vn",
      q: "",
      sort: "name,asc",
      page: 1,
    });
    expect(defaultMeta).toContainEqual({
      title: "Danh mục sản phẩm — ProjectSale",
    });
    expect(defaultMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories",
    });
    expect(defaultMeta).toContainEqual({
      property: "og:title",
      content: "Danh mục sản phẩm — ProjectSale",
    });
    expect(defaultMeta).toContainEqual({
      property: "og:type",
      content: "website",
    });
    expect(
      defaultMeta.some((item) => "name" in item && item.name === "robots"),
    ).toBe(false);

    const pagedMeta = buildCategoryListMeta({
      origin: "https://projectsale.vn",
      q: "",
      sort: "name,asc",
      page: 2,
    });
    expect(pagedMeta).toContainEqual({
      title: "Danh mục sản phẩm — Trang 2 — ProjectSale",
    });
    expect(pagedMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories?page=2",
    });
    expect(
      pagedMeta.some((item) => "name" in item && item.name === "robots"),
    ).toBe(false);

    const filteredMeta = buildCategoryListMeta({
      origin: "https://projectsale.vn",
      q: "Kính râm",
      sort: "name,desc",
      page: 1,
    });
    expect(filteredMeta).toContainEqual({
      title: 'Tìm "Kính râm" — Danh mục sản phẩm — ProjectSale',
    });
    expect(filteredMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories",
    });
    expect(filteredMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("xuất đúng SEO metadata cho trang chi tiết, hỗ trợ page & hasSubFilters và JSON-LD không có aggregateRating", () => {
    const withSeo = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: sampleDetail,
    });
    expect(withSeo).toContainEqual({
      title: "Mắt kính chính hãng — ProjectSale",
    });
    expect(withSeo).toContainEqual({
      name: "description",
      content: "Khám phá bộ sưu tập mắt kính tối giản tại ProjectSale.",
    });
    expect(withSeo).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/mat-kinh",
    });
    expect(withSeo).toContainEqual({
      property: "og:image",
      content: "https://cdn.projectsale.vn/categories/mat-kinh.webp",
    });
    expect(
      withSeo.some((item) => "name" in item && item.name === "robots"),
    ).toBe(false);

    const pagedClean = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: sampleDetail,
      page: 2,
      hasSubFilters: false,
    });
    const pagedTitle = pagedClean.find((item) => "title" in item) as
      | { title: string }
      | undefined;
    expect(pagedTitle?.title).toContain("— Trang 2");
    expect(pagedClean).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/mat-kinh?page=2",
    });
    expect(
      pagedClean.some((item) => "name" in item && item.name === "robots"),
    ).toBe(false);

    const filteredSub = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: sampleDetail,
      page: 2,
      hasSubFilters: true,
    });
    const filteredTitle = filteredSub.find((item) => "title" in item) as
      | { title: string }
      | undefined;
    expect(filteredTitle?.title).not.toContain("Trang 2");
    expect(filteredSub).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/mat-kinh",
    });
    expect(filteredSub).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    const fallbackSeo = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: {
        ...sampleDetail,
        image_url: "/images/categories/kinh-ram.webp",
        meta_title: null,
        meta_description: null,
      },
    });
    expect(fallbackSeo).toContainEqual({
      title: "Mắt kính — Danh mục sản phẩm — ProjectSale",
    });
    expect(fallbackSeo).toContainEqual({
      property: "og:image",
      content: "https://projectsale.vn/images/categories/kinh-ram.webp",
    });

    const unsafeImageSeo = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: {
        ...sampleDetail,
        image_url: "javascript:alert(1)",
      },
    });
    expect(
      unsafeImageSeo.some(
        (item) => "property" in item && item.property === "og:image",
      ),
    ).toBe(false);

    const jsonLd = buildCategoryDetailJsonLd({
      origin: "https://projectsale.vn",
      category: sampleDetail,
      products: sampleProducts,
    });
    const serialized = serializeJsonLd(jsonLd);
    expect(serialized).toContain('"@type":"BreadcrumbList"');
    expect(serialized).toContain('"@type":"ItemList"');
    expect(serialized).not.toContain("aggregateRating");
  });
});

describe("routes/categories, routes/categories.$slug & root.tsx SSR loaders", () => {
  it("loader /categories gọi listCategories, getCategoryTree và getProductFacets khi không lọc, fallback facets rỗng khi lỗi", async () => {
    const pageData = {
      content: [sampleCategoryItem],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    };
    categoryApi.listCategories.mockResolvedValue(pageData);
    categoryApi.getCategoryTree.mockResolvedValue(sampleTree);
    productApi.getProductFacets.mockResolvedValue(sampleFacets);

    const unfiltered = await categoriesLoader({
      request: new Request("https://projectsale.vn/categories"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/categories"),
      pattern: "/categories",
    });

    expect(createPublicServerApiMock).toHaveBeenCalledOnce();
    expect(categoryApi.listCategories).toHaveBeenCalledWith(
      expect.anything(),
      { q: undefined, sort: "name,asc", page: 0, size: 12 },
      expect.anything(),
    );
    expect(categoryApi.getCategoryTree).toHaveBeenCalledOnce();
    expect(productApi.getProductFacets).toHaveBeenCalledOnce();
    expect(unfiltered.tree).toEqual(sampleTree);
    expect(unfiltered.facets).toEqual(sampleFacets);
    expect(unfiltered.loadError).toBeNull();

    vi.clearAllMocks();
    categoryApi.listCategories.mockResolvedValue(pageData);
    productApi.getProductFacets.mockRejectedValue(new Error("FACETS_DOWN"));

    const filtered = await categoriesLoader({
      request: new Request("https://projectsale.vn/categories?q=kinh&page=2"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/categories?q=kinh&page=2"),
      pattern: "/categories",
    });

    expect(categoryApi.listCategories).toHaveBeenCalledWith(
      expect.anything(),
      { q: "kinh", sort: "name,asc", page: 1, size: 12 },
      expect.anything(),
    );
    expect(categoryApi.getCategoryTree).not.toHaveBeenCalled();
    expect(filtered.tree).toEqual([]);
    expect(filtered.facets).toEqual(EMPTY_PRODUCT_FACETS);
    expect(filtered.loadError).toBeNull();
    const routeMeta = categoriesMeta({ loaderData: filtered } as never);
    expect(routeMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("loader /categories xử lý lỗi backend êm ái thay vì crash 500", async () => {
    categoryApi.listCategories.mockRejectedValue(new Error("ECONNREFUSED"));
    categoryApi.getCategoryTree.mockRejectedValue(new Error("ECONNREFUSED"));
    productApi.getProductFacets.mockRejectedValue(new Error("ECONNREFUSED"));

    const res = await categoriesLoader({
      request: new Request("https://projectsale.vn/categories"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/categories"),
      pattern: "/categories",
    });

    expect(res.pageData.content).toEqual([]);
    expect(res.tree).toEqual([]);
    expect(res.facets).toEqual(EMPTY_PRODUCT_FACETS);
    expect(res.loadError).toBeTruthy();
  });

  it("loader /categories/:slug nạp song song danh mục + sản phẩm + facets + wishlist khi đăng nhập, khóa category=slug và xử lý lỗi 404/503/API sản phẩm", async () => {
    categoryApi.getCategoryBySlug.mockResolvedValueOnce(sampleDetail);
    productApi.listProducts.mockResolvedValueOnce({
      content: sampleProducts,
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    });
    productApi.getProductFacets.mockResolvedValueOnce(sampleFacets);

    const guestRaw = await categoryDetailLoader({
      request: new Request(
        "https://projectsale.vn/categories/mat-kinh?category=hacked&sort=ratingAvg,desc&inStock=true",
      ),
      params: { slug: "mat-kinh" },
      context: {} as never,
      url: new URL(
        "https://projectsale.vn/categories/mat-kinh?category=hacked&sort=ratingAvg,desc&inStock=true",
      ),
      pattern: "/categories/:slug",
    });
    const guestOk = unwrapLoaderResult(guestRaw);

    expect(guestOk.category.slug).toBe("mat-kinh");
    expect(guestOk.query.category).toBe("mat-kinh");
    expect(guestOk.query.sort).toBe("createdAt,desc");
    expect(guestOk.pageData.content).toEqual(sampleProducts);
    expect(guestOk.facets).toEqual(sampleFacets);
    expect(guestOk.savedItems).toBeNull();
    expect(guestOk.productsLoadError).toBeNull();
    expect(productApi.listProducts).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        category: "mat-kinh",
        inStock: true,
        sort: "createdAt,desc",
        page: 0,
        size: 12,
      }),
      expect.anything(),
    );
    expect(cartApi.getSavedItems).not.toHaveBeenCalled();

    const filteredMeta = categoryDetailMeta({ loaderData: guestOk } as never);
    expect(filteredMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/mat-kinh",
    });
    expect(filteredMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    vi.clearAllMocks();
    getAuthMock.mockResolvedValueOnce({
      user: { id: "user-1", email: "user@projectsale.vn" },
      isAuthenticated: true,
      client: {} as never,
      commit: async () => "ps_session=fresh",
    });
    categoryApi.getCategoryBySlug.mockResolvedValueOnce(sampleDetail);
    productApi.listProducts.mockResolvedValueOnce({
      content: sampleProducts,
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    });
    productApi.getProductFacets.mockResolvedValueOnce(sampleFacets);
    cartApi.getSavedItems.mockResolvedValueOnce(sampleSavedItems);

    const authedRaw = await categoryDetailLoader({
      request: new Request("https://projectsale.vn/categories/mat-kinh"),
      params: { slug: "mat-kinh" },
      context: {} as never,
      url: new URL("https://projectsale.vn/categories/mat-kinh"),
      pattern: "/categories/:slug",
    });
    const authedOk = unwrapLoaderResult(authedRaw);
    expect(cartApi.getSavedItems).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(AbortSignal),
    );
    expect(authedOk.savedItems).toEqual(sampleSavedItems);
    const cookieHeader = new Headers(
      (authedRaw as { init?: ResponseInit }).init?.headers,
    ).get("set-cookie");
    expect(cookieHeader).toBe("ps_session=fresh");

    vi.clearAllMocks();
    categoryApi.getCategoryBySlug.mockResolvedValueOnce(sampleDetail);
    productApi.listProducts.mockRejectedValueOnce(new Error("PRODUCTS_TIMEOUT"));
    productApi.getProductFacets.mockRejectedValueOnce(new Error("FACETS_DOWN"));

    const partialFail = unwrapLoaderResult(
      await categoryDetailLoader({
        request: new Request("https://projectsale.vn/categories/mat-kinh"),
        params: { slug: "mat-kinh" },
        context: {} as never,
        url: new URL("https://projectsale.vn/categories/mat-kinh"),
        pattern: "/categories/:slug",
      }),
    );
    expect(partialFail.category.slug).toBe("mat-kinh");
    expect(partialFail.pageData.content).toEqual([]);
    expect(partialFail.facets).toEqual(EMPTY_PRODUCT_FACETS);
    expect(partialFail.productsLoadError).toBeTruthy();

    categoryApi.getCategoryBySlug.mockRejectedValueOnce({
      status: 404,
      message: "Không tìm thấy danh mục",
    });

    let thrown404: unknown;
    try {
      await categoryDetailLoader({
        request: new Request("https://projectsale.vn/categories/hidden-child"),
        params: { slug: "hidden-child" },
        context: {} as never,
        url: new URL("https://projectsale.vn/categories/hidden-child"),
        pattern: "/categories/:slug",
      });
    } catch (error) {
      thrown404 = error;
    }

    expect(thrown404).toMatchObject({ init: { status: 404 } });
    expect(categoryDetailMeta({ loaderData: undefined } as never)).toEqual([
      { title: "Không tìm thấy danh mục — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ]);

    categoryApi.getCategoryBySlug.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    let thrown503: unknown;
    try {
      await categoryDetailLoader({
        request: new Request("https://projectsale.vn/categories/mat-kinh"),
        params: { slug: "mat-kinh" },
        context: {} as never,
        url: new URL("https://projectsale.vn/categories/mat-kinh"),
        pattern: "/categories/:slug",
      });
    } catch (error) {
      thrown503 = error;
    }
    expect(thrown503).toMatchObject({ init: { status: 503 } });
  });

  it("root loader nạp navCategories trên storefront, bỏ qua trên /admin/* và fallback [] khi API lỗi", async () => {
    categoryApi.getCategoryTree.mockResolvedValueOnce(sampleTree);

    const homeRes = await rootLoader({
      request: new Request("https://projectsale.vn/"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/"),
      pattern: "/",
    });
    expect(homeRes.data.navCategories).toEqual(sampleTree);

    vi.clearAllMocks();
    const adminRes = await rootLoader({
      request: new Request("https://projectsale.vn/admin/categories"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/admin/categories"),
      pattern: "/admin/categories",
    });
    expect(categoryApi.getCategoryTree).not.toHaveBeenCalled();
    expect(adminRes.data.navCategories).toEqual([]);

    vi.clearAllMocks();
    categoryApi.getCategoryTree.mockRejectedValueOnce(new Error("ETIMEDOUT"));
    const fallbackRes = await rootLoader({
      request: new Request("https://projectsale.vn/"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/"),
      pattern: "/",
    });
    expect(fallbackRes.data.navCategories).toEqual([]);
  });
});

describe("Storefront Category UI & Dynamic Header/Footer Navigation", () => {
  it("render StorefrontCategoryDirectory dạng Unified Grouped Showcase mặc định, Flat Grid khi lọc, đếm cộng gộp từ facets và 0 chuỗi kỹ thuật", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/categories",
          element: (
            <StorefrontCategoryDirectory
              pageData={{
                content: [sampleCategoryItem],
                totalElements: 24,
                totalPages: 2,
                number: 0,
                size: 12,
              }}
              tree={sampleTree}
              facets={sampleFacets}
              query={{
                q: "",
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
      { initialEntries: ["/categories"] },
    );

    const { container } = render(<RouterProvider router={router} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Danh mục sản phẩm" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("search", { name: "Lọc và tìm kiếm danh mục" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Tìm danh mục")).toBeNull();
    expect(screen.queryByRole("link", { name: "Đặt lại" })).toBeNull();

    const showcase = screen.getByTestId("category-grouped-showcase");
    expect(showcase).toBeInTheDocument();
    expect(screen.queryByTestId("category-flat-grid")).toBeNull();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang danh mục" }),
    ).toBeNull();

    expect(
      showcase.querySelector('a[href="/categories/mat-kinh"]'),
    ).not.toBeNull();
    expect(
      showcase.querySelector('a[href="/categories/kinh-ram"]'),
    ).not.toBeNull();
    expect(
      showcase.querySelector('a[href="/categories/kinh-ram-phan-cuc"]'),
    ).not.toBeNull();
    expect(within(showcase).getByText(/\b28\b/)).toBeInTheDocument();

    const pageText = document.body.textContent ?? "";
    expect(pageText).not.toContain("CATEGORY DIRECTORY / PROJECTSALE");
    expect(pageText).not.toContain("TAXONOMY / CÂY PHÂN CẤP");
    expect(pageText).not.toContain("sản phẩm liên kết");
    expect(pageText).not.toMatch(/Cấp\s*\d/i);
    expect(pageText).not.toContain("/mat-kinh");

    cleanup();
    const flatRouter = createMemoryRouter(
      [
        {
          path: "/categories",
          element: (
            <StorefrontCategoryDirectory
              pageData={{
                content: [sampleCategoryItem],
                totalElements: 24,
                totalPages: 2,
                number: 0,
                size: 12,
              }}
              tree={sampleTree}
              facets={sampleFacets}
              query={{
                q: "kinh",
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
      { initialEntries: ["/categories?q=kinh"] },
    );
    render(<RouterProvider router={flatRouter} />);

    expect(screen.queryByTestId("category-grouped-showcase")).toBeNull();
    const flatGrid = screen.getByTestId("category-flat-grid");
    expect(flatGrid).toBeInTheDocument();
    expect(within(flatGrid).getByText(/\b28\b/)).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Phân trang danh mục" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Trang sau/ })).toHaveAttribute(
      "href",
      "/categories?q=kinh&page=2",
    );
    expect(screen.getByText(/Từ khóa: “kinh”/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Đặt lại" })).toHaveAttribute(
      "href",
      "/categories",
    );

    const thumbImg = screen.getByRole("img", { name: "Mắt kính" });
    fireEvent.error(thumbImg);
    expect(screen.queryByRole("img", { name: "Mắt kính" })).toBeNull();
    expect(screen.getByText("MK")).toBeInTheDocument();

    cleanup();
    const emptySearchRouter = createMemoryRouter(
      [
        {
          path: "/categories",
          element: (
            <StorefrontCategoryDirectory
              pageData={{
                content: [],
                totalElements: 0,
                totalPages: 0,
                number: 0,
                size: 12,
              }}
              tree={sampleTree}
              facets={sampleFacets}
              query={{
                q: "khong-ton-tai",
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
      { initialEntries: ["/categories?q=khong-ton-tai"] },
    );
    render(<RouterProvider router={emptySearchRouter} />);
    expect(
      screen.getByRole("link", { name: "Đặt lại bộ lọc" }),
    ).toHaveAttribute("href", "/categories");

    cleanup();
    const errorRouter = createMemoryRouter(
      [
        {
          path: "/categories",
          element: (
            <StorefrontCategoryDirectory
              pageData={{
                content: [],
                totalElements: 0,
                totalPages: 0,
                number: 0,
                size: 12,
              }}
              tree={[]}
              facets={EMPTY_PRODUCT_FACETS}
              query={{
                q: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              loadError="Không thể tải danh mục"
            />
          ),
        },
      ],
      { initialEntries: ["/categories"] },
    );
    render(<RouterProvider router={errorRouter} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  });

  it("render StorefrontCategoryDetail với Hero split, In-page PLP, JSON-LD route và ErrorBoundary 404/503 ấm áp không mã mono", async () => {
    const query = parseCategoryProductQuery(
      new URL("https://projectsale.vn/categories/mat-kinh"),
      "mat-kinh",
    );

    const detailRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={sampleDetail}
                pageData={{
                  content: sampleProducts,
                  totalElements: 1,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                query={query}
                facets={sampleFacets}
                productsLoadError={null}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/mat-kinh"] },
    );
    const { container } = render(<RouterProvider router={detailRouter} />);

    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Mắt kính" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("category-hero")).toHaveAttribute(
      "data-hero-layout",
      "split",
    );
    const childrenStrip = screen.getByTestId("category-children-strip");
    expect(
      childrenStrip.querySelector('a[href="/categories/kinh-ram"]'),
    ).not.toBeNull();
    expect(screen.queryByTestId("category-sibling-pills")).toBeNull();
    expect(screen.getByTestId("category-product-grid")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bộ lọc/ })).toBeInTheDocument();
    expect(screen.getByLabelText("Sắp xếp sản phẩm")).toBeInTheDocument();

    const detailText = document.body.textContent ?? "";
    expect(detailText).not.toContain("Điều hướng nhanh");
    expect(detailText).not.toContain("CATEGORY / PROJECTSALE");
    expect(detailText).not.toContain("SLUG:");
    expect(detailText).not.toContain("sản phẩm liên kết");
    expect(detailText).not.toMatch(/Cấp\s*\d/i);
    expect(container.querySelector(".plp-card__rating")).toBeNull();
    expect(screen.queryByText(/★/)).toBeNull();
    expect(
      within(screen.getByTestId("category-product-grid")).queryByText("Còn hàng"),
    ).toBeNull();
    const quickChips = screen.getByRole("navigation", { name: "Lọc nhanh" });
    expect(within(quickChips).getByRole("link", { name: "Còn hàng" })).toHaveAttribute(
      "href",
      "/categories/mat-kinh?inStock=true",
    );

    cleanup();
    const RouteStub = createRoutesStub([
      {
        path: "/categories/:slug",
        loader: () => ({
          category: sampleDetail,
          pageData: {
            content: sampleProducts,
            totalElements: 1,
            totalPages: 1,
            number: 0,
            size: 12,
          },
          query,
          facets: sampleFacets,
          savedItems: null,
          origin: "https://projectsale.vn",
          productsLoadError: null,
        }),
        HydrateFallback: () => null,
        Component: CategoryDetailRoute,
      },
    ]);
    const { container: routeContainer } = render(
      <CartProvider isAuthenticated={false}>
        <RouteStub initialEntries={["/categories/mat-kinh"]} />
      </CartProvider>,
    );
    await waitFor(() => {
      expect(
        routeContainer.querySelector('script[type="application/ld+json"]'),
      ).not.toBeNull();
    });
    const ldText =
      routeContainer.querySelector('script[type="application/ld+json"]')
        ?.textContent ?? "";
    expect(ldText).toContain("BreadcrumbList");
    expect(ldText).toContain("ItemList");
    expect(ldText).not.toContain("aggregateRating");

    cleanup();
    const error404Router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CategoryDetailErrorBoundary
              params={{ slug: "missing" }}
              error={{
                status: 404,
                statusText: "Not Found",
                data: null,
                internal: false,
              }}
            />
          ),
        },
      ],
      { initialEntries: ["/categories/missing"] },
    );
    const { container: err404Container } = render(
      <RouterProvider router={error404Router} />,
    );
    expect(err404Container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách danh mục" }),
    ).toHaveAttribute("href", "/categories");
    expect(document.body.textContent ?? "").not.toContain("DANH MỤC / 404");
    expect(document.body.textContent ?? "").not.toContain("CATEGORY / 404");

    cleanup();
    const error503Router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CategoryDetailErrorBoundary
              params={{ slug: "mat-kinh" }}
              error={{
                status: 503,
                statusText: "Service Unavailable",
                data: null,
                internal: false,
              }}
            />
          ),
        },
      ],
      { initialEntries: ["/categories/mat-kinh"] },
    );
    const { container: err503Container } = render(
      <RouterProvider router={error503Router} />,
    );
    expect(err503Container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách danh mục" }),
    ).toHaveAttribute("href", "/categories");
    expect(document.body.textContent ?? "").not.toContain(
      "DANH MỤC / LỖI TẠM THỜI",
    );
  });

  it("StorefrontHeader & StorefrontFooter render tree động trỏ /categories/:slug và fallback /categories khi rỗng", async () => {
    const user = userEvent.setup();
    const headerTree: CategoryTreeNode[] = [
      {
        ...sampleCategoryItem,
        id: "cat-gong-kinh",
        name: "Gọng kính",
        slug: "gong-kinh",
        children: [
          {
            ...sampleChildItem,
            id: "cat-gong-tron",
            name: "Gọng kính tròn",
            slug: "gong-kinh-tron",
            parent_id: "cat-gong-kinh",
            children: [],
          },
          {
            ...sampleChildItem,
            id: "cat-kinh-ram",
            name: "Kính râm",
            slug: "kinh-ram",
            parent_id: "cat-gong-kinh",
            children: [],
          },
        ],
      },
    ];
    const populatedRouter = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <>
              <StorefrontHeader user={null} categories={headerTree} />
              <StorefrontFooter categories={sampleTree} />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={populatedRouter} />);

    await user.hover(screen.getByTestId("sf-nav-gong-kinh"));
    const megaMenu = screen.getByTestId("sf-mega-menu");
    expect(
      within(megaMenu).getByRole("link", { name: "Gọng kính tròn" }),
    ).toHaveAttribute("href", "/categories/gong-kinh-tron");
    expect(
      within(megaMenu).getByRole("link", { name: "Kính râm" }),
    ).toHaveAttribute("href", "/categories/kinh-ram");

    const populatedFooterCategories = within(
      screen.getByRole("contentinfo"),
    ).getByRole("region", { name: /^Danh mục$/ });
    expect(
      within(populatedFooterCategories).getByRole("link", { name: "Mắt kính" }),
    ).toHaveAttribute("href", "/categories/mat-kinh");

    cleanup();
    const emptyRouter = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <>
              <StorefrontHeader user={null} categories={[]} />
              <StorefrontFooter categories={[]} />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={emptyRouter} />);

    await user.hover(screen.getByTestId("sf-nav-gong-kinh"));
    const fallbackMenu = screen.getByTestId("sf-mega-menu");
    expect(
      within(fallbackMenu).getByRole("link", { name: /Tất cả Gọng kính/ }),
    ).toHaveAttribute("href", "/categories/gong-kinh");
    expect(
      within(fallbackMenu).getByRole("link", { name: "Tất cả sản phẩm" }),
    ).toHaveAttribute("href", "/products");

    const footerCategories = within(screen.getByRole("contentinfo")).getByRole(
      "region",
      { name: /^Danh mục$/ },
    );
    expect(
      within(footerCategories).getByRole("link", { name: "Tất cả danh mục" }),
    ).toHaveAttribute("href", "/categories");
  });
});
