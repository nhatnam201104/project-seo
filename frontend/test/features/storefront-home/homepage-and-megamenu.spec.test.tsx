import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import {
  createMemoryRouter,
  createRoutesStub,
  MemoryRouter,
  RouterProvider,
} from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

if (typeof window !== "undefined" && typeof window.PointerEvent === "undefined") {
  class JsdomPointerEvent extends MouseEvent {
    readonly pointerId: number;
    readonly pointerType: string;

    constructor(type: string, params: PointerEventInit = {}) {
      super(type, params);
      this.pointerId = params.pointerId ?? 0;
      this.pointerType = params.pointerType ?? "mouse";
    }
  }
  Object.defineProperty(window, "PointerEvent", {
    configurable: true,
    writable: true,
    value: JsdomPointerEvent,
  });
}

const categoryApi = vi.hoisted(() => ({
  getCategoryTree: vi.fn(),
}));

const brandApi = vi.hoisted(() => ({
  listPublicBrands: vi.fn(),
}));

const productApi = vi.hoisted(() => ({
  listProducts: vi.fn(),
  getProductFacets: vi.fn(),
}));

const cartApi = vi.hoisted(() => ({
  getCartSummary: vi.fn(),
  getSavedItems: vi.fn(),
}));

const getAuthMock = vi.hoisted(() =>
  vi.fn(async () => ({
    user: null as { id: string; email: string } | null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null as string | null,
  })),
);

vi.mock("~/features/admin-categories/api/category.api", () => categoryApi);
vi.mock("~/features/admin-brands/api/brand.api", () => brandApi);
vi.mock("~/features/admin-products/api/product.api", () => productApi);
vi.mock("~/features/cart/api/cart.api", () => cartApi);
vi.mock("~/lib/http.server", () => ({
  createPublicServerApi: vi.fn(() => ({})),
}));
vi.mock("~/lib/auth.server", () => ({
  getAuth: getAuthMock,
}));

import { ClientHeader } from "~/components/layout/client/ClientHeader";
import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import {
  ALL_POLICY_PAGES,
  POLICY_PAGES,
  SERVICE_POLICY_PAGES,
} from "~/components/storefront/storefront-content";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { HomeCuratedShowcase } from "~/features/storefront-home/components/HomeCuratedShowcase";
import { HomeFeaturedSection } from "~/features/storefront-home/components/HomeFeaturedSection";
import { HomePage } from "~/features/storefront-home/components/HomePage";
import { buildCuratedGroups } from "~/features/storefront-home/lib/curated-groups";
import {
  HEADER_NAV_ITEMS,
  HOME_CATEGORIES,
  HOME_FEATURED_TABS,
  HOME_MAIN_BANNER,
  HOME_SERVICES,
  HOME_SUB_BANNERS,
} from "~/features/storefront-home/lib/homepage-content";
import type {
  HomePageLoaderData,
  StorefrontNavData,
} from "~/features/storefront-home/lib/homepage.types";
import {
  clearPublicNavCache,
  getCachedPublicNavData,
  PUBLIC_NAV_CACHE_TTL_MS,
} from "~/features/storefront-home/lib/public-nav-cache.server";
import LandingRoute, {
  loader as landingLoader,
  meta as landingMeta,
} from "~/routes/landing";
import {
  ErrorBoundary as PolicyErrorBoundary,
  loader as policyLoader,
  meta as policyMeta,
} from "~/routes/policies.$slug";

const REPO_ROOT = resolve(__dirname, "../../../..");
const FE_ROOT = resolve(__dirname, "../../..");

