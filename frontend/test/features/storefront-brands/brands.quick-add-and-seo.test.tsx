import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import {
  createMemoryRouter,
  createStaticHandler,
  createStaticRouter,
  Outlet,
  RouterProvider,
  StaticRouterProvider,
} from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import { Toaster } from "~/components/store/Toaster";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { MiniCartDrawer } from "~/features/cart/components/MiniCartDrawer";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandDetailJsonLd,
  buildBrandListJsonLd,
} from "~/features/storefront-brands/lib/brand-json-ld";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import { links as rootLinks } from "~/root";
import BrandsRoute from "~/routes/brands";
import BrandDetailRoute from "~/routes/brands.$slug";
import { useNotificationStore } from "~/stores/notification.store";

const SAMPLE_BRAND: BrandItem = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  name: "Atelier Mira",
  slug: "atelier-mira",
  logo_url: "/landing/panel-shell-800.webp",
  info: "Thương hiệu gọng kính thủ công kết hợp Acetate Nhật Bản và Beta-Titanium.",
  meta_title: null,
  meta_description: null,
  status: "ACTIVE",
  product_count: 4,
  created_at: "2026-11-01T08:00:00Z",
  updated_at: "2026-11-01T08:00:00Z",
  category_lines: [{ slug: "gong-kinh", name: "Gọng kính" }],
  preview_products: [
    {
      id: "11111111-1111-4111-8111-000000000001",
      slug: "gong-kinh-tron-acetate-titanium",
      name: "Gọng kính tròn Acetate – Titanium",
      primary_image_url: "/landing/panel-shell-800.webp",
      min_price: 1290000,
      in_stock: true,
    },
  ],
};

const IN_STOCK_PRODUCT: ProductListItem = {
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
    {
      color: "Xám khói",
      image_url: "/landing/panel-boot-800.webp",
      in_stock: true,
    },
  ],
  quick_variants: [
    {
      id: "var-48",
      sku: "SKU-48",
      color: "Đen hổ phách",
      size: "48□20",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      price: 1290000,
      in_stock: true,
    },
    {
      id: "var-50",
      sku: "SKU-50",
      color: "Đen hổ phách",
      size: "50□20",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      price: 1290000,
      in_stock: false,
    },
    {
      id: "var-smk-48",
      sku: "SKU-SMK-48",
      color: "Xám khói",
      size: "48□20",
      material: "Titanium",
      lens_option: "Chỉ gọng",
      price: 1490000,
      in_stock: true,
    },
  ],
  min_price: 1290000,
  gender: "UNISEX",
  has_lens: false,
  warranty_months: 12,
  rating_avg: 4.8,
  review_count: 12,
  in_stock: true,
  variant_count: 3,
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
};

const OUT_OF_STOCK_PRODUCT: ProductListItem = {
  ...IN_STOCK_PRODUCT,
  id: "11111111-1111-4111-8111-000000000002",
  slug: "gong-kinh-vuong-titanium",
  name: "Gọng kính vuông Titanium",
  color_swatches: [],
  quick_variants: [],
  min_price: 1590000,
  rating_avg: 0,
  review_count: 0,
  in_stock: false,
};

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
  useNotificationStore.getState().clear();
});

