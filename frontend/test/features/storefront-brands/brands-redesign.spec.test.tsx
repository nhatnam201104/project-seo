import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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

const getCategoryTreeMock = vi.hoisted(() => vi.fn());

const listProductsMock = vi.hoisted(() => vi.fn());

const createPublicServerApiMock = vi.hoisted(() => vi.fn(() => ({})));

vi.mock("~/features/admin-brands/api/brand.api", () => brandApiMock);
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

import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandDetailJsonLd,
  buildBrandListJsonLd,
  buildBrandListMeta,
  buildStorefrontBrandsHref,
  deriveBrandCategoryLines,
  deriveBrandMinPrice,
  parseStorefrontBrandQuery,
  STOREFRONT_BRAND_SORT_OPTIONS,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { links as rootLinks } from "~/root";
import { loader as brandsLoader, meta as brandsMeta } from "~/routes/brands";
import {
  ErrorBoundary as BrandDetailErrorBoundary,
  loader as brandDetailLoader,
} from "~/routes/brands.$slug";

const ROOT_CATEGORIES: BrandCategoryLine[] = [
  { slug: "gong-kinh", name: "Gọng kính" },
  { slug: "kinh-mat", name: "Kính mát" },
  { slug: "trong-kinh", name: "Tròng kính" },
  { slug: "phu-kien-mat-kinh", name: "Phụ kiện mắt kính" },
];

const CATEGORY_TREE: CategoryTreeNode[] = [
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
    product_count: 10,
    created_at: null,
    updated_at: null,
    children: [
      {
        id: "cat-1-1",
        name: "Gọng kính tròn",
        slug: "gong-kinh-tron",
        parent_id: "cat-1",
        path: "/1/2/",
        depth: 2,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 5,
        created_at: null,
        updated_at: null,
        children: [],
      },
    ],
  },
  {
    id: "cat-2",
    name: "Kính mát",
    slug: "kinh-mat",
    parent_id: null,
    path: "/3/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 8,
    created_at: null,
    updated_at: null,
    children: [],
  },
  {
    id: "cat-hidden",
    name: "Nháp nội bộ",
    slug: "nhap-noi-bo",
    parent_id: null,
    path: "/9/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "INACTIVE",
    product_count: 1,
    created_at: null,
    updated_at: null,
    children: [],
  },
];

function makeBrand(index: number, overrides?: Partial<BrandItem>): BrandItem {
  const names = [
    "Atelier Mira",
    "Kuro Optics",
    "Ray-Ban",
    "Solen Studio",
    "Verve Eyewear",
  ];
  const slugs = [
    "atelier-mira",
    "kuro-optics",
    "ray-ban",
    "solen-studio",
    "verve-eyewear",
  ];
  const name = names[index % names.length]!;
  const slug = slugs[index % slugs.length]!;
  return {
    id: `aaaaaaaa-aaaa-4aaa-8aaa-00000000000${index + 1}`,
    name,
    slug,
    logo_url: `/landing/brand-${index + 1}.webp`,
    info: `${name} mang đến các thiết kế kính tinh giản chuẩn quang học.`,
    meta_title: `${name} chính hãng — ProjectSale`,
    meta_description: `Khám phá bộ sưu tập ${name} chính hãng tại ProjectSale.`,
    status: "ACTIVE",
    product_count: 5 - (index % 3),
    category_lines: [
      { slug: "gong-kinh", name: "Gọng kính" },
      { slug: "kinh-mat", name: "Kính mát" },
    ],
    preview_products: [
      {
        id: `11111111-1111-4111-8111-0000000000${index + 1}1`,
        slug: `${slug}-gong-kinh-tron`,
        name: `${name} Gọng Tròn Acetate`,
        primary_image_url: "/landing/panel-shell-800.webp",
        min_price: 1_850_000,
        in_stock: true,
      },
      {
        id: `11111111-1111-4111-8111-0000000000${index + 1}2`,
        slug: `${slug}-kinh-mat-uv400`,
        name: `${name} Kính Mát UV400`,
        primary_image_url: "/landing/hero-800.webp",
        min_price: 2_390_000,
        in_stock: true,
      },
    ],
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-01T08:00:00Z",
    ...overrides,
  };
}