function makeProduct(overrides: Partial<ProductListItem> & { id: string; slug: string; name: string }): ProductListItem {
  return {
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
        id: `var-${overrides.id}`,
        sku: `SKU-${overrides.id}`,
        color: "Đen hổ phách",
        size: "48□20",
        material: "Titanium",
        lens_option: "Lọc ánh sáng xanh",
        price: 1_490_000,
        in_stock: true,
      },
    ],
    min_price: 1_490_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 4.9,
    review_count: 88,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: { id: "brand-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-1", name: "Gọng kính", slug: "gong-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

const SAMPLE_CATEGORIES: CategoryTreeNode[] = [
  {
    id: "cat-gong-kinh",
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
        id: "cat-gong-tron",
        name: "Gọng kính tròn",
        slug: "gong-kinh-tron",
        parent_id: "cat-gong-kinh",
        path: "/1/2/",
        depth: 2,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 4,
        created_at: null,
        updated_at: null,
        children: [],
      },
    ],
  },
  {
    id: "cat-trong-kinh",
    name: "Tròng kính",
    slug: "trong-kinh",
    parent_id: null,
    path: "/2/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 6,
    created_at: null,
    updated_at: null,
    children: [
      {
        id: "cat-blue-light",
        name: "Tròng chống ánh sáng xanh",
        slug: "trong-chong-anh-sang-xanh",
        parent_id: "cat-trong-kinh",
        path: "/2/3/",
        depth: 2,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 3,
        created_at: null,
        updated_at: null,
        children: [],
      },
    ],
  },
  {
    id: "cat-kinh-mat",
    name: "Kính mát",
    slug: "kinh-mat",
    parent_id: null,
    path: "/3/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: null,
    updated_at: null,
    children: [],
  },
  {
    id: "cat-phu-kien",
    name: "Phụ kiện",
    slug: "phu-kien-mat-kinh",
    parent_id: null,
    path: "/4/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 2,
    created_at: null,
    updated_at: null,
    children: [],
  },
];

const SAMPLE_BRANDS: BrandItem[] = [
  {
    id: "brand-1",
    name: "Atelier Mira",
    slug: "atelier-mira",
    logo_url: null,
    info: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 8,
    created_at: null,
    updated_at: null,
  },
  {
    id: "brand-hidden",
    name: "Hidden Brand",
    slug: "hidden-brand",
    logo_url: null,
    info: null,
    meta_title: null,
    meta_description: null,
    status: "INACTIVE",
    product_count: 1,
    created_at: null,
    updated_at: null,
  },
];

const SAMPLE_FACETS = {
  ...EMPTY_PRODUCT_FACETS,
  materials: [
    { value: "Acetate", count: 5 },
    { value: "Titanium", count: 4 },
  ],
  face_tags: [
    { value: "Mặt tròn", count: 6 },
    { value: "Oval", count: 5 },
  ],
  lens_options: [
    { value: "Lọc ánh sáng xanh", count: 4 },
    { value: "Tròng đổi màu", count: 2 },
  ],
} as ProductFacets;

const SAMPLE_PRODUCTS: ProductListItem[] = [
  makeProduct({
    id: "p-office",
    slug: "gong-nhe-loc-anh-sang-xanh",
    name: "Gọng nhẹ lọc ánh sáng xanh",
    category: { id: "cat-blue-light", name: "Tròng chống ánh sáng xanh", slug: "trong-chong-anh-sang-xanh" },
    quick_variants: [
      {
        id: "v-office",
        sku: "OFF-1",
        color: "Đen",
        size: "48□20",
        material: "TR90",
        lens_option: "Lọc ánh sáng xanh",
        price: 1_290_000,
        in_stock: true,
      },
    ],
  }),
  makeProduct({
    id: "p-lightweight",
    slug: "gong-titanium-beta-sieunhe",
    name: "Gọng Beta-Titanium siêu nhẹ",
    category: { id: "cat-gong-kinh", name: "Gọng kính", slug: "gong-kinh" },
    quick_variants: [
      {
        id: "v-light",
        sku: "LGT-1",
        color: "Bạc",
        size: "50□20",
        material: "Beta-Titanium",
        lens_option: "Chỉ gọng",
        price: 1_890_000,
        in_stock: true,
      },
      {
        id: "v-light-2",
        sku: "LGT-2",
        color: "Bạc",
        size: "52□20",
        material: "Beta-Titanium",
        lens_option: "Chỉ gọng",
        price: 1_890_000,
        in_stock: true,
      },
    ],
  }),
  makeProduct({
    id: "p-outdoor",
    slug: "kinh-mat-doi-mau-uv400",
    name: "Kính mát UV400 đổi màu",
    category: { id: "cat-kinh-mat", name: "Kính mát", slug: "kinh-mat" },
    quick_variants: [
      {
        id: "v-out",
        sku: "OUT-1",
        color: "Xám khói",
        size: "52□18",
        material: "Acetate",
        lens_option: "Tròng đổi màu",
        price: 2_190_000,
        in_stock: true,
      },
    ],
  }),
  makeProduct({
    id: "p-everyday",
    slug: "gong-tron-deo-moi-ngay",
    name: "Gọng tròn đeo mỗi ngày",
    category: { id: "cat-gong-tron", name: "Gọng kính tròn", slug: "gong-kinh-tron" },
    quick_variants: [
      {
        id: "v-day",
        sku: "DAY-1",
        color: "Hổ phách",
        size: "48□20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        price: 1_190_000,
        in_stock: true,
      },
    ],
  }),
  makeProduct({
    id: "p-accessory",
    slug: "hop-kinh-da-mem",
    name: "Hộp kính da mềm",
    category: { id: "cat-phu-kien", name: "Phụ kiện", slug: "phu-kien-mat-kinh" },
    quick_variants: [
      {
        id: "v-acc",
        sku: "ACC-1",
        color: "Nâu",
        size: "160mm",
        material: "Da",
        lens_option: null,
        price: 290_000,
        in_stock: true,
      },
    ],
  }),
];