describe("ProductCard trên /brands/:slug (0 sao, Tạm hết hàng, Swatch, Quick-Add → MiniCartDrawer)", () => {
  it("ẩn hoàn toàn sao đánh giá khi showRating={false} nhưng vẫn tương thích ngược mặc định cho PLP", () => {
    const noRatingRouter = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <>
              <ProductCard
                product={IN_STOCK_PRODUCT}
                showRating={false}
                outOfStockLabel="Tạm hết hàng"
              />
              <ProductCard
                product={OUT_OF_STOCK_PRODUCT}
                showRating={false}
                outOfStockLabel="Tạm hết hàng"
              />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={noRatingRouter} />);

    expect(screen.queryByText("★")).toBeNull();
    expect(screen.queryByText(/4\.8/)).toBeNull();
    expect(screen.queryByText(/Chưa có đánh giá/)).toBeNull();
    expect(screen.getAllByText("Tạm hết hàng").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("button", { name: "Tạm hết hàng" })).toBeDisabled();

    cleanup();
    const defaultRouter = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <>
              <ProductCard product={IN_STOCK_PRODUCT} />
              <ProductCard product={OUT_OF_STOCK_PRODUCT} />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={defaultRouter} />);

    expect(screen.getByText(/4\.8 \(12\)/)).toBeInTheDocument();
    expect(screen.getByText("Chưa có đánh giá")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hết hàng" })).toBeDisabled();
  });

  it("hỗ trợ đổi Color Swatch và + Thêm nhanh kết nối CartProvider mở MiniCartDrawer", async () => {
    const addedCartDetail = {
      id: "cart-1",
      cart_token: "guest-tok",
      currency: "VND" as const,
      items: [
        {
          item_id: "item-1",
          product_id: IN_STOCK_PRODUCT.id,
          product_slug: IN_STOCK_PRODUCT.slug,
          product_name: IN_STOCK_PRODUCT.name,
          brand_name: SAMPLE_BRAND.name,
          thumbnail_url: IN_STOCK_PRODUCT.thumbnail_url,
          variant_id: "var-48",
          sku: "SKU-48",
          color: "Đen hổ phách",
          size: "48□20",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          variant_label: "Đen hổ phách / 48–20",
          quantity: 1,
          unit_price: 1290000,
          line_total: 1290000,
          available_stock: 5,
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
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            cart: addedCartDetail,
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
        json: async () => ({ ok: true, cart: addedCartDetail }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const router = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={SAMPLE_BRAND}
                products={[IN_STOCK_PRODUCT, OUT_OF_STOCK_PRODUCT]}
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
      `[data-product-id="${IN_STOCK_PRODUCT.id}"]`,
    )!;
    const smokeSwatch = within(card).getByRole("button", { name: "Màu Xám khói" });
    fireEvent.click(smokeSwatch);
    expect(smokeSwatch).toHaveAttribute("aria-pressed", "true");
    expect(
      card.querySelector<HTMLImageElement>(".plp-card__img--primary"),
    ).toHaveAttribute("src", "/landing/panel-boot-800.webp");

    fireEvent.click(within(card).getByRole("button", { name: "Màu Đen hổ phách" }));
    fireEvent.click(within(card).getByRole("button", { name: "+ Thêm nhanh" }));

    expect(within(card).getByRole("button", { name: "50–20" })).toBeDisabled();
    fireEvent.click(within(card).getByRole("button", { name: "48–20" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const viewCartAction = await screen.findByRole("button", { name: "Xem giỏ" });
    fireEvent.click(viewCartAction);

    const drawer = await screen.findByRole("dialog", { name: /Giỏ hàng/i });
    expect(within(drawer).getByText("Gọng kính tròn Acetate – Titanium")).toBeInTheDocument();
  });
});

describe("Technical SEO JSON-LD, Routes SSR, Fonts & Warm Minimalist CSS Audit (AC-15..AC-17)", () => {
  it("brand-json-ld.ts xuất BreadcrumbList + CollectionPage/Brand, escape XSS và tuyệt đối không có aggregateRating", () => {
    const listBlocks = buildBrandListJsonLd({
      origin: "https://projectsale.vn",
      brands: [{ ...SAMPLE_BRAND, name: "Atelier </script> Mira" }],
    });
    const serializedList = serializeJsonLd(listBlocks);
    expect(serializedList).toContain('"@type":"BreadcrumbList"');
    expect(serializedList).toContain('"@type":"CollectionPage"');
    expect(serializedList).toContain('"@type":"ItemList"');
    expect(serializedList).not.toContain("</script>");
    expect(serializedList).toContain("\\u003c/script\\u003e");
    expect(serializedList).not.toContain("aggregateRating");

    const detailBlocks = buildBrandDetailJsonLd({
      origin: "https://projectsale.vn",
      brand: { ...SAMPLE_BRAND, info: "Mô tả </script> an toàn" },
    });
    const serializedDetail = serializeJsonLd(detailBlocks);
    expect(serializedDetail).toContain('"@type":"BreadcrumbList"');
    expect(serializedDetail).toContain('"@type":"Brand"');
    expect(serializedDetail).not.toContain("</script>");
    expect(serializedDetail).not.toContain("aggregateRating");
  });

  it("BrandsRoute đọc navCategories từ root loader và render đầy đủ qua SSR renderToString không flicker ([RULE-RD-01])", async () => {
    const brandsLoaderData = {
      pageData: {
        content: [SAMPLE_BRAND],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 12,
      },
      query: {
        q: "",
        category: "",
        sort: "name,asc" as const,
        page: 1,
        apiPage: 0,
        size: 12,
      },
      origin: "https://projectsale.vn",
      loadError: null,
    };

    const listHandler = createStaticHandler([
      {
        id: "root",
        path: "/",
        loader: () => ({
          navCategories: [
            {
              id: "c-1",
              name: "Gọng kính",
              slug: "gong-kinh",
              parent_id: null,
              path: "/1/",
              depth: 1,
              image_url: null,
              meta_title: null,
              meta_description: null,
              status: "ACTIVE" as const,
              product_count: 5,
              created_at: null,
              updated_at: null,
              children: [],
            },
          ],
        }),
        Component: Outlet,
        children: [
          {
            path: "brands",
            Component: () => (
              <BrandsRoute
                loaderData={brandsLoaderData}
                params={{}}
                matches={[] as never}
              />
            ),
          },
        ],
      },
    ]);
    const listContext = await listHandler.query(new Request("https://projectsale.vn/brands"));
    if (listContext instanceof Response) {
      throw listContext;
    }
    const listRouter = createStaticRouter(listHandler.dataRoutes, listContext);
    const ssrHtml = renderToString(
      <StaticRouterProvider router={listRouter} context={listContext} />,
    );

    expect(ssrHtml).toContain("Thương hiệu mắt kính chính hãng");
    expect(ssrHtml).toContain("Atelier Mira");
    expect(ssrHtml).toContain("Gọng kính");
    expect(ssrHtml).toContain("application/ld+json");
    expect(ssrHtml).not.toContain("aggregateRating");

    const detailHandler = createStaticHandler([
      {
        path: "/brands/:slug",
        Component: () => (
          <CartProvider isAuthenticated={false}>
            <BrandDetailRoute
              loaderData={{
                brand: SAMPLE_BRAND,
                products: [IN_STOCK_PRODUCT],
                otherBrands: [],
                origin: "https://projectsale.vn",
              }}
              params={{ slug: "atelier-mira" }}
              matches={[] as never}
            />
          </CartProvider>
        ),
      },
    ]);
    const detailContext = await detailHandler.query(
      new Request("https://projectsale.vn/brands/atelier-mira"),
    );
    if (detailContext instanceof Response) {
      throw detailContext;
    }
    const detailRouter = createStaticRouter(detailHandler.dataRoutes, detailContext);
    const detailSsrHtml = renderToString(
      <StaticRouterProvider router={detailRouter} context={detailContext} />,
    );

    expect(detailSsrHtml).toContain("Atelier Mira");
    expect(detailSsrHtml).toContain("Gọng kính tròn Acetate – Titanium");
    expect(detailSsrHtml).toContain("application/ld+json");
    expect(detailSsrHtml).not.toContain("Chưa có đánh giá");
    expect(detailSsrHtml).not.toContain("aggregateRating");
  });

  it("root.tsx nạp Cormorant Garamond & Be Vietnam Pro và storefront-brands.css tuân thủ Warm Minimalist Optical v6 Final", () => {
    const links = rootLinks();
    const serializedLinks = JSON.stringify(links);
    expect(serializedLinks).toContain("fonts.googleapis.com");
    expect(serializedLinks).toContain("fonts.gstatic.com");
    expect(serializedLinks).toContain("Cormorant+Garamond");
    expect(serializedLinks).toContain("Be+Vietnam+Pro");
    expect(serializedLinks).toContain("display=swap");
    expect(serializedLinks).not.toContain("IBM+Plex+Mono");

    const cssPath = resolve(
      __dirname,
      "../../../app/features/storefront-brands/styles/storefront-brands.css",
    );
    const css = readFileSync(cssPath, "utf-8");

    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toContain("IBM Plex Mono");
    expect(css).not.toContain("1px solid #0a0a0a");
    expect(css).toContain("min(1760px, 100%)");
    expect(css).toContain("#f8f6f2");
    expect(css).toContain("#46604d");
    expect(css).toContain("Cormorant Garamond");
    expect(css).toContain("Be Vietnam Pro");
    expect(css).toContain("24px");
    expect(css).toContain("18px");
    expect(css).toContain("9999px");
    expect(css).toContain("align-items: stretch");
    expect(css).toContain("justify-content: space-between");
    expect(css).toContain("focus-visible");
    expect(css).toContain("44px");
  });

  it("không chứa clickable div trên cả /brands và /brands/:slug", () => {
    const dirRouter = createMemoryRouter(
      [
        {
          path: "/brands",
          element: (
            <StorefrontBrandDirectory
              pageData={{
                content: [SAMPLE_BRAND],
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
              loadError={null}
            />
          ),
        },
      ],
      { initialEntries: ["/brands"] },
    );
    const dirRender = render(<RouterProvider router={dirRouter} />);
    expect(dirRender.container.querySelectorAll("div[role='button'], div[onclick]")).toHaveLength(0);

    cleanup();
    const detailRouter = createMemoryRouter(
      [
        {
          path: "/brands/:slug",
          element: (
            <CartProvider isAuthenticated={false}>
              <StorefrontBrandDetail
                brand={SAMPLE_BRAND}
                products={[IN_STOCK_PRODUCT]}
                otherBrands={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/brands/atelier-mira"] },
    );
    const detailRender = render(<RouterProvider router={detailRouter} />);
    expect(detailRender.container.querySelectorAll("div[role='button'], div[onclick]")).toHaveLength(0);
  });
});
