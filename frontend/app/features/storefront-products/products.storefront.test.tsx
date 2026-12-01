import { cleanup, render, screen } from "@testing-library/react";
import { createRoutesStub, MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import * as productApi from "~/features/admin-products/api/product.api";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import * as httpServer from "~/lib/http.server";
import {
  loader as productsLoader,
  meta as productsMeta,
} from "~/routes/products";
import { StorefrontProductCatalog } from "./components/StorefrontProductCatalog";
import {
  buildProductListMeta,
  buildStorefrontProductsHref,
  parseStorefrontProductQuery,
} from "./lib/storefront-product-query";

const SAMPLE_BRAND: BrandItem = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  name: "Atelier Mira",
  slug: "atelier-mira",
  logo_url: "/landing/panel-shell-800.webp",
  info: "Thương hiệu gọng kính thủ công.",
  meta_title: null,
  meta_description: null,
  status: "ACTIVE",
  product_count: 5,
  created_at: null,
  updated_at: null,
};

const SAMPLE_PRODUCTS: ProductListItem[] = [
  {
    id: "11111111-1111-4111-8111-000000000001",
    slug: "gong-kinh-tron-acetate-titanium",
    name: "Gọng kính tròn Acetate – Titanium",
    thumbnail_url: "/landing/panel-shell-800.webp",
    min_price: 1_290_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.6,
    review_count: 0,
    in_stock: true,
    variant_count: 6,
    status: "ACTIVE",
    brand: {
      id: SAMPLE_BRAND.id,
      name: SAMPLE_BRAND.name,
      slug: SAMPLE_BRAND.slug,
    },
    category: {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000011",
      name: "Gọng kính tròn",
      slug: "gong-kinh-tron",
    },
    created_at: "2026-11-20T12:00:00Z",
    updated_at: "2026-11-20T12:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-000000000002",
    slug: "gong-kinh-vuong-titanium",
    name: "Gọng kính vuông Titanium",
    thumbnail_url: "/landing/panel-boot-800.webp",
    min_price: 1_590_000,
    gender: "MALE",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 0,
    in_stock: false,
    variant_count: 2,
    status: "ACTIVE",
    brand: {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000002",
      name: "Kuro Optics",
      slug: "kuro-optics",
    },
    category: {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000012",
      name: "Gọng kính vuông",
      slug: "gong-kinh-vuong",
    },
    created_at: "2026-11-19T12:00:00Z",
    updated_at: "2026-11-19T12:00:00Z",
  },
];

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("storefront product query and SEO meta", () => {
  it("sanitizes invalid URL params and swaps reversed minPrice/maxPrice", () => {
    const query = parseStorefrontProductQuery(
      new URL(
        "https://projectsale.vn/products?minPrice=5000000&maxPrice=1000000&page=-5&sort=hack&gender=male",
      ),
    );
    expect(query.minPrice).toBe(1_000_000);
    expect(query.maxPrice).toBe(5_000_000);
    expect(query.priceRangeSwapped).toBe(true);
    expect(query.page).toBe(1);
    expect(query.sort).toBe("createdAt,desc");
    expect(query.gender).toBe("MALE");

    const badPrice = parseStorefrontProductQuery(
      new URL("https://projectsale.vn/products?minPrice=abc&maxPrice=-10"),
    );
    expect(badPrice.minPrice).toBeNull();
    expect(badPrice.maxPrice).toBeNull();
  });

  it("emits canonical and robots according to the SEO matrix", () => {
    const page1 = buildProductListMeta({
      origin: "https://projectsale.vn",
      query: parseStorefrontProductQuery(
        new URL("https://projectsale.vn/products"),
      ),
    });
    expect(page1).toContainEqual({
      title: "Sản phẩm mắt kính chính hãng — ProjectSale",
    });
    expect(page1).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/products",
    });
    expect(page1).not.toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    const page2 = buildProductListMeta({
      origin: "https://projectsale.vn",
      query: parseStorefrontProductQuery(
        new URL("https://projectsale.vn/products?page=2"),
      ),
    });
    expect(page2).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/products?page=2",
    });
    expect(page2).not.toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });

    const filtered = buildProductListMeta({
      origin: "https://projectsale.vn",
      query: parseStorefrontProductQuery(
        new URL("https://projectsale.vn/products?q=titanium&page=2"),
      ),
    });
    expect(filtered).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/products",
    });
    expect(filtered).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("preserves filters on pagination links and resets page when clearing a filter", () => {
    const query = parseStorefrontProductQuery(
      new URL(
        "https://projectsale.vn/products?category=gong-kinh&brand=atelier-mira&page=2",
      ),
    );
    expect(buildStorefrontProductsHref(query, { page: 3 })).toBe(
      "/products?category=gong-kinh&brand=atelier-mira&page=3",
    );
    expect(buildStorefrontProductsHref(query, { brand: "", page: 1 })).toBe(
      "/products?category=gong-kinh",
    );
  });
});

