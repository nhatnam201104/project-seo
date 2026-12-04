import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import {
  buildCategoryCountMap,
  buildCategoryDetailJsonLd,
  buildCategoryProductsHref,
  CATEGORY_PRODUCT_SORT_OPTIONS,
  countActiveCategorySubFilters,
  extractParentPath,
  hasActiveCategorySubFilters,
  parseCategoryProductQuery,
  resolveSiblingCategories,
} from "~/features/storefront-categories/lib/storefront-category-query";
import { PlpActiveChips } from "~/features/storefront-products/components/PlpActiveChips";
import { PlpFilterDrawer } from "~/features/storefront-products/components/PlpFilterDrawer";
import {
  buildStorefrontProductsHref,
  countActiveStorefrontFilters,
  parseStorefrontProductQuery,
} from "~/features/storefront-products/lib/storefront-product-query";
import { links as rootLinks } from "~/root";

const ROOT_CATEGORY: CategoryDetail = {
  id: "cat-root",
  name: "Gọng kính",
  slug: "gong-kinh",
  parent_id: null,
  path: "/1/",
  depth: 1,
  image_url: "/images/categories/gong-kinh.webp",
  meta_title: null,
  meta_description: "Bộ sưu tập gọng kính tối giản.",
  status: "ACTIVE",
  product_count: 5,
  created_at: null,
  updated_at: null,
  breadcrumb: [{ id: "cat-root", name: "Gọng kính", slug: "gong-kinh" }],
  children: [
    {
      id: "cat-round",
      name: "Gọng kính tròn",
      slug: "gong-kinh-tron",
      parent_id: "cat-root",
      path: "/1/2/",
      depth: 2,
      image_url: null,
      meta_title: null,
      meta_description: null,
      status: "ACTIVE",
      product_count: 4,
      created_at: null,
      updated_at: null,
    },
  ],
};

const LEAF_WITH_PARENT: CategoryDetail = {
  id: "cat-round",
  name: "Gọng kính tròn",
  slug: "gong-kinh-tron",
  parent_id: "cat-root",
  path: "/1/2/",
  depth: 2,
  image_url: "/images/categories/gong-kinh-tron.webp",
  meta_title: null,
  meta_description: "Dáng kính tròn cổ điển nhẹ mặt.",
  status: "ACTIVE",
  product_count: 4,
  created_at: null,
  updated_at: null,
  breadcrumb: [
    { id: "cat-root", name: "Gọng kính", slug: "gong-kinh" },
    { id: "cat-round", name: "Gọng kính tròn", slug: "gong-kinh-tron" },
  ],
  children: [],
};

const ROOT_LEAF_NO_IMAGE: CategoryDetail = {
  id: "cat-accessory",
  name: "Phụ kiện chăm sóc",
  slug: "phu-kien-cham-soc",
  parent_id: null,
  path: "/9/",
  depth: 1,
  image_url: null,
  meta_title: null,
  meta_description: null,
  status: "ACTIVE",
  product_count: 3,
  created_at: null,
  updated_at: null,
  breadcrumb: [
    {
      id: "cat-accessory",
      name: "Phụ kiện chăm sóc",
      slug: "phu-kien-cham-soc",
    },
  ],
  children: [],
};

const FACETS_WITH_LENS: ProductFacets & {
  lens_options: Array<{ value: string; count: number }>;
} = {
  categories: [
    {
      id: "cat-root",
      slug: "gong-kinh",
      name: "Gọng kính",
      path: "/1/",
      depth: 0,
      count: 18,
    },
    {
      id: "cat-square",
      slug: "gong-kinh-vuong",
      name: "Gọng kính vuông",
      path: "/1/3/",
      depth: 1,
      count: 6,
    },
    {
      id: "cat-round",
      slug: "gong-kinh-tron",
      name: "Gọng kính tròn",
      path: "/1/2/",
      depth: 1,
      count: 8,
    },
    {
      id: "cat-aviator",
      slug: "gong-kinh-phi-cong",
      name: "Gọng kính phi công",
      path: "/1/4/",
      depth: 1,
      count: 4,
    },
  ],
  brands: [
    {
      id: "brand-1",
      slug: "atelier-mira",
      name: "Atelier Mira",
      count: 7,
    },
  ],
  colors: [{ value: "Đen hổ phách", count: 5 }],
  materials: [{ value: "Acetate", count: 9 }],
  face_tags: [{ value: "Mặt tròn", count: 8 }],
  genders: [{ value: "UNISEX", count: 10 }],
  lens_options: [
    { value: "Chống ánh sáng xanh", count: 6 },
    { value: "Đổi màu", count: 3 },
  ],
  price_range: { min: 490_000, max: 3_290_000 },
  stock: { in_stock_count: 16, out_of_stock_count: 2 },
};