function makeProduct(index: number, overrides?: Partial<ProductListItem>): ProductListItem {
  return {
    id: `prod-${index + 1}`,
    slug: `gong-kinh-atelier-${index + 1}`,
    name: `Gọng kính Atelier ${index + 1}`,
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [
      {
        color: "Đen hổ phách",
        image_url: "/landing/panel-shell-800.webp",
        in_stock: true,
      },
      {
        color: "Nâu trà",
        image_url: "/landing/hero-800.webp",
        in_stock: true,
      },
    ],
    quick_variants: [
      {
        id: `var-${index + 1}-1`,
        sku: `SKU-${index + 1}-1`,
        color: "Đen hổ phách",
        size: "48-20",
        material: "Acetate",
        lens_option: "Chống ánh sáng xanh",
        price: 1_650_000 + index * 200_000,
        in_stock: true,
      },
      {
        id: `var-${index + 1}-2`,
        sku: `SKU-${index + 1}-2`,
        color: "Đen hổ phách",
        size: "50-20",
        material: "Acetate",
        lens_option: "Chống ánh sáng xanh",
        price: 1_750_000 + index * 200_000,
        in_stock: true,
      },
      {
        id: `var-${index + 1}-3`,
        sku: `SKU-${index + 1}-3`,
        color: "Nâu trà",
        size: "50-20",
        material: "Acetate",
        lens_option: "Trong suốt",
        price: 1_750_000 + index * 200_000,
        in_stock: true,
      },
    ],
    min_price: 1_650_000 + index * 200_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 14,
    in_stock: true,
    variant_count: 3,
    status: "ACTIVE",
    brand: {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
      name: "Atelier Mira",
      slug: "atelier-mira",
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
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

describe("storefront-brand-query & SEO / JSON-LD contracts", () => {
  it("hỗ trợ tham số category, productCount,desc, buildStorefrontBrandsHref overrides và noindex theo bộ lọc", () => {
    expect(STOREFRONT_BRAND_SORT_OPTIONS.map((opt) => opt.value)).toEqual([
      "name,asc",
      "name,desc",
      "productCount,desc",
      "createdAt,desc",
    ]);

    const parsed = parseStorefrontBrandQuery(
      new URL(
        `https://projectsale.vn/brands?q=%20Mira%20&category=%20gong-kinh%20&sort=productCount,desc&page=2&size=24`,
      ),
    );
    expect(parsed).toEqual({
      q: "Mira",
      category: "gong-kinh",
      sort: "productCount,desc",
      page: 2,
      apiPage: 1,
      size: 24,
    });

    const trimmedCategory = parseStorefrontBrandQuery(
      new URL(`https://projectsale.vn/brands?category=${"a".repeat(150)}`),
    );
    expect(trimmedCategory.category).toHaveLength(120);

    const switchedCategoryHref = buildStorefrontBrandsHref(parsed, 1, {
      category: "kinh-mat",
    });
    expect(switchedCategoryHref).toContain("q=Mira");
    expect(switchedCategoryHref).toContain("category=kinh-mat");
    expect(switchedCategoryHref).toContain("sort=productCount%2Cdesc");
    expect(switchedCategoryHref).not.toContain("page=1");

    const clearedHref = buildStorefrontBrandsHref(parsed, 1, {
      q: "",
      category: "",
      sort: "name,asc",
      size: 12,
    });
    expect(clearedHref).toBe("/brands");

    const categoryMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
      category: "gong-kinh",
      sort: "name,asc",
      page: 1,
    });
    expect(categoryMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
    expect(categoryMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/brands",
    });

    const defaultMeta = buildBrandListMeta({
      origin: "https://projectsale.vn",
      q: "",
      category: "",
      sort: "name,asc",
      page: 1,
    });
    expect(
      defaultMeta.some((item) => "name" in item && item.name === "robots"),
    ).toBe(false);
  });

  it("deriveBrandMinPrice, deriveBrandCategoryLines và JSON-LD xuất đúng cấu trúc, không chứa aggregateRating và chống XSS", () => {
    const products = [
      makeProduct(0, {
        min_price: 2_100_000,
        category: { id: "c2", name: "Kính mát", slug: "kinh-mat" },
      }),
      makeProduct(1, {
        min_price: 1_450_000,
        category: { id: "c1", name: "Gọng kính", slug: "gong-kinh" },
      }),
      makeProduct(2, {
        min_price: 1_850_000,
        category: { id: "c1", name: "Gọng kính", slug: "gong-kinh" },
      }),
    ];

    expect(deriveBrandMinPrice(products)).toBe(1_450_000);
    expect(deriveBrandMinPrice([])).toBeNull();

    const brandWithoutLines = makeBrand(0, { category_lines: undefined });
    const derivedLines = deriveBrandCategoryLines(brandWithoutLines, products);
    expect(derivedLines).toHaveLength(2);
    expect(derivedLines).toEqual(
      expect.arrayContaining([
        { slug: "gong-kinh", name: "Gọng kính" },
        { slug: "kinh-mat", name: "Kính mát" },
      ]),
    );

    const listBlocks = buildBrandListJsonLd({
      origin: "https://projectsale.vn",
      brands: [makeBrand(0, { name: 'Atelier </script> "Mira"' })],
    });
    const listSerialized = serializeJsonLd(listBlocks);
    expect(listSerialized).toContain('"@type":"BreadcrumbList"');
    expect(listSerialized).toContain('"@type":"CollectionPage"');
    expect(listSerialized).toContain('"@type":"ItemList"');
    expect(listSerialized).toContain("\\u003c/script\\u003e");
    expect(listSerialized).not.toContain("</script>");
    expect(listSerialized).not.toContain("aggregateRating");

    const detailBlocks = buildBrandDetailJsonLd({
      origin: "https://projectsale.vn",
      brand: makeBrand(0, { name: "Atelier </script> Mira" }),
      products,
    });
    const detailSerialized = serializeJsonLd(detailBlocks);
    expect(detailSerialized).toContain('"@type":"BreadcrumbList"');
    expect(detailSerialized).toContain('"@type":"Brand"');
    expect(detailSerialized).toContain('"@type":"ItemList"');
    expect(detailSerialized).toContain("\\u003c/script\\u003e");
    expect(detailSerialized).not.toContain("</script>");
    expect(detailSerialized).not.toContain("aggregateRating");
  });
});

describe("routes/brands & routes/brands.$slug SSR loaders", () => {
  it("loader /brands gọi song song listBrands(includePreview=true, category) và getCategoryTree với fallback an toàn", async () => {
    const brands = [makeBrand(0), makeBrand(1)];
    brandApiMock.listBrands.mockResolvedValueOnce({
      content: brands,
      totalElements: 2,
      totalPages: 1,
      number: 0,
      size: 12,
    });
    getCategoryTreeMock.mockResolvedValueOnce(CATEGORY_TREE);

    const res = await brandsLoader({
      request: new Request(
        "https://projectsale.vn/brands?q=mira&category=gong-kinh&sort=productCount,desc",
      ),
      params: {},
      context: {} as never,
      url: new URL(
        "https://projectsale.vn/brands?q=mira&category=gong-kinh&sort=productCount,desc",
      ),
      pattern: "/brands",
    });

    expect(brandApiMock.listBrands).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        q: "mira",
        category: "gong-kinh",
        sort: "productCount,desc",
        includePreview: true,
        page: 0,
        size: 12,
      }),
      expect.anything(),
    );
    expect(getCategoryTreeMock).toHaveBeenCalled();
    expect(res.rootCategories).toEqual([
      { slug: "gong-kinh", name: "Gọng kính" },
      { slug: "kinh-mat", name: "Kính mát" },
    ]);
    expect(res.loadError).toBeNull();

    const routeMeta = brandsMeta({ loaderData: res } as never);
    expect(routeMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    brandApiMock.listBrands.mockResolvedValueOnce({
      content: brands,
      totalElements: 2,
      totalPages: 1,
      number: 0,
      size: 12,
    });
    getCategoryTreeMock.mockRejectedValueOnce(new Error("category tree down"));

    const treeFallback = await brandsLoader({
      request: new Request("https://projectsale.vn/brands"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/brands"),
      pattern: "/brands",
    });
    expect(treeFallback.loadError).toBeNull();
    expect(treeFallback.rootCategories).toEqual([]);
  });

  it("loader /brands/:slug gọi song song sản phẩm nổi bật & thương hiệu khác (loại trừ hãng hiện tại, tối đa 4)", async () => {
    const currentBrand = makeBrand(0);
    const otherBrands = [
      currentBrand,
      makeBrand(1),
      makeBrand(2),
      makeBrand(3),
      makeBrand(4),
    ];
    const products = [makeProduct(0), makeProduct(1)];

    brandApiMock.getBrandBySlug.mockResolvedValueOnce(currentBrand);
    listProductsMock.mockResolvedValueOnce({
      content: products,
      totalElements: 6,
      totalPages: 1,
      number: 0,
      size: 8,
    });
    brandApiMock.listBrands.mockResolvedValueOnce({
      content: otherBrands,
      totalElements: 5,
      totalPages: 1,
      number: 0,
      size: 5,
    });

    const result = await brandDetailLoader({
      request: new Request("https://projectsale.vn/brands/atelier-mira"),
      params: { slug: "atelier-mira" },
      context: {} as never,
      url: new URL("https://projectsale.vn/brands/atelier-mira"),
      pattern: "/brands/:slug",
    });

    expect(brandApiMock.getBrandBySlug).toHaveBeenCalledWith(
      expect.anything(),
      "atelier-mira",
      expect.anything(),
    );
    expect(listProductsMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        brand: "atelier-mira",
        page: 0,
        size: 8,
      }),
      expect.anything(),
    );
    expect(brandApiMock.listBrands).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        sort: "productCount,desc",
        page: 0,
        size: 5,
      }),
      expect.anything(),
    );
    expect(result.productsPage.content).toHaveLength(2);
    expect(result.otherBrands).toHaveLength(4);
    expect(
      result.otherBrands.some((b) => b.slug === "atelier-mira"),
    ).toBe(false);
    expect(result.productsLoadError).toBeNull();

    brandApiMock.getBrandBySlug.mockResolvedValueOnce(currentBrand);
    listProductsMock.mockRejectedValueOnce(new Error("products timeout"));
    brandApiMock.listBrands.mockResolvedValueOnce({
      content: [makeBrand(1)],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 5,
    });

    const partial = await brandDetailLoader({
      request: new Request("https://projectsale.vn/brands/atelier-mira"),
      params: { slug: "atelier-mira" },
      context: {} as never,
      url: new URL("https://projectsale.vn/brands/atelier-mira"),
      pattern: "/brands/:slug",
    });
    expect(partial.brand.slug).toBe("atelier-mira");
    expect(partial.productsPage.content).toEqual([]);
    expect(partial.productsLoadError).toBeTruthy();
  });
});

