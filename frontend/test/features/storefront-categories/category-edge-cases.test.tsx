import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryRouter,
  createRoutesStub,
  RouterProvider,
} from "react-router";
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
  buildCategoryCountMap,
  buildCategoryDetailJsonLd,
  buildCategoryDetailMeta,
  buildCategoryProductsHref,
  countActiveCategorySubFilters,
  extractParentPath,
  hasActiveCategorySubFilters,
  parseCategoryProductQuery,
  resolveSiblingCategories,
} from "~/features/storefront-categories/lib/storefront-category-query";
import type { StorefrontProductSort } from "~/features/storefront-products/lib/storefront-product-query";
import CategoryDetailRoute, {
  loader as categoryDetailLoader,
} from "~/routes/categories.$slug";

function unwrapLoaderResult<T>(value: T | { data: T }): T {
  if (value && typeof value === "object" && "data" in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

const THREE_LEVEL_LEAF: CategoryDetail = {
  id: "cat-3-titanium",
  name: "Gọng tròn Titanium",
  slug: "gong-tron-titanium",
  parent_id: "cat-2-metal",
  path: "/1/2/3/",
  depth: 3,
  image_url: "/images/categories/gong-tron-titanium.webp",
  meta_title: null,
  meta_description: "   ",
  status: "ACTIVE",
  product_count: 11,
  created_at: null,
  updated_at: null,
  breadcrumb: [
    { id: "cat-1-frame", name: "Gọng kính", slug: "gong-kinh" },
    { id: "cat-2-metal", name: "Gọng kim loại", slug: "gong-kim-loai" },
    {
      id: "cat-3-titanium",
      name: "Gọng tròn Titanium",
      slug: "gong-tron-titanium",
    },
  ],
  children: [],
};

const ROOT_LEAF_EMPTY: CategoryDetail = {
  id: "cat-root-leaf",
  name: "Dụng cụ vệ sinh",
  slug: "dung-cu-ve-sinh",
  parent_id: null,
  path: "/8/",
  depth: 1,
  image_url: "javascript:alert(1)",
  meta_title: "Dụng cụ vệ sinh kính",
  meta_description: null,
  status: "ACTIVE",
  product_count: 0,
  created_at: null,
  updated_at: null,
  breadcrumb: [],
  children: [],
};

const EDGE_FACETS: ProductFacets = {
  categories: [
    {
      id: "cat-1-frame",
      slug: "gong-kinh",
      name: "Gọng kính",
      path: "/1/",
      depth: 0,
      count: 40,
    },
    {
      id: "cat-2-metal",
      slug: "gong-kim-loai",
      name: "Gọng kim loại",
      path: "/1/2/",
      depth: 1,
      count: 19,
    },
    {
      id: "cat-3-titanium",
      slug: "gong-tron-titanium",
      name: "Gọng tròn Titanium",
      path: "/1/2/3/",
      depth: 2,
      count: 11,
    },
    {
      id: "cat-3-titanium-dup",
      slug: " GONG-TRON-TITANIUM ",
      name: "Gọng tròn Titanium trùng",
      path: "/1/2/3/",
      depth: 2,
      count: 99,
    },
    {
      id: "cat-3-oval",
      slug: "gong-oval-kim-loai",
      name: "Đồi mồi viền mảnh",
      path: "/1/2/4/",
      depth: 2,
      count: -3,
    },
    {
      id: "cat-3-square",
      slug: "gong-chu-nhat-kim-loai",
      name: "Gọng chữ nhật",
      path: "/1/2/5/",
      depth: 2,
      count: Number.NaN,
    },
    {
      id: "cat-cousin",
      slug: "gong-acetate-tron",
      name: "Gọng Acetate tròn",
      path: "/1/9/3/",
      depth: 2,
      count: 7,
    },
    {
      id: "cat-4-child",
      slug: "gong-titanium-nhat",
      name: "Gọng Titanium Nhật",
      path: "/1/2/3/6/",
      depth: 3,
      count: 5,
    },
  ],
  brands: [
    {
      id: "brand-mira",
      slug: "atelier-mira",
      name: "Atelier Mira",
      count: 6,
    },
  ],
  colors: [{ value: "Vàng hồng", count: 4 }],
  materials: [{ value: "Titanium", count: 8 }],
  face_tags: [{ value: "Mặt vuông", count: 5 }],
  genders: [{ value: "UNISEX", count: 10 }],
  lens_options: [
    { value: "Chống ánh sáng xanh", count: 5 },
    { value: "Đổi màu", count: 3 },
  ],
  price_range: { min: 790_000, max: 3_500_000 },
  stock: { in_stock_count: 10, out_of_stock_count: 1 },
};

const SAMPLE_PRODUCT: ProductListItem = {
  id: "prod-edge-1",
  slug: "gong-tron-titanium-mira",
  name: "Gọng tròn Titanium Mira",
  thumbnail_url: "/landing/panel-shell-800.webp",
  secondary_image_url: null,
  color_swatches: [],
  quick_variants: [
    {
      id: "var-edge-1",
      sku: "TI-48",
      color: "Vàng hồng",
      size: "48□20",
      material: "Titanium",
      lens_option: "Chống ánh sáng xanh",
      price: 1_890_000,
      in_stock: true,
    },
  ],
  min_price: 1_890_000,
  gender: "UNISEX",
  has_lens: true,
  warranty_months: 12,
  rating_avg: 5,
  review_count: 3,
  in_stock: true,
  variant_count: 1,
  status: "ACTIVE",
  brand: {
    id: "brand-mira",
    name: "Atelier Mira",
    slug: "atelier-mira",
  },
  category: {
    id: "cat-3-titanium",
    name: "Gọng tròn Titanium",
    slug: "gong-tron-titanium",
  },
  created_at: "2026-12-01T02:00:00Z",
  updated_at: "2026-12-01T03:00:00Z",
};

const SAMPLE_SAVED_ITEMS: SavedItem[] = [
  {
    id: "saved-edge-1",
    product_id: "prod-edge-1",
    product_slug: "gong-tron-titanium-mira",
    product_name: "Gọng tròn Titanium Mira",
    brand_name: "Atelier Mira",
    thumbnail_url: "/landing/panel-shell-800.webp",
    variant_id: "var-edge-1",
    sku: "TI-48",
    color: "Vàng hồng",
    size: "48□20",
    lens_option: "Chống ánh sáng xanh",
    variant_label: "Vàng hồng · 48□20",
    unit_price: 1_890_000,
    in_stock: true,
    available_stock: 4,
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

describe("storefront-category-query edge cases", () => {
  it("buildCategoryCountMap chuẩn hóa count âm, NaN, Infinity, thập phân và bảo toàn số 0 tường minh", () => {
    const map = buildCategoryCountMap({
      ...EMPTY_PRODUCT_FACETS,
      categories: [
        {
          id: "cat-zero",
          slug: "zero-cat",
          name: "Zero",
          path: "/1/",
          depth: 0,
          count: 0,
        },
        {
          id: "cat-neg",
          slug: "neg-cat",
          name: "Neg",
          path: "/2/",
          depth: 0,
          count: -8,
        },
        {
          id: "cat-nan",
          slug: "nan-cat",
          name: "NaN",
          path: "/3/",
          depth: 0,
          count: Number.NaN,
        },
        {
          id: "cat-inf",
          slug: "inf-cat",
          name: "Inf",
          path: "/4/",
          depth: 0,
          count: Number.POSITIVE_INFINITY,
        },
        {
          id: "cat-float",
          slug: "float-cat",
          name: "Float",
          path: "/5/",
          depth: 0,
          count: 7.9,
        },
        {
          id: "",
          slug: "",
          name: "Blank",
          path: "/6/",
          depth: 0,
          count: 3,
        },
      ],
    });

    expect(map.get("cat-zero")).toBe(0);
    expect(map.get("zero-cat")).toBe(0);
    expect(map.get("cat-neg")).toBe(0);
    expect(map.get("cat-nan")).toBe(0);
    expect(map.get("cat-inf")).toBe(0);
    expect(map.get("cat-float")).toBe(7);
    expect(map.has("")).toBe(false);
  });

  it("extractParentPath xử lý slash thừa, khoảng trắng, 4 cấp và các đầu vào lỗi định dạng", () => {
    expect(extractParentPath("  //1//2/  ")).toBe("/1/");
    expect(extractParentPath("1/2/3")).toBe("/1/2/");
    expect(extractParentPath("/1/2/3/4/")).toBe("/1/2/3/");
    expect(extractParentPath("/1")).toBeNull();
    expect(extractParentPath("root")).toBeNull();
    expect(extractParentPath("\t\n  ")).toBeNull();
    expect(extractParentPath("////")).toBeNull();
  });

  it("resolveSiblingCategories với danh mục 3 cấp chỉ giữ cùng parentPath, khử trùng slug, chuẩn hóa count lỗi và sắp xếp tiếng Việt", () => {
    const siblings = resolveSiblingCategories(THREE_LEVEL_LEAF, EDGE_FACETS);

    expect(siblings.map((item) => item.slug)).toEqual([
      "gong-oval-kim-loai",
      "gong-chu-nhat-kim-loai",
      "gong-tron-titanium",
    ]);
    expect(siblings.find((item) => item.slug === "gong-tron-titanium")?.count).toBe(
      11,
    );
    expect(siblings.find((item) => item.slug === "gong-oval-kim-loai")?.count).toBe(
      0,
    );
    expect(
      siblings.find((item) => item.slug === "gong-chu-nhat-kim-loai")?.count,
    ).toBe(0);

    expect(resolveSiblingCategories(ROOT_LEAF_EMPTY, EDGE_FACETS)).toEqual([]);
    expect(
      resolveSiblingCategories(
        { ...THREE_LEVEL_LEAF, path: "" },
        EDGE_FACETS,
      ),
    ).toEqual([]);
  });

  it("parseCategoryProductQuery và buildCategoryProductsHref xử lý biên page, size, giá âm/tràn số, giới hạn lensOption và chặn ratingAvg,desc", () => {
    const manyLenses = Array.from(
      { length: 12 },
      (_, idx) => `Tròng-${idx + 1}-${"x".repeat(70)}`,
    );
    manyLenses[1] = manyLenses[0]!.toLowerCase();

    const dirtyUrl = new URL(
      `https://projectsale.vn/categories/gong-kinh?category=kinh-mat&page=0&size=999&minPrice=-500&maxPrice=999999999999999&inStock=invalid&lensOption=${encodeURIComponent(manyLenses.join(","))}`,
    );
    const parsed = parseCategoryProductQuery(dirtyUrl, "  gong-kinh  ");

    expect(parsed.category).toBe("gong-kinh");
    expect(parsed.page).toBe(1);
    expect(parsed.apiPage).toBe(0);
    expect(parsed.size).toBe(12);
    expect(parsed.minPrice).toBeNull();
    expect(parsed.maxPrice).toBeNull();
    expect(parsed.priceRangeSwapped).toBe(false);
    expect(parsed.inStock).toBeNull();
    expect(parsed.sort).toBe("createdAt,desc");
    expect(parsed.lensOptions).toHaveLength(10);
    expect(parsed.lensOptions?.every((item) => item.length <= 60)).toBe(true);
    expect(countActiveCategorySubFilters(parsed)).toBe(10);
    expect(hasActiveCategorySubFilters(parsed)).toBe(true);

    const downgradedHref = buildCategoryProductsHref("gong-kinh", parsed, {
      lensOptions: [],
      sort: "ratingAvg,desc" as StorefrontProductSort,
      page: -3,
    });
    expect(downgradedHref).toBe("/categories/gong-kinh");
    expect(downgradedHref).not.toContain("category=");
    expect(downgradedHref).not.toContain("ratingAvg");

    const whitespaceSearch = parseCategoryProductQuery(
      new URL("https://projectsale.vn/categories/gong-kinh?q=%20%20%20&page=2"),
      "gong-kinh",
    );
    expect(whitespaceSearch.q).toBe("");
    expect(hasActiveCategorySubFilters(whitespaceSearch)).toBe(false);
  });

  it("buildCategoryDetailMeta và buildCategoryDetailJsonLd chống URL nguy hiểm, meta whitespace và hỗ trợ breadcrumb/products rỗng", () => {
    const customTitlePagedMeta = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: ROOT_LEAF_EMPTY,
      page: 3,
      hasSubFilters: false,
    });
    expect(customTitlePagedMeta).toContainEqual({
      title: "Dụng cụ vệ sinh kính — Trang 3",
    });
    expect(customTitlePagedMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/dung-cu-ve-sinh?page=3",
    });
    expect(
      customTitlePagedMeta.some(
        (item) => "property" in item && item.property === "og:image",
      ),
    ).toBe(false);
    expect(
      customTitlePagedMeta.some(
        (item) => "name" in item && item.name === "robots",
      ),
    ).toBe(false);

    const blankMetaCategory: CategoryDetail = {
      ...THREE_LEVEL_LEAF,
      meta_title: "   ",
      meta_description: "   ",
      image_url: "data:image/svg+xml,<svg></svg>",
    };
    const fallbackMeta = buildCategoryDetailMeta({
      origin: "https://projectsale.vn",
      category: blankMetaCategory,
      page: 2,
      hasSubFilters: true,
    });
    expect(fallbackMeta).toContainEqual({
      title: "Gọng tròn Titanium — Danh mục sản phẩm — ProjectSale",
    });
    expect(fallbackMeta).toContainEqual({
      name: "description",
      content:
        "Khám phá danh mục Gọng tròn Titanium tại ProjectSale với bộ sưu tập kính mắt chính hãng đa dạng phom dáng và chất liệu.",
    });
    expect(fallbackMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/gong-tron-titanium",
    });
    expect(fallbackMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
    expect(
      fallbackMeta.some(
        (item) => "property" in item && item.property === "og:image",
      ),
    ).toBe(false);

    const jsonLdEmpty = buildCategoryDetailJsonLd({
      origin: "https://projectsale.vn",
      category: ROOT_LEAF_EMPTY,
      products: [
        {
          ...SAMPLE_PRODUCT,
          thumbnail_url: "javascript:alert(1)",
        },
      ],
    });
    const serialized = serializeJsonLd(jsonLdEmpty);
    expect(serialized).toContain('"@type":"BreadcrumbList"');
    expect(serialized).toContain('"name":"Dụng cụ vệ sinh"');
    expect(serialized).toContain('"@type":"ItemList"');
    expect(serialized).not.toContain("javascript:");
    expect(serialized).not.toContain("aggregateRating");

    const jsonLdThreeLevel = buildCategoryDetailJsonLd({
      origin: "https://projectsale.vn",
      category: THREE_LEVEL_LEAF,
      products: [],
    });
    const breadcrumbBlock = jsonLdThreeLevel[0] as {
      itemListElement: Array<{ position: number; name: string }>;
    };
    expect(breadcrumbBlock.itemListElement).toHaveLength(5);
    expect(breadcrumbBlock.itemListElement[4]).toMatchObject({
      position: 5,
      name: "Gọng tròn Titanium",
    });
  });
});

describe("routes/categories.$slug loader & SSR wishlist edge cases", () => {
  it("trả 404 ngay khi slug rỗng/khoảng trắng hoặc API trả null mà không gọi listProducts", async () => {
    let thrownBlank: unknown;
    try {
      await categoryDetailLoader({
        request: new Request("https://projectsale.vn/categories/%20%20"),
        params: { slug: "   " },
        context: {} as never,
        url: new URL("https://projectsale.vn/categories/%20%20"),
        pattern: "/categories/:slug",
      });
    } catch (error) {
      thrownBlank = error;
    }
    expect(thrownBlank).toMatchObject({ init: { status: 404 } });
    expect(categoryApi.getCategoryBySlug).not.toHaveBeenCalled();
    expect(productApi.listProducts).not.toHaveBeenCalled();

    categoryApi.getCategoryBySlug.mockResolvedValueOnce(null);
    let thrownNull: unknown;
    try {
      await categoryDetailLoader({
        request: new Request("https://projectsale.vn/categories/khong-co"),
        params: { slug: "khong-co" },
        context: {} as never,
        url: new URL("https://projectsale.vn/categories/khong-co"),
        pattern: "/categories/:slug",
      });
    } catch (error) {
      thrownNull = error;
    }
    expect(thrownNull).toMatchObject({ init: { status: 404 } });
    expect(productApi.listProducts).not.toHaveBeenCalled();
  });

  it("chịu lỗi timeout/AbortError từ getSavedItems khi đã đăng nhập, trả savedItems=[] và bảo toàn Set-Cookie", async () => {
    getAuthMock.mockResolvedValueOnce({
      user: { id: "user-1", email: "user@projectsale.vn" },
      isAuthenticated: true,
      client: {} as never,
      commit: async () => "ps_session=rotated-edge",
    });
    categoryApi.getCategoryBySlug.mockResolvedValueOnce(THREE_LEVEL_LEAF);
    productApi.listProducts.mockResolvedValueOnce({
      content: [SAMPLE_PRODUCT],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    });
    productApi.getProductFacets.mockResolvedValueOnce(EDGE_FACETS);
    cartApi.getSavedItems.mockRejectedValueOnce(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    const raw = await categoryDetailLoader({
      request: new Request(
        "https://projectsale.vn/categories/gong-tron-titanium?minPrice=3000000&maxPrice=1000000",
      ),
      params: { slug: "gong-tron-titanium" },
      context: {} as never,
      url: new URL(
        "https://projectsale.vn/categories/gong-tron-titanium?minPrice=3000000&maxPrice=1000000",
      ),
      pattern: "/categories/:slug",
    });
    const unwrapped = unwrapLoaderResult(raw);

    expect(unwrapped.savedItems).toEqual([]);
    expect(unwrapped.productsLoadError).toBeNull();
    expect(unwrapped.query.minPrice).toBe(1_000_000);
    expect(unwrapped.query.maxPrice).toBe(3_000_000);
    expect(unwrapped.query.priceRangeSwapped).toBe(true);
    expect(
      new Headers((raw as { init?: ResponseInit }).init?.headers).get(
        "set-cookie",
      ),
    ).toBe("ps_session=rotated-edge");
  });

  it("CategoryDetailRoute hiển thị đồng bộ nút yêu thích đã lưu từ SSR và ẩn danh bấm yêu thích không lỗi", async () => {
    const query = parseCategoryProductQuery(
      new URL("https://projectsale.vn/categories/gong-tron-titanium"),
      "gong-tron-titanium",
    );

    const AuthStub = createRoutesStub([
      {
        path: "/categories/:slug",
        loader: () => ({
          category: THREE_LEVEL_LEAF,
          pageData: {
            content: [SAMPLE_PRODUCT],
            totalElements: 1,
            totalPages: 1,
            number: 0,
            size: 12,
          },
          query,
          facets: EDGE_FACETS,
          savedItems: SAMPLE_SAVED_ITEMS,
          origin: "https://projectsale.vn",
          productsLoadError: null,
        }),
        HydrateFallback: () => null,
        Component: CategoryDetailRoute,
      },
    ]);

    render(
      <CartProvider isAuthenticated={true}>
        <AuthStub initialEntries={["/categories/gong-tron-titanium"]} />
      </CartProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Bỏ lưu yêu thích Gọng tròn Titanium Mira",
        }),
      ).toHaveAttribute("aria-pressed", "true");
    });

    cleanup();
    const GuestStub = createRoutesStub([
      {
        path: "/categories/:slug",
        loader: () => ({
          category: THREE_LEVEL_LEAF,
          pageData: {
            content: [SAMPLE_PRODUCT],
            totalElements: 1,
            totalPages: 1,
            number: 0,
            size: 12,
          },
          query,
          facets: EDGE_FACETS,
          savedItems: null,
          origin: "https://projectsale.vn",
          productsLoadError: null,
        }),
        HydrateFallback: () => null,
        Component: CategoryDetailRoute,
      },
    ]);

    render(
      <CartProvider isAuthenticated={false}>
        <GuestStub initialEntries={["/categories/gong-tron-titanium"]} />
      </CartProvider>,
    );

    const wishBtn = await screen.findByRole("button", {
      name: "Lưu yêu thích Gọng tròn Titanium Mira",
    });
    expect(wishBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(wishBtn);
    expect(wishBtn).toHaveAttribute("aria-pressed", "false");
  });
});