const SAMPLE_PRODUCTS: ProductListItem[] = [
  {
    id: "prod-1",
    slug: "gong-kinh-tron-acetate",
    name: "Gọng kính tròn Acetate",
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
        sku: "GKT-01",
        color: "Đen hổ phách",
        size: "48□20",
        material: "Acetate",
        lens_option: "Chống ánh sáng xanh",
        price: 1_490_000,
        in_stock: true,
      },
    ],
    min_price: 1_490_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 4.9,
    review_count: 12,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: {
      id: "brand-1",
      name: "Atelier Mira",
      slug: "atelier-mira",
    },
    category: {
      id: "cat-round",
      name: "Gọng kính tròn",
      slug: "gong-kinh-tron",
    },
    created_at: "2026-12-01T02:00:00Z",
    updated_at: "2026-12-01T03:00:00Z",
  },
];

afterEach(() => {
  cleanup();
});

describe("storefront-category-query frozen spec contracts", () => {
  it("cung cấp đúng 5 tùy chọn sắp xếp CATEGORY_PRODUCT_SORT_OPTIONS và loại bỏ ratingAvg,desc", () => {
    expect(CATEGORY_PRODUCT_SORT_OPTIONS).toHaveLength(5);
    expect(
      CATEGORY_PRODUCT_SORT_OPTIONS.some(
        (opt) => (opt.value as string) === "ratingAvg,desc",
      ),
    ).toBe(false);
    expect(CATEGORY_PRODUCT_SORT_OPTIONS.map((opt) => opt.value)).toEqual([
      "createdAt,desc",
      "minPrice,asc",
      "minPrice,desc",
      "name,asc",
      "name,desc",
    ]);
  });

  it("buildCategoryCountMap map O(N) theo cả id và slug từ facets", () => {
    const map = buildCategoryCountMap(FACETS_WITH_LENS);
    expect(map.get("cat-root")).toBe(18);
    expect(map.get("gong-kinh")).toBe(18);
    expect(map.get("cat-round")).toBe(8);
    expect(map.get("gong-kinh-tron")).toBe(8);
    expect(buildCategoryCountMap(null).size).toBe(0);
    expect(buildCategoryCountMap(undefined).size).toBe(0);
  });

  it("extractParentPath tách path nhiều cấp và trả null cho gốc/rỗng/malformed", () => {
    expect(extractParentPath("/1/2/")).toBe("/1/");
    expect(extractParentPath("/1/2/3/")).toBe("/1/2/");
    expect(extractParentPath("/1/")).toBeNull();
    expect(extractParentPath("")).toBeNull();
    expect(extractParentPath("///")).toBeNull();
    expect(extractParentPath(null)).toBeNull();
    expect(extractParentPath(undefined)).toBeNull();
  });

  it("resolveSiblingCategories đối chiếu theo parentPath (bỏ qua lệch depth 0-based vs 1-based), khử trùng slug và sắp xếp tiếng Việt", () => {
    expect(resolveSiblingCategories(ROOT_CATEGORY, FACETS_WITH_LENS)).toEqual(
      [],
    );

    const siblings = resolveSiblingCategories(
      LEAF_WITH_PARENT,
      FACETS_WITH_LENS,
    );
    expect(siblings.map((item) => item.slug)).toEqual([
      "gong-kinh-phi-cong",
      "gong-kinh-tron",
      "gong-kinh-vuong",
    ]);

    const injectedFallback = resolveSiblingCategories(
      LEAF_WITH_PARENT,
      EMPTY_PRODUCT_FACETS,
    );
    expect(injectedFallback).toEqual([
      expect.objectContaining({
        id: "cat-round",
        slug: "gong-kinh-tron",
        name: "Gọng kính tròn",
        count: 0,
      }),
    ]);
  });

  it("parseCategoryProductQuery khóa category=:slug, ép ratingAvg,desc, hoán đổi giá nghịch và parse lensOption", () => {
    const parsed = parseCategoryProductQuery(
      new URL(
        "https://projectsale.vn/categories/gong-kinh?category=kinh-mat&brand=atelier-mira&minPrice=5000000&maxPrice=1000000&lensOption=Chống%20ánh%20sáng%20xanh,Đổi%20màu&sort=ratingAvg,desc&page=-2",
      ),
      "gong-kinh",
    );
    expect(parsed.category).toBe("gong-kinh");
    expect(parsed.sort).toBe("createdAt,desc");
    expect(parsed.minPrice).toBe(1_000_000);
    expect(parsed.maxPrice).toBe(5_000_000);
    expect(parsed.priceRangeSwapped).toBe(true);
    expect(parsed.page).toBe(1);
    expect(parsed.lensOptions).toEqual(["Chống ánh sáng xanh", "Đổi màu"]);

    expect(countActiveCategorySubFilters(parsed)).toBe(4);
    expect(hasActiveCategorySubFilters(parsed)).toBe(true);

    const defaultPage2 = parseCategoryProductQuery(
      new URL("https://projectsale.vn/categories/gong-kinh?page=2"),
      "gong-kinh",
    );
    expect(countActiveCategorySubFilters(defaultPage2)).toBe(0);
    expect(hasActiveCategorySubFilters(defaultPage2)).toBe(false);

    const searchOnly = parseCategoryProductQuery(
      new URL("https://projectsale.vn/categories/gong-kinh?q=acetate"),
      "gong-kinh",
    );
    expect(countActiveCategorySubFilters(searchOnly)).toBe(0);
    expect(hasActiveCategorySubFilters(searchOnly)).toBe(true);

    const href = buildCategoryProductsHref("gong-kinh", parsed, {
      page: 2,
      inStock: true,
    });
    expect(href.startsWith("/categories/gong-kinh?")).toBe(true);
    expect(href).not.toContain("category=");
    expect(href).toContain("brand=atelier-mira");
    expect(href).toContain("inStock=true");
    expect(href).toContain("page=2");

    const cleanHref = buildCategoryProductsHref("gong-kinh", defaultPage2, {
      page: 1,
    });
    expect(cleanHref).toBe("/categories/gong-kinh");

    const productQuery = parseStorefrontProductQuery(
      new URL(
        "https://projectsale.vn/products?lensOption=Đổi%20màu&brand=atelier-mira",
      ),
    );
    expect(productQuery.lensOptions).toEqual(["Đổi màu"]);
    expect(countActiveStorefrontFilters(productQuery)).toBe(2);
    expect(buildStorefrontProductsHref(productQuery, { page: 2 })).toContain(
      "lensOption=",
    );
  });

  it("buildCategoryDetailJsonLd xuất BreadcrumbList + ItemList an toàn XSS và không có aggregateRating", () => {
    const blocks = buildCategoryDetailJsonLd({
      origin: "https://projectsale.vn",
      category: LEAF_WITH_PARENT,
      products: [
        { ...SAMPLE_PRODUCTS[0]!, name: 'Kính </script> & "An toàn"' },
      ],
    });
    const raw = serializeJsonLd(blocks);
    expect(raw).toContain('"@type":"BreadcrumbList"');
    expect(raw).toContain('"@type":"ItemList"');
    expect(raw).toContain("\\u003c/script\\u003e");
    expect(raw).not.toContain("</script>");
    expect(raw).not.toContain("aggregateRating");
  });
});

