import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildMegaMenuData,
  STOREFRONT_NAV_BRANCHES,
} from "~/components/storefront/mega-menu";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import { ROLE } from "~/core/domain/enums";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { CartProvider } from "~/features/cart/context/CartProvider";

const SAMPLE_CATEGORIES: CategoryTreeNode[] = [
  {
    id: "cat-root-1",
    name: "Gọng kính",
    slug: "gong-kinh",
    parent_id: null,
    path: "/1/",
    depth: 1,
    image_url: "/landing/panel-shell-800.webp",
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 10,
    created_at: null,
    updated_at: null,
    children: [
      {
        id: "cat-child-11",
        name: "Gọng kính tròn",
        slug: "gong-kinh-tron",
        parent_id: "cat-root-1",
        path: "/1/11/",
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
      {
        id: "cat-child-12",
        name: "Gọng kính vuông",
        slug: "gong-kinh-vuong",
        parent_id: "cat-root-1",
        path: "/1/12/",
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
    id: "cat-root-2",
    name: "Tròng kính",
    slug: "trong-kinh",
    parent_id: null,
    path: "/2/",
    depth: 1,
    image_url: "/landing/window-forest-800.webp",
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 4,
    created_at: null,
    updated_at: null,
    children: [
      {
        id: "cat-child-21",
        name: "Tròng chống ánh sáng xanh",
        slug: "trong-chong-anh-sang-xanh",
        parent_id: "cat-root-2",
        path: "/2/21/",
        depth: 2,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 2,
        created_at: null,
        updated_at: null,
        children: [],
      },
      {
        id: "cat-child-22",
        name: "Tròng đổi màu",
        slug: "trong-doi-mau",
        parent_id: "cat-root-2",
        path: "/2/22/",
        depth: 2,
        image_url: null,
        meta_title: null,
        meta_description: null,
        status: "ACTIVE",
        product_count: 2,
        created_at: null,
        updated_at: null,
        children: [],
      },
    ],
  },
  {
    id: "cat-root-3",
    name: "Kính mát",
    slug: "kinh-mat",
    parent_id: null,
    path: "/3/",
    depth: 1,
    image_url: "/landing/panel-lake-800.webp",
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 5,
    created_at: null,
    updated_at: null,
    children: [
      {
        id: "cat-child-31",
        name: "Kính mát Polarized",
        slug: "kinh-mat-polarized",
        parent_id: "cat-root-3",
        path: "/3/31/",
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
    id: "cat-root-4",
    name: "Phụ kiện",
    slug: "phu-kien-mat-kinh",
    parent_id: null,
    path: "/4/",
    depth: 1,
    image_url: "/landing/panel-ridge-800.webp",
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 2,
    created_at: null,
    updated_at: null,
    children: [],
  },
];

const SAMPLE_FACETS: ProductFacets = {
  ...EMPTY_PRODUCT_FACETS,
  brands: [
    { id: "b-1", slug: "atelier-mira", name: "Atelier Mira", count: 5 },
    { id: "b-2", slug: "kuro-optics", name: "Kuro Optics", count: 4 },
  ],
  materials: [
    { value: "Acetate", count: 7 },
    { value: "Titanium", count: 6 },
    { value: "Beta-Titanium", count: 3 },
  ],
  face_tags: [
    { value: "Mặt tròn", count: 6 },
    { value: "Mặt vuông", count: 5 },
  ],
  lens_options: [
    { value: "Lọc ánh sáng xanh", count: 4 },
    { value: "Đổi màu xám khói", count: 2 },
  ],
};

function makeProduct(
  index: number,
  categorySlug: string,
  status: "ACTIVE" | "INACTIVE" = "ACTIVE",
): ProductListItem {
  return {
    id: `prod-${index}`,
    slug: `san-pham-${index}`,
    name: `Kính mẫu số ${index}`,
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: "/landing/hero-800.webp",
    color_swatches: [],
    quick_variants: [],
    min_price: 1_290_000,
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.8,
    review_count: 25,
    in_stock: true,
    variant_count: 2,
    status,
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: `c-${categorySlug}`, name: categorySlug, slug: categorySlug },
    created_at: null,
    updated_at: null,
  };
}

const SAMPLE_PRODUCTS: ProductListItem[] = [
  makeProduct(1, "gong-kinh-tron", "ACTIVE"),
  makeProduct(2, "gong-kinh-vuong", "ACTIVE"),
  makeProduct(3, "gong-kinh", "ACTIVE"),
  makeProduct(4, "gong-kinh-tron", "ACTIVE"),
  makeProduct(5, "gong-kinh-tron", "INACTIVE"),
];

const ADMIN_USER: AuthUser = {
  id: "u-admin",
  email: "admin@projectsale.vn",
  full_name: "Nguyễn Minh Anh",
  phone: null,
  role: ROLE.ADMIN,
};

afterEach(cleanup);

function renderHeader(props?: { user?: AuthUser | null; products?: ProductListItem[] }) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <CartProvider>
            <StorefrontHeader
              user={props?.user ?? null}
              categories={SAMPLE_CATEGORIES}
              facets={SAMPLE_FACETS}
              featuredProducts={props?.products ?? SAMPLE_PRODUCTS}
            />
          </CartProvider>
        ),
      },
    ],
    { initialEntries: ["/"] },
  );
  return render(<RouterProvider router={router} />);
}