const SAMPLE_NAV_DATA: StorefrontNavData = {
  categories: SAMPLE_CATEGORIES,
  brands: SAMPLE_BRANDS,
  facets: SAMPLE_FACETS,
  featuredProducts: SAMPLE_PRODUCTS.slice(0, 3),
};

const SAMPLE_HOME_DATA: HomePageLoaderData = {
  featuredByTab: {
    all: SAMPLE_PRODUCTS.slice(0, 4),
    "gong-kinh": [SAMPLE_PRODUCTS[1]!, SAMPLE_PRODUCTS[3]!],
    "trong-kinh": [SAMPLE_PRODUCTS[0]!],
    "kinh-mat": [SAMPLE_PRODUCTS[2]!],
    "phu-kien-mat-kinh": [SAMPLE_PRODUCTS[4]!],
  },
  curatedGroups: [
    {
      key: "office-blue-light",
      eyebrow: "Văn phòng",
      title: "Văn phòng & Lọc ánh sáng xanh",
      description: "Giảm mỏi mắt trước màn hình cả ngày.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/products?lensOption=L%E1%BB%8Dc+%C3%A1nh+s%C3%A1ng+xanh",
      posterUrl: "/landing/hero-1600.webp",
      posterAlt: "Văn phòng & Lọc ánh sáng xanh",
      products: [SAMPLE_PRODUCTS[0]!, SAMPLE_PRODUCTS[1]!],
    },
    {
      key: "lightweight-frames",
      eyebrow: "Nhẹ êm",
      title: "Gọng siêu nhẹ · Titanium & Acetate",
      description: "Đeo nhẹ tênh không hằn sống mũi.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/products?material=Titanium,Beta-Titanium,Acetate",
      posterUrl: "/landing/panel-shell-800.webp",
      posterAlt: "Gọng siêu nhẹ",
      products: [SAMPLE_PRODUCTS[1]!, SAMPLE_PRODUCTS[3]!],
    },
    {
      key: "outdoor-uv-photochromic",
      eyebrow: "Ngoài trời",
      title: "Ngoài trời · UV400 & Đổi màu",
      description: "Chắn tia UV400 và tự điều chỉnh dưới nắng.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/categories/kinh-mat",
      posterUrl: "/landing/statement-800.webp",
      posterAlt: "Ngoài trời UV400",
      products: [SAMPLE_PRODUCTS[2]!],
    },
    {
      key: "everyday-face-shapes",
      eyebrow: "Hằng ngày",
      title: "Dáng kính dễ đeo mỗi ngày",
      description: "Hài hòa cho nhiều dáng mặt Việt.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/categories/gong-kinh",
      posterUrl: "/landing/panel-boot-800.webp",
      posterAlt: "Dáng kính dễ đeo",
      products: [SAMPLE_PRODUCTS[3]!, SAMPLE_PRODUCTS[0]!],
    },
  ],
  categories: SAMPLE_CATEGORIES,
  origin: "https://projectsale.vn",
  degraded: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  clearPublicNavCache();
  getAuthMock.mockResolvedValue({
    user: null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null,
  });
  cartApi.getCartSummary.mockResolvedValue(null);
  cartApi.getSavedItems.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Header 5-branch navigation, Mega Menu, SSR cart text and 4 responsive breakpoints", () => {
  it("renders 5 top-level nav items, opens 4-column Mega Menu with DB data and 0 stars, keeps About non-mega", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CartProvider isAuthenticated={false}>
              <ClientHeader user={null} categories={SAMPLE_CATEGORIES} navData={SAMPLE_NAV_DATA} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    expect(HEADER_NAV_ITEMS).toHaveLength(5);
    const header = screen.getByTestId("sf-header");
    expect(header).toBeInTheDocument();

    const gongKinh = screen.getByTestId("sf-nav-gong-kinh");
    const trongKinh = screen.getByTestId("sf-nav-trong-kinh");
    const kinhMat = screen.getByTestId("sf-nav-kinh-mat");
    const phuKien = screen.getByTestId("sf-nav-phu-kien-mat-kinh");
    const about = screen.getByTestId("sf-nav-about");

    expect(gongKinh).toHaveTextContent(/^Gọng kính$/i);
    expect(gongKinh).toHaveAttribute("href", "/categories/gong-kinh");
    expect(trongKinh).toHaveTextContent(/^Tròng kính$/i);
    expect(trongKinh).toHaveAttribute("href", "/categories/trong-kinh");
    expect(kinhMat).toHaveTextContent(/^Kính mát$/i);
    expect(kinhMat).toHaveAttribute("href", "/categories/kinh-mat");
    expect(phuKien).toHaveTextContent(/^Phụ kiện$/i);
    expect(phuKien).toHaveAttribute("href", "/categories/phu-kien-mat-kinh");
    expect(about).toHaveTextContent(/^About$/i);
    expect(about).toHaveAttribute("href", "/#curated-showcase");

    await user.hover(about);
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    await user.hover(gongKinh);
    const megaMenu = await screen.findByTestId("sf-mega-menu");
    expect(within(megaMenu).getByText("Kiểu dáng")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Chất liệu")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Thương hiệu")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Tính năng")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Atelier Mira")).toBeInTheDocument();
    expect(within(megaMenu).queryByText("Hidden Brand")).not.toBeInTheDocument();
    expect(within(megaMenu).getByText("Acetate")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Lọc ánh sáng xanh")).toBeInTheDocument();
    expect(within(megaMenu).queryByText(/★/)).not.toBeInTheDocument();
    expect(megaMenu.querySelectorAll(".plp-card__rating")).toHaveLength(0);

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();
    });
  });

  it("renders contiguous SSR Giỏ hàng (N), supports Mobile Drawer and enforces 4 header responsive CSS rules", () => {
    const html = renderToString(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <StorefrontHeader user={null} cartCount={2} navData={SAMPLE_NAV_DATA} />
        </CartProvider>
      </MemoryRouter>,
    );

    expect(html).toContain(">Giỏ hàng (2)<");
    expect(html).not.toContain(`Giỏ hàng (${"<"}!-- -->`);
    expect(html).toContain('aria-label="Giỏ hàng, 2 sản phẩm"');

    const storefrontCssPath = resolve(FE_ROOT, "app/components/storefront/storefront.css");
    expect(existsSync(storefrontCssPath)).toBe(true);
    const storefrontCss = readFileSync(storefrontCssPath, "utf8");
    expect(storefrontCss).toContain("1280px");
    expect(storefrontCss).toContain("1080px");
    expect(storefrontCss).toContain("920px");
    expect(storefrontCss).toContain("minmax(0, 1fr) auto minmax(0, 1fr)");
    expect(storefrontCss).toContain("sf-mobile-drawer");
  });
});