describe("StorefrontCategoryDetail & StorefrontCategoryDirectory UI edge cases", () => {
  it("hiển thị danh mục lá 3 cấp với Breadcrumb 3 cấp và vẫn giữ pill Tất cả + pill hiện tại khi facets lỗi rỗng", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={THREE_LEVEL_LEAF}
                pageData={{
                  content: [SAMPLE_PRODUCT],
                  totalElements: 1,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL("https://projectsale.vn/categories/gong-tron-titanium"),
                  "gong-tron-titanium",
                )}
                facets={EMPTY_PRODUCT_FACETS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-tron-titanium"] },
    );

    render(<RouterProvider router={router} />);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(breadcrumb).getByRole("link", { name: "Gọng kính" }),
    ).toHaveAttribute("href", "/categories/gong-kinh");
    expect(
      within(breadcrumb).getByRole("link", { name: "Gọng kim loại" }),
    ).toHaveAttribute("href", "/categories/gong-kim-loai");
    expect(
      within(breadcrumb).getByText("Gọng tròn Titanium"),
    ).toHaveAttribute("aria-current", "page");

    const hero = screen.getByTestId("category-hero");
    expect(within(hero).getByText(/\b11\b/)).toBeInTheDocument();

    const siblingNav = within(hero).getByRole("navigation", {
      name: "Danh mục cùng cấp",
    });
    expect(
      within(siblingNav).getByRole("link", { name: "Tất cả Gọng kim loại" }),
    ).toHaveAttribute("href", "/categories/gong-kim-loai");
    expect(
      within(siblingNav).getByRole("link", { name: /Gọng tròn Titanium/ }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.queryByRole("navigation", { name: "Phân trang sản phẩm" }),
    ).toBeNull();
  });

  it("chuyển Hero compact khi image_url javascript:, xử lý onError split→compact và phục hồi split khi chuyển sang danh mục có ảnh hợp lệ", async () => {
    const invalidImageRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail category={ROOT_LEAF_EMPTY} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/dung-cu-ve-sinh"] },
    );

    render(<RouterProvider router={invalidImageRouter} />);
    const compactHero = screen.getByTestId("category-hero");
    expect(compactHero).toHaveAttribute("data-hero-layout", "compact");
    expect(within(compactHero).queryByRole("img")).toBeNull();

    cleanup();
    const catA: CategoryDetail = {
      ...THREE_LEVEL_LEAF,
      slug: "cat-a",
      name: "Danh mục A",
      path: "/1/10/",
      breadcrumb: [
        { id: "cat-1-frame", name: "Gọng kính", slug: "gong-kinh" },
        { id: "cat-a", name: "Danh mục A", slug: "cat-a" },
      ],
      image_url: "/images/categories/broken-a.webp",
      children: [],
    };
    const catB: CategoryDetail = {
      ...THREE_LEVEL_LEAF,
      id: "cat-b",
      slug: "cat-b",
      name: "Danh mục B",
      path: "/1/11/",
      breadcrumb: [
        { id: "cat-1-frame", name: "Gọng kính", slug: "gong-kinh" },
        { id: "cat-b", name: "Danh mục B", slug: "cat-b" },
      ],
      image_url: "/images/categories/valid-b.webp",
      children: [],
    };
    const swapHeroFacets: ProductFacets = {
      ...EMPTY_PRODUCT_FACETS,
      categories: [
        {
          id: "cat-a",
          slug: "cat-a",
          name: "Danh mục A",
          path: "/1/10/",
          depth: 1,
          count: 4,
        },
        {
          id: "cat-b",
          slug: "cat-b",
          name: "Danh mục B",
          path: "/1/11/",
          depth: 1,
          count: 5,
        },
      ],
    };

    const navRouter = createMemoryRouter(
      [
        {
          path: "/categories/cat-a",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={catA}
                facets={swapHeroFacets}
              />
            </CartProvider>
          ),
        },
        {
          path: "/categories/cat-b",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={catB}
                facets={swapHeroFacets}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/cat-a"] },
    );

    render(<RouterProvider router={navRouter} />);
    expect(screen.getByTestId("category-hero")).toHaveAttribute(
      "data-hero-layout",
      "split",
    );
    fireEvent.error(
      within(screen.getByTestId("category-hero")).getByRole("img", {
        name: "Danh mục A",
      }),
    );
    expect(screen.getByTestId("category-hero")).toHaveAttribute(
      "data-hero-layout",
      "compact",
    );

    fireEvent.click(screen.getByRole("link", { name: /Danh mục B/ }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Danh mục B" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("category-hero")).toHaveAttribute(
      "data-hero-layout",
      "split",
    );
  });

  it("hiển thị role=status khi hoán đổi giá, xử lý out-of-range không có bộ lọc phụ, lá gốc trống và bấm Thử lại gọi revalidate", async () => {
    const swappedRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={THREE_LEVEL_LEAF}
                pageData={{
                  content: [SAMPLE_PRODUCT],
                  totalElements: 1,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL(
                    "https://projectsale.vn/categories/gong-tron-titanium?minPrice=3000000&maxPrice=1000000",
                  ),
                  "gong-tron-titanium",
                )}
                facets={EDGE_FACETS}
              />
            </CartProvider>
          ),
        },
      ],
      {
        initialEntries: [
          "/categories/gong-tron-titanium?minPrice=3000000&maxPrice=1000000",
        ],
      },
    );

    render(<RouterProvider router={swappedRouter} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      /Khoảng giá đã được tự động điều chỉnh/,
    );
    expect(
      screen.getByRole("link", { name: /Từ: 1\.000\.000/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Đến: 3\.000\.000/ }),
    ).toBeInTheDocument();

    cleanup();
    const outOfRangeCleanRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={ROOT_LEAF_EMPTY}
                pageData={{
                  content: [],
                  totalElements: 8,
                  totalPages: 1,
                  number: 4,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL(
                    "https://projectsale.vn/categories/dung-cu-ve-sinh?page=5",
                  ),
                  "dung-cu-ve-sinh",
                )}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/dung-cu-ve-sinh?page=5"] },
    );

    render(<RouterProvider router={outOfRangeCleanRouter} />);
    const outBox = screen.getByTestId("category-products-empty");
    expect(
      within(outBox).getByRole("link", { name: "Quay về trang 1" }),
    ).toHaveAttribute("href", "/categories/dung-cu-ve-sinh");
    expect(
      within(outBox).queryByRole("link", { name: "Đặt lại bộ lọc" }),
    ).toBeNull();

    cleanup();
    const rootLeafEmptyRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail category={ROOT_LEAF_EMPTY} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/dung-cu-ve-sinh"] },
    );
    render(<RouterProvider router={rootLeafEmptyRouter} />);
    const rootEmptyBox = screen.getByTestId("category-products-empty");
    expect(
      within(rootEmptyBox).getByRole("link", { name: "Xem tất cả sản phẩm" }),
    ).toHaveAttribute("href", "/products");
    expect(
      within(rootEmptyBox).queryByRole("link", { name: /^Quay lại/ }),
    ).toBeNull();

    cleanup();
    const revalidateSpy = vi.fn(async () => null);
    const ErrorRetryStub = createRoutesStub([
      {
        path: "/categories/:slug",
        loader: revalidateSpy,
        HydrateFallback: () => null,
        Component: () => (
          <CartProvider isAuthenticated={false}>
            <StorefrontCategoryDetail
              category={THREE_LEVEL_LEAF}
              productsLoadError="Lỗi tải sản phẩm"
            />
          </CartProvider>
        ),
      },
    ]);
    render(<ErrorRetryStub initialEntries={["/categories/gong-tron-titanium"]} />);
    const retryProductsBtn = await screen.findByRole("button", {
      name: "Thử lại",
    });
    expect(revalidateSpy).toHaveBeenCalledTimes(1);
    fireEvent.click(retryProductsBtn);
    await waitFor(() => expect(revalidateSpy).toHaveBeenCalledTimes(2));
  });

  it("PlpFilterDrawer & PlpStickyToolbar cập nhật URL /categories/:slug?... khi lọc lensOption, tìm kiếm, sắp xếp, đóng backdrop và Đặt lại", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={THREE_LEVEL_LEAF}
                pageData={{
                  content: [SAMPLE_PRODUCT],
                  totalElements: 1,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                facets={EDGE_FACETS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-tron-titanium?page=2"] },
    );

    render(<RouterProvider router={router} />);

    const searchInput = screen.getByLabelText(
      "Tìm sản phẩm trong Gọng tròn Titanium",
    );
    await user.clear(searchInput);
    await user.type(searchInput, "   ");
    fireEvent.submit(searchInput.closest("form")!);
    expect(router.state.location.pathname).toBe(
      "/categories/gong-tron-titanium",
    );
    expect(router.state.location.search).toBe("?page=2");

    await user.clear(searchInput);
    await user.type(searchInput, "mira");
    fireEvent.submit(searchInput.closest("form")!);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/categories/gong-tron-titanium",
      );
      expect(router.state.location.search).toBe("?q=mira");
    });

    const sortSelect = screen.getByLabelText("Sắp xếp sản phẩm");
    await user.selectOptions(sortSelect, "minPrice,asc");
    await waitFor(() => {
      expect(router.state.location.search).toContain("q=mira");
      expect(router.state.location.search).toContain("sort=minPrice%2Casc");
    });

    const filterBtn = screen.getByRole("button", { name: /Bộ lọc/ });
    await user.click(filterBtn);
    const dialog = screen.getByRole("dialog", { name: "Bộ lọc sản phẩm" });
    await user.click(
      within(dialog).getByRole("button", { name: /Tròng kính/ }),
    );
    const lensCheckbox = within(dialog).getByRole("checkbox", {
      name: /Đổi màu/,
    });
    await user.click(lensCheckbox);

    await waitFor(() => {
      expect(router.state.location.search).toContain("lensOption=");
      expect(router.state.location.search).not.toContain("category=");
    });

    const backdrop = document.querySelector(
      "button.plp-drawer-backdrop",
    ) as HTMLButtonElement;
    expect(backdrop).not.toBeNull();
    await user.click(backdrop);
    expect(screen.queryByRole("dialog", { name: "Bộ lọc sản phẩm" })).toBeNull();
    expect(document.activeElement).toBe(filterBtn);

    await user.click(filterBtn);
    const reopened = screen.getByRole("dialog", { name: "Bộ lọc sản phẩm" });
    await user.click(within(reopened).getByRole("button", { name: "Đặt lại" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/categories/gong-tron-titanium",
      );
      expect(router.state.location.search).toBe("");
    });
  });

  it("StorefrontCategoryDirectory xử lý count=0 từ facets, sort-only Flat Grid, ẩn phân trang totalPages<=1, tree rỗng và Thử lại", async () => {
    const staleCategoryItem: CategoryItem = {
      id: "cat-stale-zero",
      name: "Kính bảo hộ",
      slug: "kinh-bao-ho",
      parent_id: null,
      path: "/7/",
      depth: 1,
      image_url: null,
      meta_title: null,
      meta_description: null,
      status: "ACTIVE",
      product_count: 15,
      created_at: null,
      updated_at: null,
    };
    const rootWithoutChildren: CategoryTreeNode[] = [
      {
        ...staleCategoryItem,
        children: [],
      },
    ];
    const zeroOverrideFacets: ProductFacets = {
      ...EMPTY_PRODUCT_FACETS,
      categories: [
        {
          id: "cat-stale-zero",
          slug: "kinh-bao-ho",
          name: "Kính bảo hộ",
          path: "/7/",
          depth: 0,
          count: 0,
        },
      ],
    };

    const defaultShowcaseRouter = createMemoryRouter(
      [
        {
          path: "/categories",
          element: (
            <StorefrontCategoryDirectory
              pageData={{
                content: [staleCategoryItem],
                totalElements: 1,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              tree={rootWithoutChildren}
              facets={zeroOverrideFacets}
              query={{
                q: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
            />
          ),
        },
      ],
      { initialEntries: ["/categories"] },
    );

    render(<RouterProvider router={defaultShowcaseRouter} />);
    const showcase = screen.getByTestId("category-grouped-showcase");
    expect(within(showcase).getByText("0 mẫu kính")).toBeInTheDocument();
    expect(within(showcase).queryByText("15 mẫu kính")).toBeNull();
    expect(
      within(showcase).getByRole("link", { name: /Khám phá Kính bảo hộ/ }),
    ).toHaveAttribute("href", "/categories/kinh-bao-ho");

    cleanup();
    const sortOnlyRouter = createMemoryRouter(
      [
        {
          path: "/categories",
          element: (
            <StorefrontCategoryDirectory
              pageData={{
                content: [staleCategoryItem],
                totalElements: 1,
                totalPages: 1,
                number: 0,
                size: 12,
              }}
              tree={rootWithoutChildren}
              facets={zeroOverrideFacets}
              query={{
                q: "",
                sort: "createdAt,desc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
            />
          ),
        },
      ],
      { initialEntries: ["/categories?sort=createdAt,desc"] },
    );

    render(<RouterProvider router={sortOnlyRouter} />);
    expect(screen.queryByTestId("category-grouped-showcase")).toBeNull();
    const flatGrid = screen.getByTestId("category-flat-grid");
    expect(within(flatGrid).getByText("0 mẫu kính")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Đặt lại" })).toHaveAttribute(
      "href",
      "/categories",
    );
    expect(
      screen.queryByRole("navigation", { name: "Phân trang danh mục" }),
    ).toBeNull();

    cleanup();
    const emptySystemRouter = createMemoryRouter(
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
              query={{
                q: "",
                sort: "name,asc",
                page: 1,
                apiPage: 0,
                size: 12,
              }}
            />
          ),
        },
      ],
      { initialEntries: ["/categories"] },
    );
    render(<RouterProvider router={emptySystemRouter} />);
    expect(
      screen.getByText("Chưa có danh mục nào đang hiển thị"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Đặt lại bộ lọc" })).toBeNull();

    cleanup();
    const retryLoaderSpy = vi.fn(async () => null);
    const ErrorDirectoryStub = createRoutesStub([
      {
        path: "/categories",
        loader: retryLoaderSpy,
        HydrateFallback: () => null,
        Component: () => (
          <StorefrontCategoryDirectory
            pageData={{
              content: [],
              totalElements: 0,
              totalPages: 0,
              number: 0,
              size: 12,
            }}
            tree={[]}
            query={{
              q: "",
              sort: "name,asc",
              page: 1,
              apiPage: 0,
              size: 12,
            }}
            loadError="Hệ thống tạm bận"
          />
        ),
      },
    ]);
    render(<ErrorDirectoryStub initialEntries={["/categories"]} />);
    const retryDirBtn = await screen.findByRole("button", { name: "Thử lại" });
    expect(retryLoaderSpy).toHaveBeenCalledTimes(1);
    fireEvent.click(retryDirBtn);
    await waitFor(() => expect(retryLoaderSpy).toHaveBeenCalledTimes(2));
  });
});