describe("mega-menu helper contract", () => {
  it("freezes STOREFRONT_NAV_BRANCHES with 5 branches in exact order", () => {
    expect(STOREFRONT_NAV_BRANCHES).toEqual([
      {
        slug: "gong-kinh",
        label: "Gọng kính",
        href: "/categories/gong-kinh",
        testId: "sf-nav-gong-kinh",
        hasMegaMenu: true,
      },
      {
        slug: "trong-kinh",
        label: "Tròng kính",
        href: "/categories/trong-kinh",
        testId: "sf-nav-trong-kinh",
        hasMegaMenu: true,
      },
      {
        slug: "kinh-mat",
        label: "Kính mát",
        href: "/categories/kinh-mat",
        testId: "sf-nav-kinh-mat",
        hasMegaMenu: true,
      },
      {
        slug: "phu-kien-mat-kinh",
        label: "Phụ kiện",
        href: "/categories/phu-kien-mat-kinh",
        testId: "sf-nav-phu-kien-mat-kinh",
        hasMegaMenu: true,
      },
      {
        slug: "about",
        label: "About",
        href: "/#curated-showcase",
        testId: "sf-nav-about",
        hasMegaMenu: false,
      },
    ]);
  });

  it("builds 4 columns and at most 3 active featured products without exposing inactive brands or products", () => {
    const data = buildMegaMenuData(
      "gong-kinh",
      SAMPLE_CATEGORIES,
      SAMPLE_FACETS,
      SAMPLE_PRODUCTS,
    );

    expect(data.branch.slug).toBe("gong-kinh");
    expect(data.styleLinks.some((l) => l.href === "/categories/gong-kinh-tron")).toBe(true);
    expect(data.styleLinks.some((l) => l.href.includes("/products?category=gong-kinh&faceTag="))).toBe(true);
    expect(data.materialLinks.some((l) => l.href === "/products?category=gong-kinh&material=Acetate")).toBe(true);
    expect(data.brandLinks.some((l) => l.href === "/products?category=gong-kinh&brand=atelier-mira")).toBe(true);
    expect(data.brandLinks.some((l) => l.href.includes("archive-lab-hidden"))).toBe(false);
    expect(
      data.featureLinks.some(
        (l) =>
          l.href.includes("category=gong-kinh") &&
          decodeURIComponent(l.href.replace(/\+/g, " ")).includes("lensOption=Lọc ánh sáng xanh"),
      ),
    ).toBe(true);
    expect(data.featuredProducts).toHaveLength(3);
    expect(data.featuredProducts.every((item) => item.status === "ACTIVE")).toBe(true);
  });
});