describe("StorefrontCategoryDetail 3 nhánh danh mục, Hero thích ứng & In-page PLP", () => {
  it("hiển thị đúng danh mục cha có con, danh mục lá có cha (pill trong cột trái Hero) và danh mục lá gốc không ảnh", () => {
    const parentRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={ROOT_CATEGORY}
                pageData={{
                  content: SAMPLE_PRODUCTS,
                  totalElements: 18,
                  totalPages: 2,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL("https://projectsale.vn/categories/gong-kinh"),
                  "gong-kinh",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh"] },
    );
    render(<RouterProvider router={parentRouter} />);
    const parentHero = screen.getByTestId("category-hero");
    expect(parentHero).toHaveAttribute("data-hero-layout", "split");
    expect(within(parentHero).getByText(/\b18\b/)).toBeInTheDocument();
    const childrenStrip = screen.getByTestId("category-children-strip");
    expect(
      childrenStrip.querySelector('a[href="/categories/gong-kinh-tron"]'),
    ).not.toBeNull();
    expect(within(childrenStrip).getByText(/\b8\b/)).toBeInTheDocument();
    expect(screen.queryByTestId("category-sibling-pills")).toBeNull();

    cleanup();
    const leafRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={LEAF_WITH_PARENT}
                pageData={{
                  content: SAMPLE_PRODUCTS,
                  totalElements: 8,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL("https://projectsale.vn/categories/gong-kinh-tron"),
                  "gong-kinh-tron",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh-tron"] },
    );
    render(<RouterProvider router={leafRouter} />);
    const leafHero = screen.getByTestId("category-hero");
    expect(leafHero).toHaveAttribute("data-hero-layout", "split");
    expect(screen.queryByTestId("category-children-strip")).toBeNull();
    expect(document.body.textContent ?? "").not.toContain(
      "Danh mục con trực tiếp",
    );

    const siblingNav = within(leafHero).getByRole("navigation", {
      name: "Danh mục cùng cấp",
    });
    expect(siblingNav).toHaveAttribute("data-testid", "category-sibling-pills");
    expect(
      siblingNav.querySelector('a[href="/categories/gong-kinh"]')?.textContent,
    ).toContain("Tất cả Gọng kính");
    const activePill = siblingNav.querySelector(
      'a[href="/categories/gong-kinh-tron"]',
    );
    expect(activePill).toHaveAttribute("aria-current", "page");
    expect(
      siblingNav.querySelector('a[href="/categories/gong-kinh-vuong"]'),
    ).not.toBeNull();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang sản phẩm" }),
    ).toBeNull();

    const heroImage = within(leafHero).getByRole("img", {
      name: "Gọng kính tròn",
    });
    fireEvent.error(heroImage);
    expect(screen.getByTestId("category-hero")).toHaveAttribute(
      "data-hero-layout",
      "compact",
    );

    cleanup();
    const rootLeafRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={ROOT_LEAF_NO_IMAGE}
                pageData={{
                  content: SAMPLE_PRODUCTS,
                  totalElements: 3,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL(
                    "https://projectsale.vn/categories/phu-kien-cham-soc",
                  ),
                  "phu-kien-cham-soc",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/phu-kien-cham-soc"] },
    );
    render(<RouterProvider router={rootLeafRouter} />);
    expect(screen.getByTestId("category-hero")).toHaveAttribute(
      "data-hero-layout",
      "compact",
    );
    expect(screen.queryByTestId("category-children-strip")).toBeNull();
    expect(screen.queryByTestId("category-sibling-pills")).toBeNull();
  });

  it("giữ URL /categories/:slug?... trên Toolbar, Active Chips, Filter Drawer (hideCategorySection + Escape focus) và phân trang", () => {
    const query = parseCategoryProductQuery(
      new URL(
        "https://projectsale.vn/categories/gong-kinh?brand=atelier-mira&material=Acetate&lensOption=Chống%20ánh%20sáng%20xanh&page=1",
      ),
      "gong-kinh",
    );

    const router = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={ROOT_CATEGORY}
                pageData={{
                  content: SAMPLE_PRODUCTS,
                  totalElements: 20,
                  totalPages: 2,
                  number: 0,
                  size: 12,
                }}
                query={query}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      {
        initialEntries: [
          "/categories/gong-kinh?brand=atelier-mira&material=Acetate&lensOption=Chống%20ánh%20sáng%20xanh&page=1",
        ],
      },
    );
    render(<RouterProvider router={router} />);

    const filterBtn = screen.getByRole("button", { name: /Bộ lọc/ });
    expect(within(filterBtn).getByText("3")).toBeInTheDocument();

    const liveStatus = document.querySelector('[aria-live="polite"]');
    expect(liveStatus).not.toBeNull();

    const sortSelect = screen.getByLabelText("Sắp xếp sản phẩm");
    expect(within(sortSelect).queryByText("Đánh giá cao nhất")).toBeNull();
    expect(within(sortSelect).getAllByRole("option")).toHaveLength(5);

    expect(screen.queryByRole("link", { name: /Danh mục:/i })).toBeNull();
    const clearAllLink = screen.getByRole("link", { name: "Xóa tất cả" });
    expect(clearAllLink).toHaveAttribute("href", "/categories/gong-kinh");
    const brandChip = screen.getByRole("link", {
      name: /Xóa bộ lọc Thương hiệu: Atelier Mira/i,
    });
    expect(brandChip.getAttribute("href")).toMatch(/^\/categories\/gong-kinh\?/);
    expect(brandChip.getAttribute("href")).not.toContain("category=");

    const pagination = screen.getByRole("navigation", {
      name: "Phân trang sản phẩm",
    });
    const paginationLinks = within(pagination).getAllByRole("link");
    expect(paginationLinks.length).toBeGreaterThan(0);
    for (const link of paginationLinks) {
      expect(link.getAttribute("href")).toMatch(/^\/categories\/gong-kinh\?/);
      expect(link.getAttribute("href")).not.toContain("category=");
    }

    fireEvent.click(filterBtn);
    const dialog = screen.getByRole("dialog", { name: "Bộ lọc sản phẩm" });
    expect(document.getElementById("plp-acc-category")).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: /Danh mục/i }),
    ).toBeNull();
    expect(
      within(dialog).queryByText(/^(?:\d+\.\s*)?Danh mục$/),
    ).toBeNull();
    expect(within(dialog).getByText(/Màu sắc/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Chất liệu gọng/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Phù hợp dáng mặt/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Thương hiệu/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Giới tính/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Khoảng giá/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Tình trạng kho/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Tròng kính/)).toBeInTheDocument();

    const backdrop = document.querySelector("button.plp-drawer-backdrop");
    expect(backdrop).not.toBeNull();
    expect(backdrop?.tagName).toBe("BUTTON");
    expect(within(dialog).getByRole("button", { name: "Đóng bộ lọc" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Bộ lọc sản phẩm" })).toBeNull();
    expect(document.activeElement).toBe(filterBtn);

    cleanup();
    const noLensRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <PlpFilterDrawer
              open={true}
              query={query}
              facets={EMPTY_PRODUCT_FACETS}
              totalElements={0}
              hideCategorySection={true}
              onClose={() => {}}
              onUpdateQuery={() => {}}
              onResetAll={() => {}}
            />
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh"] },
    );
    render(<RouterProvider router={noLensRouter} />);
    const noLensDialog = screen.getByRole("dialog", { name: "Bộ lọc sản phẩm" });
    expect(within(noLensDialog).queryByText(/Tròng kính/)).toBeNull();
    expect(document.getElementById("plp-acc-category")).toBeNull();

    cleanup();
    const chipsRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <PlpActiveChips
              query={query}
              facets={FACETS_WITH_LENS}
              categoryName="Gọng kính"
              hideCategoryChip={true}
              buildHref={(overrides) =>
                buildCategoryProductsHref(
                  "gong-kinh",
                  query,
                  overrides as Parameters<typeof buildCategoryProductsHref>[2],
                )
              }
              clearAllHref="/categories/gong-kinh"
            />
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh?brand=atelier-mira"] },
    );
    render(<RouterProvider router={chipsRouter} />);
    expect(screen.queryByRole("link", { name: /Danh mục/i })).toBeNull();
    expect(screen.getByRole("link", { name: "Xóa tất cả" })).toHaveAttribute(
      "href",
      "/categories/gong-kinh",
    );
  });

  it("hiển thị đầy đủ 4 trạng thái Empty/Out-of-range/Error tách biệt trên /categories/:slug", () => {
    const filteredEmptyRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={LEAF_WITH_PARENT}
                pageData={{
                  content: [],
                  totalElements: 0,
                  totalPages: 0,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL(
                    "https://projectsale.vn/categories/gong-kinh-tron?inStock=true",
                  ),
                  "gong-kinh-tron",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh-tron?inStock=true"] },
    );
    render(<RouterProvider router={filteredEmptyRouter} />);
    const filteredEmpty = screen.getByTestId("category-products-empty");
    expect(
      within(filteredEmpty).getByRole("link", { name: "Đặt lại bộ lọc" }),
    ).toHaveAttribute("href", "/categories/gong-kinh-tron");

    cleanup();
    const outOfRangeRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={LEAF_WITH_PARENT}
                pageData={{
                  content: [],
                  totalElements: 10,
                  totalPages: 1,
                  number: 3,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL(
                    "https://projectsale.vn/categories/gong-kinh-tron?inStock=true&page=4",
                  ),
                  "gong-kinh-tron",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh-tron?inStock=true&page=4"] },
    );
    render(<RouterProvider router={outOfRangeRouter} />);
    const outOfRangeEmpty = screen.getByTestId("category-products-empty");
    expect(
      within(outOfRangeEmpty).getByRole("link", { name: "Quay về trang 1" }),
    ).toHaveAttribute("href", "/categories/gong-kinh-tron?inStock=true");

    cleanup();
    const trulyEmptyRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={LEAF_WITH_PARENT}
                pageData={{
                  content: [],
                  totalElements: 0,
                  totalPages: 0,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL("https://projectsale.vn/categories/gong-kinh-tron"),
                  "gong-kinh-tron",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh-tron"] },
    );
    render(<RouterProvider router={trulyEmptyRouter} />);
    const trulyEmpty = screen.getByTestId("category-products-empty");
    expect(
      within(trulyEmpty).getByRole("link", { name: "Xem tất cả sản phẩm" }),
    ).toHaveAttribute("href", "/products");
    expect(
      within(trulyEmpty).getByRole("link", { name: "Quay lại Gọng kính" }),
    ).toHaveAttribute("href", "/categories/gong-kinh");

    cleanup();
    const apiErrorRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={LEAF_WITH_PARENT}
                pageData={{
                  content: [],
                  totalElements: 0,
                  totalPages: 0,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL("https://projectsale.vn/categories/gong-kinh-tron"),
                  "gong-kinh-tron",
                )}
                facets={FACETS_WITH_LENS}
                productsLoadError="Không thể tải danh sách sản phẩm"
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh-tron"] },
    );
    render(<RouterProvider router={apiErrorRouter} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Gọng kính tròn" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
    expect(screen.queryByTestId("category-products-empty")).toBeNull();
  });
});

describe("Warm Minimalist Optical v6 Final CSS, Fonts & Accessibility Invariants", () => {
  it("kiểm tra CSS scoped .sf-cats, trục fluid --sf-shell-max, token màu v6 Final, 0 IBM Plex Mono, 0 translateY hover, hero v3B nền #1c2022 không viền và fonts trong root.tsx", () => {
    const categoriesCss = readFileSync(
      resolve(
        __dirname,
        "../../../app/features/storefront-categories/styles/storefront-categories.css",
      ),
      "utf-8",
    );
    expect(categoriesCss).not.toMatch(/:root\s*\{/);
    expect(categoriesCss).not.toContain("IBM Plex Mono");
    expect(categoriesCss).toContain("min(var(--sf-shell-max, 2320px), 100%)");
    expect(categoriesCss).toContain("padding-inline: var(--sf-shell-pad");
    expect(categoriesCss).toMatch(
      /\.sf-cat-hero--split \{[^}]*min-height: clamp\(228px, 14vw, 232px\)[^}]*border: 0;[^}]*background: #1c2022;/s,
    );
    expect(categoriesCss).toMatch(
      /\.sf-cat-hero--split \.sf-cat-hero__media \{[^}]*width: clamp\(460px, 56%, 760px\)[^}]*mask-image: linear-gradient\(90deg/s,
    );
    expect(categoriesCss).not.toContain("clamp(280px, 25vw, 440px)");
    expect(categoriesCss).not.toMatch(/\.sf-cat-hero__media \{[^}]*aspect-ratio: 16 \/ 9/s);
    expect(categoriesCss).toContain("#f8f6f2");
    expect(categoriesCss).toContain("#f1ede5");
    expect(categoriesCss).toContain("#1f2224");
    expect(categoriesCss).toContain("#46604d");
    expect(categoriesCss).toContain("prefers-reduced-motion");
    expect(categoriesCss).not.toMatch(/:hover[^{]*\{[^}]*translateY\(/);

    const productsCss = readFileSync(
      resolve(
        __dirname,
        "../../../app/features/storefront-products/styles/storefront-products.css",
      ),
      "utf-8",
    );
    expect(productsCss).not.toMatch(/:root\s*\{/);
    expect(productsCss).toContain(".plp-drawer-backdrop");

    const loadedLinks = rootLinks();
    const serializedLinks = JSON.stringify(loadedLinks);
    expect(serializedLinks).toContain("Cormorant");
    expect(serializedLinks).toContain("Be");
    expect(serializedLinks).toContain("Vietnam");
  });

  it("không chứa clickable div trong StorefrontCategoryDetail", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontCategoryDetail
                category={ROOT_CATEGORY}
                pageData={{
                  content: SAMPLE_PRODUCTS,
                  totalElements: 1,
                  totalPages: 1,
                  number: 0,
                  size: 12,
                }}
                query={parseCategoryProductQuery(
                  new URL("https://projectsale.vn/categories/gong-kinh"),
                  "gong-kinh",
                )}
                facets={FACETS_WITH_LENS}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/categories/gong-kinh"] },
    );
    const { container } = render(<RouterProvider router={router} />);
    expect(container.querySelectorAll('div[role="button"]')).toHaveLength(0);
    expect(container.querySelectorAll("div[onclick]")).toHaveLength(0);
  });
});