describe("StorefrontBrandDirectory UI — Warm Minimalist Optical v6 Final (3A + 4A + 5A)", () => {
  it("render Editorial Header gọn, bỏ nhãn thô/slug thô/nút Lọc thương hiệu/sao đánh giá/4 cam kết và tự cân lưới lẻ/chẵn", () => {
    const fiveBrands = [
      makeBrand(0),
      makeBrand(1),
      makeBrand(2),
      makeBrand(3),
      makeBrand(4),
    ];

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

    const { container } = render(<RouterProvider router={oddRouter} />);
    expect(screen.getByTestId("storefront-brands-page")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Thương hiệu mắt kính chính hãng",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("brand-directory-count")).toHaveTextContent("5");

    const text = document.body.textContent ?? "";
    expect(text).not.toContain("BRAND DIRECTORY / PROJECTSALE");
    expect(text).not.toContain("/atelier-mira");
    expect(text).not.toContain("★");
    expect(text).not.toContain("⭐");
    expect(
      screen.queryByRole("button", { name: "Lọc thương hiệu" }),
    ).toBeNull();
    expect(text).not.toContain("Bảo hành gọng");

    const grid = screen.getByTestId("brand-showcase-grid");
    expect(grid).toHaveAttribute("data-layout", "odd-featured");
    const cards = screen.getAllByTestId("brand-card");
    expect(cards).toHaveLength(5);
    expect(cards[0]).toHaveAttribute("data-featured", "true");
    expect(cards[0]).toHaveAttribute("data-brand-slug", "atelier-mira");
    expect(cards[1]).toHaveAttribute("data-featured", "false");

    const firstCard = within(cards[0]!);
    expect(firstCard.getByTestId("brand-card-count")).toBeInTheDocument();
    expect(firstCard.getByTestId("brand-card-categories")).toHaveTextContent(
      "Gọng kính",
    );
    const previewLinks = firstCard.getAllByTestId("brand-preview-product");
    expect(previewLinks.length).toBeGreaterThan(0);
    expect(previewLinks.length).toBeLessThanOrEqual(3);
    expect(previewLinks[0]).toHaveAttribute(
      "href",
      "/products/atelier-mira-gong-kinh-tron",
    );
    expect(firstCard.getByTestId("brand-card-cta")).toHaveAttribute(
      "href",
      "/brands/atelier-mira",
    );

    expect(container.querySelectorAll('div[role="button"]')).toHaveLength(0);
    expect(container.querySelectorAll("div[onclick]")).toHaveLength(0);

    cleanup();
    const fourBrands = fiveBrands.slice(0, 4);
    const evenRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: fourBrands,
                totalElements: 4,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              rootCategories={ROOT_CATEGORIES}
              query={{
                q: "",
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
      { initialEntries: ["/brands?category=kinh-mat&sort=productCount,desc"] },
    );

    render(<RouterProvider router={evenRouter} />);
    const evenGrid = screen.getByTestId("brand-showcase-grid");
    expect(evenGrid).toHaveAttribute("data-layout", "even-grid");
    const evenCards = screen.getAllByTestId("brand-card");
    expect(evenCards).toHaveLength(4);
    for (const card of evenCards) {
      expect(card).toHaveAttribute("data-featured", "false");
    }
  });

  it("hỗ trợ tìm kiếm tức thì debounce 300ms, nút xóa nhanh, pill lọc ?category=, sort ?sort= và Empty/Error state", () => {
    vi.useFakeTimers();

    const router = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [makeBrand(0), makeBrand(1)],
                totalElements: 2,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              rootCategories={ROOT_CATEGORIES}
              query={{
                q: "",
                category: "gong-kinh",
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
      { initialEntries: ["/brands?category=gong-kinh"] },
    );

    render(<RouterProvider router={router} />);

    const searchRegion = screen.getByRole("search", {
      name: "Lọc và tìm kiếm thương hiệu",
    });
    expect(searchRegion).toBeInTheDocument();

    const pills = screen.getByTestId("brand-category-pills");
    const allPill = within(pills).getByTestId("brand-category-pill-all");
    expect(allPill.tagName).toBe("A");
    expect(allPill).toHaveAttribute("href", "/brands");

    const activePill = within(pills).getByTestId(
      "brand-category-pill-gong-kinh",
    );
    expect(activePill).toHaveAttribute("aria-current", "true");
    expect(activePill).toHaveAttribute("href", "/brands?category=gong-kinh");

    const sunPill = within(pills).getByTestId("brand-category-pill-kinh-mat");
    expect(sunPill).toHaveAttribute("href", "/brands?category=kinh-mat");

    const searchInput = screen.getByTestId(
      "brand-search-input",
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "kuro" } });

    const clearBtn = screen.getByTestId("brand-search-clear");
    expect(clearBtn).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(router.state.location.search).toContain("q=kuro");
    expect(router.state.location.search).toContain("category=gong-kinh");

    fireEvent.click(screen.getByTestId("brand-search-clear"));
    expect(searchInput.value).toBe("");

    const sortSelect = screen.getByTestId(
      "brand-sort-select",
    ) as HTMLSelectElement;
    fireEvent.change(sortSelect, { target: { value: "productCount,desc" } });
    expect(router.state.location.search).toContain("sort=productCount%2Cdesc");

    vi.useRealTimers();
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
              rootCategories={ROOT_CATEGORIES}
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
    const emptyState = screen.getByTestId("brand-empty-state");
    expect(emptyState).toBeInTheDocument();
    const resetFilters = within(emptyState).getByTestId("brand-reset-filters");
    expect(resetFilters).toHaveTextContent("Xóa bộ lọc");
    fireEvent.click(resetFilters);
    expect(emptyRouter.state.location.pathname).toBe("/brands");
    expect(emptyRouter.state.location.search).toBe("");

    cleanup();
    const errorRouter = createMemoryRouter(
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
              rootCategories={ROOT_CATEGORIES}
              query={{
                q: "",
                category: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
              loadError="Hệ thống đang bận"
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );
    render(<RouterProvider router={errorRouter} />);
    const errorState = screen.getByTestId("brand-error-state");
    expect(errorState).toHaveAttribute("role", "alert");
    expect(
      within(errorState).getByRole("button", { name: "Thử lại" }),
    ).toBeInTheDocument();
  });
});

describe("StorefrontBrandDetail UI — Brand Story Hero (1A), 4–8 SP + Quick-Add (2B) & 404", () => {
  it("render Brand Story Hero chuẩn 1A, thông số dẫn xuất, 4–8 ProductCard 0 sao + Quick-Add Mini-Cart và Thương hiệu khác", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          status: 200,
          cart: {
            items: [],
            subtotal: 1_650_000,
            discount_total: 0,
            final_total: 1_650_000,
            item_count: 1,
            applied_promotion: null,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const brand = makeBrand(0, { product_count: 6 });
    const products = [
      makeProduct(0),
      makeProduct(1, {
        in_stock: false,
        quick_variants: [
          {
            id: "var-oos",
            sku: "SKU-OOS",
            color: "Đen",
            size: "48-20",
            material: "Acetate",
            lens_option: null,
            price: 1_900_000,
            in_stock: false,
          },
        ],
      }),
      makeProduct(2),
      makeProduct(3),
    ];
    const otherBrands = [makeBrand(1), makeBrand(2), makeBrand(3), makeBrand(4)];

    const router = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={brand}
                products={products}
                totalProducts={6}
                otherBrands={otherBrands}
                savedProductIds={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    const { container } = render(<RouterProvider router={router} />);

    expect(
      screen.getByTestId("storefront-brand-detail-page"),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("h1")).toHaveLength(1);

    const hero = screen.getByTestId("brand-story-hero");
    expect(within(hero).getByTestId("brand-story-media")).toBeInTheDocument();
    const panel = within(hero).getByTestId("brand-story-panel");
    const topGroup = within(panel).getByTestId("brand-story-top");
    expect(topGroup).toHaveTextContent("Câu chuyện thương hiệu");
    expect(
      within(topGroup).getByRole("heading", { level: 1, name: "Atelier Mira" }),
    ).toBeInTheDocument();

    const bottomGroup = within(panel).getByTestId("brand-story-bottom");
    const stats = within(bottomGroup).getByTestId("brand-story-stats");
    expect(stats).toHaveTextContent("6 sản phẩm đang bán");
    expect(stats).toHaveTextContent("Giá từ");

    const actions = within(bottomGroup).getByTestId("brand-story-actions");
    expect(
      within(actions).getByRole("link", {
        name: /Xem toàn bộ trên cửa hàng/,
      }),
    ).toHaveAttribute("href", "/products?brand=atelier-mira");
    expect(
      within(actions).getByRole("link", {
        name: /Tất cả thương hiệu/,
      }),
    ).toHaveAttribute("href", "/brands");

    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toContain("OFFICIAL BRAND / PROJECTSALE");
    expect(bodyText).not.toContain("Slug: /atelier-mira");
    expect(bodyText).not.toContain("★");
    expect(bodyText).not.toContain("⭐");

    const featured = screen.getByTestId("brand-featured-products");
    expect(within(featured).getByText("Tạm hết hàng")).toBeInTheDocument();

    const quickAddButtons = within(featured).getAllByRole("button", {
      name: "+ Thêm nhanh",
    });
    expect(quickAddButtons.length).toBeGreaterThan(0);
    fireEvent.click(quickAddButtons[0]!);
    const sizeButton = await within(featured).findByRole("button", {
      name: /48.*20/,
    });
    await act(async () => {
      fireEvent.click(sizeButton);
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "POST" }),
    );

    const otherSection = screen.getByTestId("brand-other-brands");
    expect(otherSection).toHaveTextContent("Khám phá các thương hiệu khác");
    const otherCards = within(otherSection).getAllByTestId("other-brand-card");
    expect(otherCards).toHaveLength(4);
    expect(otherCards[0]).toHaveAttribute("href", "/brands/kuro-optics");

    expect(container.querySelectorAll('div[role="button"]')).toHaveLength(0);
    expect(container.querySelectorAll("div[onclick]")).toHaveLength(0);
  });

  it("hiển thị trạng thái trống sản phẩm, lỗi tải sản phẩm và trang 404 có nút quay lại /brands", () => {
    const brand = makeBrand(0, { product_count: 0 });
    const emptyRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={brand}
                products={[]}
                totalProducts={0}
                otherBrands={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    render(<RouterProvider router={emptyRouter} />);
    const emptyProducts = screen.getByTestId("brand-products-empty");
    expect(
      within(emptyProducts).getByRole("link", { name: /cửa hàng|sản phẩm/i }),
    ).toHaveAttribute("href", "/products");

    cleanup();
    const errorProductsRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={brand}
                products={[]}
                totalProducts={0}
                productsLoadError="Không thể tải sản phẩm"
                otherBrands={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );

    render(<RouterProvider router={errorProductsRouter} />);
    const prodError = screen.getByTestId("brand-products-error");
    expect(prodError).toHaveAttribute("role", "alert");

    cleanup();
    const notFoundRouter = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <BrandDetailErrorBoundary
              params={{ slug: "khong-ton-tai" }}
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
      { initialEntries: ["/brands/khong-ton-tai"] },
    );

    render(<RouterProvider router={notFoundRouter} />);
    expect(
      screen.getByRole("link", { name: /danh sách thương hiệu/i }),
    ).toHaveAttribute("href", "/brands");
  });
});

describe("Warm Minimalist Optical v6 Final CSS & Fonts Invariants (/brands)", () => {
  it("kiểm tra storefront-brands.css dùng khung fluid theo header (--sf-shell-max/--sf-shell-pad, không chặn 1760px), token màu ấm v6 Final, stretch/space-between, responsive 980px và 0 IBM Plex Mono", () => {
    const css = readFileSync(
      resolve(
        __dirname,
        "../../../app/features/storefront-brands/styles/storefront-brands.css",
      ),
      "utf-8",
    );

    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toContain("IBM Plex Mono");
    expect(css).not.toContain("1760px");
    expect(css).toMatch(/\.sf-brands__container\s*\{[^}]*width:\s*min\(var\(--sf-shell-max[^}]*padding-inline:\s*var\(--sf-shell-pad/);
    expect(css).toContain("#f8f6f2");
    expect(css).toContain("#f1ede5");
    expect(css).toContain("#1f2224");
    expect(css).toContain("#46604d");
    expect(css).toContain("24px");
    expect(css).toContain("18px");
    expect(css).toContain("9999px");
    expect(css).toMatch(/align-items:\s*stretch/);
    expect(css).toMatch(/justify-content:\s*space-between/);
    expect(css).toMatch(/aspect-ratio:\s*4\s*\/\s*3/);
    expect(css).toContain("980px");
    expect(css).toContain("prefers-reduced-motion");

    const serializedLinks = JSON.stringify(rootLinks());
    expect(serializedLinks).toContain("Cormorant");
    expect(serializedLinks).toContain("Be");
    expect(serializedLinks).toContain("Vietnam");
  });
});