describe("StorefrontHeader 5-branch navigation, Mega Menu, accessibility and CSS invariants", () => {
  it("renders banner with 5 top branches, keeps About without Mega Menu, and manages hover/keyboard/Escape focus", async () => {
    const user = userEvent.setup();
    renderHeader();

    expect(screen.getByRole("banner")).toHaveAttribute("data-testid", "sf-header");
    expect(screen.getByRole("navigation", { name: "Điều hướng chính" })).toBeInTheDocument();

    const gongKinh = screen.getByTestId("sf-nav-gong-kinh");
    expect(gongKinh).toHaveAttribute("href", "/categories/gong-kinh");
    expect(gongKinh).toHaveAttribute("aria-controls", "sf-mega-menu");
    expect(gongKinh).toHaveAttribute("aria-expanded", "false");

    const aboutLink = screen.getByTestId("sf-nav-about");
    expect(aboutLink).toHaveAttribute("href", "/#curated-showcase");
    fireEvent.mouseEnter(aboutLink);
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    fireEvent.mouseEnter(gongKinh);
    expect(gongKinh).toHaveAttribute("aria-expanded", "true");
    const megaMenu = screen.getByTestId("sf-mega-menu");
    expect(megaMenu).toHaveAttribute("role", "region");
    expect(megaMenu).toHaveAttribute("aria-label", "Danh mục Gọng kính");

    expect(within(megaMenu).getByTestId("sf-mega-col-style")).toBeInTheDocument();
    expect(within(megaMenu).getByTestId("sf-mega-col-material")).toBeInTheDocument();
    expect(within(megaMenu).getByTestId("sf-mega-col-brand")).toBeInTheDocument();
    expect(within(megaMenu).getByTestId("sf-mega-col-feature")).toBeInTheDocument();
    const featured = within(megaMenu).getByTestId("sf-mega-featured");
    expect(featured.textContent).not.toContain("★");
    expect(featured.textContent).not.toContain("Chưa có đánh giá");

    gongKinh.focus();
    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();
    expect(gongKinh).toHaveAttribute("aria-expanded", "false");
    expect(gongKinh).toHaveFocus();

    fireEvent.keyDown(gongKinh, { key: "ArrowDown" });
    expect(screen.getByTestId("sf-mega-menu")).toBeInTheDocument();

    await user.click(gongKinh);
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    const trongKinhLink = screen.getByTestId("sf-nav-trong-kinh");
    fireEvent.focus(trongKinhLink);
    expect(screen.getByTestId("sf-mega-menu")).toHaveAttribute(
      "aria-label",
      "Danh mục Tròng kính",
    );
  });

  it("renders fallback CTA inside sf-mega-featured when branch has 0 products and contains no clickable div elements", () => {
    renderHeader({ products: [] });
    fireEvent.mouseEnter(screen.getByTestId("sf-nav-phu-kien-mat-kinh"));
    const featured = screen.getByTestId("sf-mega-featured");
    expect(
      within(featured).getByRole("link", { name: "Xem tất cả Phụ kiện →" }),
    ).toHaveAttribute("href", "/categories/phu-kien-mat-kinh");

    const clickableDivs = document.querySelectorAll('div[role="button"]');
    expect(clickableDivs).toHaveLength(0);
  });

  it("restores focus on Escape for Search Dialog, Account Menu and Mobile Drawer and outputs contiguous SSR cart text", async () => {
    const user = userEvent.setup();
    renderHeader({ user: ADMIN_USER });

    const searchBtn = screen.getByTestId("sf-search-trigger");
    await user.click(searchBtn);
    expect(screen.getByRole("dialog", { name: "Tìm kiếm sản phẩm" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Tìm kiếm sản phẩm" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Tìm kiếm sản phẩm" })).not.toBeInTheDocument();
    expect(searchBtn).toHaveFocus();

    const accountBtn = screen.getByTestId("sf-account-trigger");
    expect(accountBtn.getAttribute("aria-label")).toMatch(/^Tài khoản .+/);
    await user.click(accountBtn);
    expect(screen.getByRole("link", { name: "Tổng quan tài khoản" })).toHaveAttribute(
      "href",
      "/account",
    );
    expect(screen.getByRole("link", { name: "Đơn hàng của tôi" })).toHaveAttribute(
      "href",
      "/account?tab=orders",
    );
    expect(screen.getByRole("link", { name: "Sản phẩm đã lưu" })).toHaveAttribute(
      "href",
      "/account?tab=saved",
    );
    expect(screen.getByRole("link", { name: "Quản trị hệ thống" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: "Sổ địa chỉ" })).toHaveAttribute(
      "href",
      "/account/addresses",
    );
    expect(screen.getByRole("link", { name: "Chỉnh sửa hồ sơ" })).toHaveAttribute(
      "href",
      "/account/profile",
    );
    expect(screen.getByRole("button", { name: "Đăng xuất" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(accountBtn).toHaveFocus();

    const mobileTrigger = screen.getByTestId("sf-mobile-menu-trigger");
    await user.click(mobileTrigger);
    expect(mobileTrigger).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(mobileTrigger).toHaveAttribute("aria-expanded", "false");
    expect(mobileTrigger).toHaveFocus();

    const html = renderToString(
      <MemoryRouter initialEntries={["/"]}>
        <CartProvider>
          <StorefrontHeader user={null} />
        </CartProvider>
      </MemoryRouter>,
    );
    expect(html).toContain(">Giỏ hàng (0)<");
    expect(html).toContain(">(0)<");
    expect(html).not.toContain("Giỏ hàng (<!-- -->");
  });

  it("enforces 1760px container, 4 header responsive breakpoints, focus-visible ring, and zero IBM Plex Mono in storefront CSS", () => {
    const storefrontCss = readFileSync(
      resolve(process.cwd(), "app/components/storefront/storefront.css"),
      "utf8",
    );
    const footerCss = readFileSync(
      resolve(process.cwd(), "app/components/storefront/storefront-footer.css"),
      "utf8",
    );

    expect(storefrontCss).toContain("1760px");
    expect(footerCss).toContain("1760px");
    expect(storefrontCss).not.toContain("IBM Plex Mono");
    expect(footerCss).not.toContain("IBM Plex Mono");
    expect(storefrontCss).toContain("Be Vietnam Pro");
    expect(storefrontCss).toContain("Cormorant Garamond");
    expect(storefrontCss).toContain("@media (max-width: 1280px)");
    expect(storefrontCss).toContain("@media (max-width: 1080px)");
    expect(storefrontCss).toContain("@media (max-width: 920px)");
    expect(storefrontCss).toContain(".sf-header__action-label");
    expect(storefrontCss).toContain(":focus-visible");
    expect(storefrontCss).toContain("#46604d");
    expect(storefrontCss).not.toMatch(/outline:\s*none/i);
  });
});

describe("StorefrontHeader & mega-menu edge cases", () => {
  it("excludes inactive subtrees from mega-menu columns and products and shows all column fallbacks when facets are empty", () => {
    const categoriesWithHiddenBranch: CategoryTreeNode[] = [
      {
        ...SAMPLE_CATEGORIES[0]!,
        children: [
          ...SAMPLE_CATEGORIES[0]!.children,
          {
            id: "cat-hidden-sub",
            name: "Nhánh con ẩn",
            slug: "hidden-sub-cat",
            parent_id: "cat-root-1",
            path: "/1/99/",
            depth: 2,
            image_url: null,
            meta_title: null,
            meta_description: null,
            status: "INACTIVE",
            product_count: 3,
            created_at: null,
            updated_at: null,
            children: [
              {
                id: "cat-hidden-grandchild",
                name: "Nhánh cháu lộ lỗi nếu không chặn",
                slug: "hidden-grandchild-cat",
                parent_id: "cat-hidden-sub",
                path: "/1/99/100/",
                depth: 3,
                image_url: null,
                meta_title: null,
                meta_description: null,
                status: "ACTIVE",
                product_count: 1,
                created_at: null,
                updated_at: null,
                children: [],
              },
            ],
          },
        ],
      },
    ];

    const products = [
      makeProduct(10, "hidden-grandchild-cat", "ACTIVE"),
      makeProduct(11, "hidden-sub-cat", "ACTIVE"),
      makeProduct(12, "gong-kinh-tron", "INACTIVE"),
    ];
    const data = buildMegaMenuData(
      "gong-kinh",
      categoriesWithHiddenBranch,
      EMPTY_PRODUCT_FACETS,
      products,
    );

    expect(data.styleLinks.some((l) => l.href.includes("hidden-sub-cat"))).toBe(false);
    expect(data.styleLinks.some((l) => l.href.includes("hidden-grandchild-cat"))).toBe(false);
    expect(data.featuredProducts).toHaveLength(0);

    const failOpenData = buildMegaMenuData(
      "gong-kinh",
      [],
      EMPTY_PRODUCT_FACETS,
      [makeProduct(13, "gong-kinh-tron", "ACTIVE"), makeProduct(14, "gong-kinh-tron", "INACTIVE")],
    );
    expect(failOpenData.featuredProducts.map((p) => p.slug)).toEqual(["san-pham-13"]);

    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CartProvider>
              <StorefrontHeader
                user={null}
                categories={[]}
                facets={EMPTY_PRODUCT_FACETS}
                featuredProducts={[]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={router} />);

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));
    const menu = screen.getByTestId("sf-mega-menu");
    expect(within(menu).getByRole("link", { name: "Khám phá Gọng kính" })).toHaveAttribute(
      "href",
      "/categories/gong-kinh",
    );
    expect(within(menu).getByRole("link", { name: "Lọc theo chất liệu" })).toHaveAttribute(
      "href",
      "/products?category=gong-kinh",
    );
    expect(within(menu).getByRole("link", { name: "Tất cả thương hiệu" })).toHaveAttribute(
      "href",
      "/brands",
    );
    expect(within(menu).getByRole("link", { name: "Tất cả tùy chọn" })).toHaveAttribute(
      "href",
      "/products?category=gong-kinh",
    );
  });

  it("caps column links and featured cards, encodes special chars safely, and handles null thumbnail_url", () => {
    const overloadedFacets: ProductFacets = {
      ...EMPTY_PRODUCT_FACETS,
      materials: Array.from({ length: 10 }, (_, idx) => ({
        value: `Chất liệu ${idx}`,
        count: 10 - idx,
      })),
      brands: Array.from({ length: 10 }, (_, idx) => ({
        id: `brand-${idx}`,
        slug: idx === 0 ? "archive-lab-hidden" : `thuong-hieu-${idx}`,
        name: idx === 0 ? "Ẩn" : `Thương hiệu ${idx}`,
        count: 5,
      })),
      lens_options: [
        { value: "UV420 + Blue-Cut / Chống chói", count: 8 },
        { value: "<script>alert(1)</script>", count: 2 },
      ],
    };
    const nullThumbProduct: ProductListItem = {
      ...makeProduct(77, "gong-kinh", "ACTIVE"),
      thumbnail_url: null,
    };

    const data = buildMegaMenuData(
      "gong-kinh",
      SAMPLE_CATEGORIES,
      overloadedFacets,
      [nullThumbProduct, ...SAMPLE_PRODUCTS],
    );
    expect(data.materialLinks).toHaveLength(6);
    expect(data.brandLinks).toHaveLength(6);
    expect(data.brandLinks.some((b) => b.href.includes("archive-lab-hidden"))).toBe(false);
    expect(data.featuredProducts).toHaveLength(3);
    expect(data.featureLinks[0]!.href).toContain(
      `lensOption=${encodeURIComponent("UV420 + Blue-Cut / Chống chói")}`,
    );

    const router = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <CartProvider>
              <StorefrontHeader
                user={null}
                categories={SAMPLE_CATEGORIES}
                facets={overloadedFacets}
                featuredProducts={[nullThumbProduct]}
              />
            </CartProvider>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    const { container } = render(<RouterProvider router={router} />);
    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));

    expect(container.querySelector("script")).toBeNull();
    const featureCol = screen.getByTestId("sf-mega-col-feature");
    expect(within(featureCol).getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(within(screen.getByTestId("sf-mega-featured")).getByText("Kính mẫu số 77")).toBeInTheDocument();
  });

  it("prioritizes Escape for active search dialog, closes overlays on outside mousedown, and closes mega menu on About hover", async () => {
    const user = userEvent.setup();
    renderHeader({ user: ADMIN_USER });

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));
    expect(screen.getByTestId("sf-mega-menu")).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByTestId("sf-nav-about"));
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-trong-kinh"));
    expect(screen.getByTestId("sf-mega-menu")).toBeInTheDocument();

    const searchBtn = screen.getByTestId("sf-search-trigger");
    await user.click(searchBtn);
    expect(screen.queryByTestId("sf-mega-menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Tìm kiếm sản phẩm" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Tìm kiếm sản phẩm" })).not.toBeInTheDocument();
    expect(searchBtn).toHaveFocus();

    await user.click(screen.getByTestId("sf-account-trigger"));
    expect(screen.getByRole("link", { name: "Tổng quan tài khoản" })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("link", { name: "Tổng quan tài khoản" })).not.toBeInTheDocument();
  });
});
