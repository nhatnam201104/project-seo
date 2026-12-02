import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type {
  ProductFacets,
  ProductListItem,
} from "~/features/admin-products/api/product.types";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { CartProvider } from "~/features/cart/context/CartProvider";

const SAMPLE_CATEGORIES: CategoryTreeNode[] = [
  {
    id: "cat-1",
    name: "Gọng kính",
    slug: "gong-kinh",
    parent_id: null,
    path: "/1/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 14,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [
      {
        id: "cat-1-1",
        name: "Gọng kính tròn",
        slug: "gong-kinh-tron",
        parent_id: "cat-1",
        path: "/1/2/",
        depth: 1,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 6,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        children: [],
      },
      {
        id: "cat-1-2",
        name: "Gọng kính vuông",
        slug: "gong-kinh-vuong",
        parent_id: "cat-1",
        path: "/1/3/",
        depth: 1,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 8,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        children: [],
      },
    ],
  },
  {
    id: "cat-2",
    name: "Tròng kính",
    slug: "trong-kinh",
    parent_id: null,
    path: "/4/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 6,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [
      {
        id: "cat-2-1",
        name: "Tròng chống ánh sáng xanh",
        slug: "trong-chong-anh-sang-xanh",
        parent_id: "cat-2",
        path: "/4/5/",
        depth: 1,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 4,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        children: [],
      },
    ],
  },
  {
    id: "cat-3",
    name: "Kính mát",
    slug: "kinh-mat",
    parent_id: null,
    path: "/6/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 5,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [
      {
        id: "cat-3-1",
        name: "Kính mát Polarized",
        slug: "kinh-mat-polarized",
        parent_id: "cat-3",
        path: "/6/7/",
        depth: 1,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 3,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        children: [],
      },
    ],
  },
  {
    id: "cat-4",
    name: "Phụ kiện",
    slug: "phu-kien-mat-kinh",
    parent_id: null,
    path: "/8/",
    depth: 0,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [],
  },
];

const SAMPLE_FACETS: ProductFacets = {
  categories: [
    { id: "cat-1", slug: "gong-kinh", name: "Gọng kính", path: "/1/", depth: 0, count: 14 },
    { id: "cat-1-1", slug: "gong-kinh-tron", name: "Gọng kính tròn", path: "/1/2/", depth: 1, count: 6 },
    { id: "cat-2", slug: "trong-kinh", name: "Tròng kính", path: "/4/", depth: 0, count: 6 },
    { id: "cat-3", slug: "kinh-mat", name: "Kính mát", path: "/6/", depth: 0, count: 5 },
    { id: "cat-4", slug: "phu-kien-mat-kinh", name: "Phụ kiện", path: "/8/", depth: 0, count: 4 },
  ],
  brands: [
    { id: "b-1", slug: "atelier-mira", name: "Atelier Mira", count: 8 },
    { id: "b-2", slug: "kuro-optics", name: "Kuro Optics", count: 6 },
  ],
  colors: [{ value: "Đen hổ phách", count: 9 }],
  materials: [
    { value: "Acetate", count: 10 },
    { value: "Titanium", count: 8 },
  ],
  face_tags: [
    { value: "Mặt tròn", count: 7 },
    { value: "Mặt vuông", count: 5 },
  ],
  genders: [{ value: "UNISEX", count: 18 }],
  lens_options: [
    { value: "Tròng lọc ánh sáng xanh", count: 9 },
    { value: "Đổi màu", count: 4 },
  ],
  price_range: { min: 490_000, max: 3_290_000 },
  stock: { in_stock_count: 25, out_of_stock_count: 1 },
};