describe("Homepage 5 sections, zero scroll-jacking, policies SSR 200/404 and Curated Drag-to-Scroll", () => {
  it("renders 5 homepage sections in order with single h1, 0 Lenis/GSAP, and proper image priority", () => {
    expect(HOME_MAIN_BANNER.ctaHref).toBeTruthy();
    expect(HOME_SUB_BANNERS).toHaveLength(2);
    expect(HOME_SERVICES).toHaveLength(4);
    expect(HOME_CATEGORIES).toHaveLength(4);
    expect(HOME_FEATURED_TABS).toHaveLength(5);

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomePage data={SAMPLE_HOME_DATA} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const heroSection = screen.getByTestId("home-hero-section");
    const servicesSection = screen.getByTestId("home-services-section");
    const categoriesSection = screen.getByTestId("home-categories-section");
    const featuredSection = screen.getByTestId("home-featured-section");
    const curatedSection = screen.getByTestId("home-curated-showcase");

    expect(
      heroSection.compareDocumentPosition(servicesSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      servicesSection.compareDocumentPosition(categoriesSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      categoriesSection.compareDocumentPosition(featuredSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      featuredSection.compareDocumentPosition(curatedSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(screen.getByTestId("home-hero-main").querySelector("h1")).not.toBeNull();
    expect(screen.getByTestId("home-hero-sub-1")).toBeInTheDocument();
    expect(screen.getByTestId("home-hero-sub-2")).toBeInTheDocument();
    const heroImg = screen.getByTestId("home-hero-main").querySelector("img");
    expect(heroImg).toHaveAttribute("fetchpriority", "high");

    expect(container.querySelector(".lp-showcase-list")).toBeNull();
    expect(container.querySelector(".lp-gallery-track")).toBeNull();

    const homeCssPath = resolve(FE_ROOT, "app/features/storefront-home/styles/storefront-home.css");
    expect(existsSync(homeCssPath)).toBe(true);
    const homeCss = readFileSync(homeCssPath, "utf8");
    expect(homeCss).toContain("grid-template-columns: minmax(0, 1.62fr) minmax(360px, 0.88fr);");
    expect(homeCss).toContain("height: clamp(500px, calc(100svh - 110px), 740px);");
  });

  it("renders 4 service links directly to /policies/:slug, 4 category links to /categories/:slug, and serves 9 policy slugs SSR 200/404", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomePage data={SAMPLE_HOME_DATA} />
              <StorefrontFooter categories={SAMPLE_CATEGORIES} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    const services = screen.getByTestId("home-services-section");
    expect(
      within(services).getByRole("heading", {
        level: 2,
        name: "Chăm sóc thị lực minh bạch tại cửa hàng",
      }),
    ).toBeInTheDocument();
    const pageText = document.body.textContent ?? "";
    for (const banned of [
      "Bộ sưu tập Quang học Ấm áp",
      "Gọng nhẹ mỗi ngày",
      "Bảo vệ ngoài trời",
      "Chăm sóc thị lực toàn diện",
      "Danh mục chủ lực",
      "Tuyển chọn nổi bật",
    ]) {
      expect(pageText).not.toContain(banned);
    }
    expect(document.body.textContent ?? "").not.toContain(
      "Mỗi sản phẩm tại ProjectSale đều đi kèm",
    );

    expect(screen.getByTestId("home-service-card-tu-van").tagName).toBe("A");
    expect(screen.getByTestId("home-service-card-tu-van")).toHaveAttribute(
      "href",
      "/policies/tu-van-chon-kinh",
    );
    expect(screen.getByTestId("home-service-card-do-mat")).toHaveAttribute(
      "href",
      "/policies/do-mat-mien-phi",
    );
    expect(screen.getByTestId("home-service-card-xuat-xu")).toHaveAttribute(
      "href",
      "/policies/minh-bach-xuat-xu",
    );
    expect(screen.getByTestId("home-service-card-tan-tam")).toHaveAttribute(
      "href",
      "/policies/dich-vu-tan-tam",
    );

    expect(screen.getByTestId("home-category-card-gong-kinh")).toHaveAttribute(
      "href",
      "/categories/gong-kinh",
    );
    expect(screen.getByTestId("home-category-card-trong-kinh")).toHaveAttribute(
      "href",
      "/categories/trong-kinh",
    );
    expect(screen.getByTestId("home-category-card-kinh-mat")).toHaveAttribute(
      "href",
      "/categories/kinh-mat",
    );
    expect(screen.getByTestId("home-category-card-phu-kien-mat-kinh")).toHaveAttribute(
      "href",
      "/categories/phu-kien-mat-kinh",
    );

    expect(POLICY_PAGES).toHaveLength(5);
    expect(SERVICE_POLICY_PAGES).toHaveLength(4);
    expect(ALL_POLICY_PAGES).toHaveLength(9);

    for (const item of ALL_POLICY_PAGES) {
      const loaded = policyLoader({
        request: new Request(`https://projectsale.vn/policies/${item.slug}`),
        params: { slug: item.slug },
        context: {},
      } as never);
      expect(loaded.policy.slug).toBe(item.slug);
      const descriptors = policyMeta({ loaderData: loaded } as never);
      expect(descriptors).toContainEqual({
        tagName: "link",
        rel: "canonical",
        href: expect.stringContaining(`/policies/${item.slug}`),
      });
    }

    let thrown: unknown;
    try {
      policyLoader({
        request: new Request("https://projectsale.vn/policies/khong-ton-tai"),
        params: { slug: "khong-ton-tai" },
        context: {},
      } as never);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toMatchObject({ init: { status: 404 } });

    const aboutLink = within(screen.getByRole("contentinfo")).getByRole("link", {
      name: "Về ProjectSale",
    });
    expect(aboutLink).toHaveAttribute("href", "/#curated-showcase");
    expect(PolicyErrorBoundary).toBeDefined();
  });

  it("switches featured product tabs cleanly, avoids technical copy, and connects + Thêm nhanh to Cart", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        summary: {
          cart_token: "guest-tok",
          item_count: 1,
          total_quantity: 1,
          estimated_total: 1_890_000,
          has_issues: false,
          can_checkout: true,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomeFeaturedSection featuredByTab={SAMPLE_HOME_DATA.featuredByTab} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    expect(document.body.textContent ?? "").not.toContain(
      "Tự động đồng bộ từ kho sản phẩm",
    );
    const tablist = screen.getByTestId("home-featured-tabs");
    expect(tablist).toHaveAttribute("role", "tablist");

    const allTab = screen.getByTestId("home-featured-tab-all");
    const glassesTab = screen.getByTestId("home-featured-tab-gong-kinh");
    expect(allTab).toHaveAttribute("aria-selected", "true");

    fireEvent.click(glassesTab);
    expect(glassesTab).toHaveAttribute("aria-selected", "true");
    const grid = screen.getByTestId("home-featured-grid");
    expect(within(grid).getByText("Gọng Beta-Titanium siêu nhẹ")).toBeInTheDocument();
    expect(within(grid).queryByText(/★/)).not.toBeInTheDocument();

    fireEvent.click(within(grid).getAllByRole("button", { name: "+ Thêm nhanh" })[0]!);
    fireEvent.click(within(grid).getByRole("button", { name: "50–20" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("builds 4 curated groups, navigates pager & keyboard arrows, blocks drag ghost & accidental click, and meets mobile CSS", () => {
    const groups = buildCuratedGroups(SAMPLE_PRODUCTS);
    expect(groups).toHaveLength(4);
    expect(groups.map((g) => g.key)).toEqual([
      "office-blue-light",
      "lightweight-frames",
      "outdoor-uv-photochromic",
      "everyday-face-shapes",
    ]);

    const fallbackGroups = buildCuratedGroups([]);
    expect(fallbackGroups).toHaveLength(4);

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: (
            <CartProvider isAuthenticated={false}>
              <HomeCuratedShowcase groups={SAMPLE_HOME_DATA.curatedGroups} />
            </CartProvider>
          ),
        },
        {
          path: "/products/:slug",
          element: <div>Product Page</div>,
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);

    const showcase = screen.getByTestId("home-curated-showcase");
    expect(showcase).toHaveAttribute("id", "curated-showcase");
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");
    expect(screen.getByTestId("curated-pills")).toBeInTheDocument();
    expect(screen.getByTestId("curated-progress")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("curated-next"));
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("2 / 4");
    fireEvent.click(screen.getByTestId("curated-prev"));
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");

    fireEvent.keyDown(showcase, { key: "ArrowRight" });
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("2 / 4");
    fireEvent.keyDown(showcase, { key: "ArrowLeft" });
    expect(screen.getByTestId("curated-pager")).toHaveTextContent("1 / 4");

    const carousel = screen.getByTestId("curated-carousel");
    Object.defineProperty(carousel, "scrollWidth", {
      value: 1200,
      configurable: true,
    });
    Object.defineProperty(carousel, "clientWidth", {
      value: 400,
      configurable: true,
    });
    Object.defineProperty(carousel, "scrollLeft", {
      value: 0,
      writable: true,
      configurable: true,
    });
    const firstLink = carousel.querySelector("a");
    expect(firstLink).not.toBeNull();
    const cardImages = carousel.querySelectorAll("img");
    for (const img of cardImages) {
      expect(img).toHaveAttribute("draggable", "false");
    }

    fireEvent.pointerDown(carousel, { clientX: 200, pointerId: 1, button: 0 });
    fireEvent.pointerMove(carousel, { clientX: 120, pointerId: 1 });
    fireEvent.pointerUp(carousel, { clientX: 120, pointerId: 1 });
    expect(carousel.scrollLeft).toBeGreaterThan(0);

    fireEvent.click(firstLink!);
    expect(router.state.location.pathname).toBe("/");

    const homeCssPath = resolve(FE_ROOT, "app/features/storefront-home/styles/storefront-home.css");
    expect(existsSync(homeCssPath)).toBe(true);
    const homeCss = readFileSync(homeCssPath, "utf8");
    expect(homeCss).toContain("760px");
    expect(homeCss).toContain("560px");
    expect(homeCss).toContain("34px");
    expect(homeCss).toContain("touch-action: pan-x pan-y");
    expect(homeCss).toContain("overscroll-behavior-x: contain");
    expect(homeCss).toContain("scroll-snap-type: x proximity");
    expect(homeCss).toContain("-webkit-user-drag: none");
  });
});

describe("SSR nav cache, landing loader/meta, smoke test & [RULE-RD-01]", () => {
  it("caches public nav data for 30s TTL and fails open within 2000ms without crashing SSR", async () => {
    expect(PUBLIC_NAV_CACHE_TTL_MS).toBe(30_000);

    const fetcher = vi.fn().mockResolvedValue(SAMPLE_NAV_DATA);
    const first = await getCachedPublicNavData(fetcher, 1_000);
    const second = await getCachedPublicNavData(fetcher, 20_000);
    expect(first).toEqual(SAMPLE_NAV_DATA);
    expect(second).toEqual(SAMPLE_NAV_DATA);
    expect(fetcher).toHaveBeenCalledTimes(1);

    const refreshed = await getCachedPublicNavData(fetcher, 32_000);
    expect(refreshed).toEqual(SAMPLE_NAV_DATA);
    expect(fetcher).toHaveBeenCalledTimes(2);

    clearPublicNavCache();
    vi.useFakeTimers();
    const neverResolving = vi.fn(
      () => new Promise<StorefrontNavData>(() => {}),
    );
    const pending = getCachedPublicNavData(neverResolving, 100);
    await vi.advanceTimersByTimeAsync(2_100);
    const timedOut = await pending;
    expect(timedOut.categories).toEqual([]);
    expect(timedOut.brands).toEqual([]);
  });

  it("loads landing route gracefully on backend failure and emits complete homepage SEO meta & SSR HTML", async () => {
    productApi.listProducts.mockRejectedValue(new Error("ECONNREFUSED"));
    categoryApi.getCategoryTree.mockRejectedValue(new Error("ECONNREFUSED"));

    const loaded = await landingLoader({
      request: new Request("https://projectsale.vn/"),
      params: {},
      context: {},
    } as never);

    expect(loaded.degraded).toBe(true);
    expect(loaded.curatedGroups).toHaveLength(4);

    const descriptors = landingMeta({
      loaderData: loaded,
      location: new URL("https://projectsale.vn/").href,
      params: {},
      matches: [],
    } as never);
    expect(descriptors).toContainEqual(
      expect.objectContaining({ tagName: "link", rel: "canonical" }),
    );
    expect(descriptors).toContainEqual(
      expect.objectContaining({ name: "description" }),
    );
    expect(descriptors).toContainEqual(
      expect.objectContaining({ property: "og:title" }),
    );

    const ssrHtml = renderToString(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <HomePage data={SAMPLE_HOME_DATA} />
        </CartProvider>
      </MemoryRouter>,
    );
    expect(ssrHtml).toContain("home-hero-section");
    expect(ssrHtml).toContain("curated-showcase");

    const LandingStub = createRoutesStub([
      {
        path: "/",
        loader: () => SAMPLE_HOME_DATA,
        HydrateFallback: () => null,
        Component: LandingRoute,
      },
    ]);
    render(
      <CartProvider isAuthenticated={false}>
        <LandingStub initialEntries={["/"]} />
      </CartProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId("home-hero-section")).toBeInTheDocument();
    });

    const smokePath = resolve(REPO_ROOT, "deploy/scripts/smoke-test.sh");
    expect(existsSync(smokePath)).toBe(true);
    const smokeScript = readFileSync(smokePath, "utf8");
    expect(smokeScript).toContain("/policies/tu-van-chon-kinh");
  });
});