describe("Storefront /products SSR loader", () => {
  it("loads products without cookies using createPublicServerApi", async () => {
    const publicSpy = vi
      .spyOn(httpServer, "createPublicServerApi")
      .mockReturnValue({} as never);
    const listSpy = vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: SAMPLE_PRODUCTS,
      number: 0,
      size: 12,
      totalElements: 18,
      totalPages: 2,
    });
    vi.spyOn(categoryApi, "getPublicCategoryTree").mockResolvedValue([]);
    vi.spyOn(brandApi, "listBrands").mockResolvedValue({
      content: [SAMPLE_BRAND],
      number: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });

    const loaded = await productsLoader({
      request: new Request("https://projectsale.vn/products?brand=atelier-mira"),
      context: {},
      params: {},
    } as never);

    expect(publicSpy).toHaveBeenCalledTimes(1);
    expect(listSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ brand: "atelier-mira", page: 0, size: 12 }),
      expect.any(AbortSignal),
    );
    expect(loaded.loadError).toBeNull();
    expect(loaded.brandName).toBe("Atelier Mira");
    expect(loaded.pageData.totalElements).toBe(18);

    const meta = productsMeta({ loaderData: loaded } as never);
    expect(meta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("returns a friendly loadError instead of throwing 500 when backend fails", async () => {
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    vi.spyOn(productApi, "listProducts").mockRejectedValue(
      new Error("ECONNREFUSED"),
    );
    vi.spyOn(categoryApi, "getPublicCategoryTree").mockRejectedValue(
      new Error("ECONNREFUSED"),
    );
    vi.spyOn(brandApi, "listBrands").mockRejectedValue(
      new Error("ECONNREFUSED"),
    );

    const loaded = await productsLoader({
      request: new Request("https://projectsale.vn/products"),
      context: {},
      params: {},
    } as never);

    expect(loaded.loadError).toBeTruthy();
    expect(loaded.pageData.content).toEqual([]);
  });
});

describe("StorefrontProductCatalog UI and navigation", () => {
  it("renders a single h1, product cards, sold-out badge, filter chips and pagination", () => {
    const query = parseStorefrontProductQuery(
      new URL("https://projectsale.vn/products?brand=atelier-mira&page=1"),
    );

    const Stub = createRoutesStub([
      {
        path: "/products",
        Component: () => (
          <StorefrontProductCatalog
            pageData={{
              content: SAMPLE_PRODUCTS,
              number: 0,
              size: 12,
              totalElements: 18,
              totalPages: 2,
            }}
            query={query}
            categories={[]}
            brands={[SAMPLE_BRAND]}
            brandName="Atelier Mira"
          />
        ),
      },
    ]);

    render(<Stub initialEntries={["/products?brand=atelier-mira&page=1"]} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const productLinks = screen.getAllByRole("link", {
      name: "Gọng kính tròn Acetate – Titanium",
    });
    expect(productLinks.length).toBeGreaterThanOrEqual(1);
    expect(productLinks[0]).toHaveAttribute(
      "href",
      "/products/gong-kinh-tron-acetate-titanium",
    );
    expect(screen.getByText("Hết hàng")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Trang sau/i }),
    ).toHaveAttribute("href", "/products?brand=atelier-mira&page=2");
    expect(
      screen.getByRole("link", { name: /Xóa bộ lọc Thương hiệu: Atelier Mira/i }),
    ).toHaveAttribute("href", "/products");
  });

  it("links to /products from Brand detail, Category detail and Footer", () => {
    const categoryDetail: CategoryDetail = {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000001",
      name: "Gọng kính",
      slug: "gong-kinh",
      parent_id: null,
      path: "/1/",
      depth: 1,
      image_url: null,
      meta_title: null,
      meta_description: null,
      status: "ACTIVE",
      product_count: 8,
      created_at: null,
      updated_at: null,
      breadcrumb: [
        {
          id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000001",
          name: "Gọng kính",
          slug: "gong-kinh",
        },
      ],
      children: [],
    };

    render(
      <MemoryRouter>
        <StorefrontBrandDetail brand={SAMPLE_BRAND} />
        <StorefrontCategoryDetail category={categoryDetail} />
        <StorefrontFooter />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: "Xem sản phẩm Atelier Mira" }),
    ).toHaveAttribute("href", "/products?brand=atelier-mira");
    expect(
      screen.getByRole("link", { name: "Xem sản phẩm Gọng kính" }),
    ).toHaveAttribute("href", "/products?category=gong-kinh");
    expect(
      screen.getByRole("link", { name: "Sản phẩm" }),
    ).toHaveAttribute("href", "/products");
  });
});