const SAMPLE_PRODUCTS: ProductListItem[] = [
  {
    id: "p-1",
    slug: "gong-kinh-tron-acetate",
    name: "Gọng kính tròn Acetate",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [],
    quick_variants: [],
    min_price: 1_290_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.9,
    review_count: 10,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-1-1", name: "Gọng kính tròn", slug: "gong-kinh-tron" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "p-2",
    slug: "gong-kinh-vuong-titanium",
    name: "Gọng kính vuông Titanium",
    thumbnail_url: "/landing/panel-boot-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [],
    quick_variants: [],
    min_price: 1_590_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.7,
    review_count: 5,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: { id: "b-2", name: "Kuro Optics", slug: "kuro-optics" },
    category: { id: "cat-1-2", name: "Gọng kính vuông", slug: "gong-kinh-vuong" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "p-3",
    slug: "gong-kinh-oval-slim",
    name: "Gọng kính Oval Slim",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [],
    min_price: 1_450_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.6,
    review_count: 3,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-1", name: "Gọng kính", slug: "gong-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "p-4",
    slug: "gong-kinh-mat-meo-acetate",
    name: "Gọng kính Mắt mèo Acetate",
    thumbnail_url: "/landing/panel-boot-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [],
    min_price: 1_690_000,
    gender: "FEMALE",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 4,
    in_stock: true,
    variant_count: 1,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "cat-1", name: "Gọng kính", slug: "gong-kinh" },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

const SAMPLE_USER: AuthUser = {
  id: "u-1",
  email: "user@projectsale.vn",
  full_name: "Nguyễn Minh Anh",
  phone: "0901234567",
  role: "USER",
};

function renderHeader(props: Partial<React.ComponentProps<typeof StorefrontHeader>> = {}) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <CartProvider
            initialSummary={{
              cart_token: null,
              item_count: props.cartCount ?? 0,
              total_quantity: props.cartCount ?? 0,
              estimated_total: 0,
              has_issues: false,
              can_checkout: true,
            }}
          >
            <StorefrontHeader
              user={props.user ?? null}
              categories={props.categories ?? SAMPLE_CATEGORIES}
              facets={props.facets ?? SAMPLE_FACETS}
              featuredProducts={props.featuredProducts ?? SAMPLE_PRODUCTS}
              overlay={props.overlay}
              cartCount={props.cartCount}
            />
          </CartProvider>
        ),
      },
    ],
    { initialEntries: ["/"] },
  );
  return render(<RouterProvider router={router} />);
}

afterEach(cleanup);

describe("StorefrontHeader 5-branch navigation & Hover Mega Menu", () => {
  it("renders the 5 frozen top-level branches and right actions with contiguous SSR Giỏ hàng (N)", () => {
    renderHeader({ cartCount: 2 });

    const header = screen.getByTestId("sf-header");
    expect(header).toHaveAttribute("role", "banner");

    expect(screen.getByTestId("sf-nav-gong-kinh")).toHaveAttribute("href", "/categories/gong-kinh");
    expect(screen.getByTestId("sf-nav-gong-kinh")).toHaveTextContent(/^Gọng kính$/);
    expect(screen.getByTestId("sf-nav-trong-kinh")).toHaveAttribute("href", "/categories/trong-kinh");
    expect(screen.getByTestId("sf-nav-trong-kinh")).toHaveTextContent(/^Tròng kính$/);
    expect(screen.getByTestId("sf-nav-kinh-mat")).toHaveAttribute("href", "/categories/kinh-mat");
    expect(screen.getByTestId("sf-nav-kinh-mat")).toHaveTextContent(/^Kính mát$/);
    expect(screen.getByTestId("sf-nav-phu-kien")).toHaveAttribute("href", "/categories/phu-kien-mat-kinh");
    expect(screen.getByTestId("sf-nav-phu-kien")).toHaveTextContent(/^Phụ kiện$/);
    expect(screen.getByTestId("sf-nav-about")).toHaveAttribute("href", "/#curated-showcase");
    expect(screen.getByTestId("sf-nav-about")).toHaveTextContent(/^About$/);

    expect(screen.getByRole("button", { name: "Tìm kiếm" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute("href", "/login");
    const cartLink = screen.getByTestId("sf-cart-trigger");
    expect(cartLink).toHaveAttribute("aria-label", "Giỏ hàng, 2 sản phẩm");
    expect(cartLink).toHaveAttribute("href", "/cart");
    expect(cartLink).toHaveTextContent("Giỏ hàng (2)");
    expect(screen.getByRole("button", { name: "Mở điều hướng" })).toBeInTheDocument();

    const ssrRouter = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CartProvider>
              <StorefrontHeader user={null} categories={SAMPLE_CATEGORIES} />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    const html = renderToString(<RouterProvider router={ssrRouter} />);
    expect(html).toContain("Giỏ hàng (0)");
    expect(html).not.toContain("Giỏ hàng (<!-- -->");
  });

  it("opens Mega Menu with 4 DB-driven columns and up to 3 featured products without reviews or portrait hover", async () => {
    const user = userEvent.setup();
    renderHeader();

    const gongKinhTrigger = screen.getByTestId("sf-nav-gong-kinh");
    fireEvent.mouseEnter(gongKinhTrigger);

    const megaMenu = await screen.findByTestId("sf-mega-menu");
    expect(megaMenu).toHaveAttribute("id", "sf-mega-menu");

    expect(within(megaMenu).getByText("Kiểu dáng")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Chất liệu")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Thương hiệu")).toBeInTheDocument();
    expect(within(megaMenu).getByText("Tính năng")).toBeInTheDocument();

    expect(within(megaMenu).getByRole("link", { name: /^Gọng kính tròn/ })).toHaveAttribute(
      "href",
      "/categories/gong-kinh-tron",
    );
    expect(within(megaMenu).getByRole("link", { name: /^Acetate/ })).toHaveAttribute(
      "href",
      "/products?category=gong-kinh&material=Acetate",
    );
    expect(within(megaMenu).getByRole("link", { name: /^Atelier Mira/ })).toHaveAttribute(
      "href",
      "/products?category=gong-kinh&brand=atelier-mira",
    );
    expect(
      within(megaMenu).getByRole("link", { name: /^Tròng lọc ánh sáng xanh/ }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/(products\?category=gong-kinh&lensOption=|categories\/)/),
    );

    const featured = within(megaMenu).getByTestId("sf-mega-featured");
    const uniqueProductHrefs = new Set(
      within(featured)
        .getAllByRole("link")
        .map((el) => el.getAttribute("href"))
        .filter((href): href is string => Boolean(href && href.startsWith("/products/"))),
    );
    expect(uniqueProductHrefs.size).toBeGreaterThanOrEqual(1);
    expect(uniqueProductHrefs.size).toBeLessThanOrEqual(3);
    expect(featured.textContent).not.toContain("★");
    expect(featured.querySelector(".plp-card__rating")).toBeNull();
    expect(featured.querySelector(".plp-card__img--secondary")).toBeNull();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();
    });
    expect(gongKinhTrigger).toHaveFocus();

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-about"));
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();
  });

  it("renders Mega Menu fallback link when featuredProducts is empty", async () => {
    renderHeader({ featuredProducts: [] });

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));
    const megaMenu = await screen.findByTestId("sf-mega-menu");
    expect(within(megaMenu).getByRole("link", { name: /Xem tất cả/i })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/categories\/gong-kinh|\/products\?category=gong-kinh/),
    );
  });

  it("exposes authenticated account menu destinations and handles Escape focus return on account, search and mobile drawer", async () => {
    const user = userEvent.setup();
    renderHeader({ user: SAMPLE_USER });

    const accountBtn = screen.getByTestId("sf-account-trigger");
    expect(accountBtn).toHaveAttribute("aria-expanded", "false");
    expect(accountBtn).toHaveAttribute("aria-controls", "account-menu");

    await user.click(accountBtn);
    expect(accountBtn).toHaveAttribute("aria-expanded", "true");
    const menu = document.getElementById("account-menu");
    expect(menu).not.toBeNull();
    const hrefs = within(menu!).getAllByRole("link").map((el) => el.getAttribute("href"));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        "/account",
        "/account?tab=orders",
        "/account?tab=saved",
        "/account/addresses",
        "/account/profile",
      ]),
    );

    await user.keyboard("{Escape}");
    expect(accountBtn).toHaveAttribute("aria-expanded", "false");
    expect(accountBtn).toHaveFocus();

    const searchBtn = screen.getByRole("button", { name: "Tìm kiếm" });
    await user.click(searchBtn);
    expect(screen.getByRole("dialog", { name: "Tìm kiếm sản phẩm" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Tìm kiếm sản phẩm" })).not.toBeInTheDocument();
    });
    expect(searchBtn).toHaveFocus();

    const mobileToggle = screen.getByRole("button", { name: "Mở điều hướng" });
    await user.click(mobileToggle);
    expect(screen.getByRole("button", { name: "Đóng điều hướng" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Mở điều hướng" })).toBeInTheDocument();
    });
  });

  it("enforces 1760px container, Warm Minimalist Optical tokens, 4 responsive breakpoints and accessible focus rings in CSS", () => {
    const headerCss = readFileSync(
      resolve(__dirname, "../../../app/components/storefront/storefront.css"),
      "utf8",
    );
    const footerCss = readFileSync(
      resolve(__dirname, "../../../app/components/storefront/storefront-footer.css"),
      "utf8",
    );

    expect(headerCss).toContain("min(1760px, 100%)");
    expect(headerCss).toContain("clamp(16px, 2.4vw, 44px)");
    expect(footerCss).toContain("min(1760px, 100%)");
    expect(footerCss).toContain("clamp(16px, 2.4vw, 44px)");

    expect(headerCss).toContain("#f8f6f2");
    expect(headerCss).toContain("#1f2224");
    expect(headerCss).toContain("#46604d");
    expect(headerCss).toContain("Be Vietnam Pro");
    expect(headerCss).not.toContain("IBM Plex Mono");
    expect(footerCss).not.toContain("IBM Plex Mono");

    expect(headerCss).toContain("1280px");
    expect(headerCss).toContain("1080px");
    expect(headerCss).toContain("920px");
    expect(headerCss).toContain(":focus-visible");
  });
});
