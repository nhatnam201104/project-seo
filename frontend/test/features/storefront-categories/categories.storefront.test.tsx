import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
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

const createPublicServerApiMock = vi.hoisted(() => vi.fn(() => ({})));
const getAuthMock = vi.hoisted(() => vi.fn(async () => ({ user: null })));

vi.mock("~/features/admin-categories/api/category.api", () => categoryApi);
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
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import { StorefrontCategoryDirectory } from "~/features/storefront-categories/components/StorefrontCategoryDirectory";
import {
  buildCategoryDetailMeta,
  buildCategoryListMeta,
  parseStorefrontCategoryQuery,
} from "~/features/storefront-categories/lib/storefront-category-query";
import { loader as rootLoader } from "~/root";
import {
  loader as categoriesLoader,
  meta as categoriesMeta,
} from "~/routes/categories";
import {
  ErrorBoundary as CategoryDetailErrorBoundary,
  loader as categoryDetailLoader,
  meta as categoryDetailMeta,
} from "~/routes/categories.$slug";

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

beforeEach(() => {
  vi.clearAllMocks();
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

  it("xuất đúng SEO metadata cho trang chi tiết kèm fallback khi meta_title/meta_description rỗng", () => {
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
      unsafeImageSeo.some((item) => "property" in item && item.property === "og:image"),
    ).toBe(false);
  });
});

describe("routes/categories, routes/categories.$slug & root.tsx SSR loaders", () => {
  it("loader /categories gọi cả listCategories và getCategoryTree khi không lọc, chỉ gọi list khi tìm kiếm q", async () => {
    const pageData = {
      content: [sampleCategoryItem],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
    };
    categoryApi.listCategories.mockResolvedValue(pageData);
    categoryApi.getCategoryTree.mockResolvedValue(sampleTree);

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
    expect(unfiltered.tree).toEqual(sampleTree);
    expect(unfiltered.loadError).toBeNull();

    vi.clearAllMocks();
    categoryApi.listCategories.mockResolvedValue(pageData);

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
    const routeMeta = categoriesMeta({ loaderData: filtered } as never);
    expect(routeMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("loader /categories xử lý lỗi backend êm ái thay vì crash 500", async () => {
    categoryApi.listCategories.mockRejectedValue(new Error("ECONNREFUSED"));
    categoryApi.getCategoryTree.mockRejectedValue(new Error("ECONNREFUSED"));

    const res = await categoriesLoader({
      request: new Request("https://projectsale.vn/categories"),
      params: {},
      context: {} as never,
      url: new URL("https://projectsale.vn/categories"),
      pattern: "/categories",
    });

    expect(res.pageData.content).toEqual([]);
    expect(res.tree).toEqual([]);
    expect(res.loadError).toBeTruthy();
  });

  it("loader /categories/:slug trả chi tiết hợp lệ và ném 404 kèm meta noindex, follow khi ẩn/không tồn tại", async () => {
    categoryApi.getCategoryBySlug.mockResolvedValueOnce(sampleDetail);

    const ok = await categoryDetailLoader({
      request: new Request("https://projectsale.vn/categories/mat-kinh"),
      params: { slug: "mat-kinh" },
      context: {} as never,
      url: new URL("https://projectsale.vn/categories/mat-kinh"),
      pattern: "/categories/:slug",
    });

    expect(ok.category.slug).toBe("mat-kinh");
    const detailMeta = categoryDetailMeta({ loaderData: ok } as never);
    expect(detailMeta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://projectsale.vn/categories/mat-kinh",
    });

    categoryApi.getCategoryBySlug.mockRejectedValueOnce({
      status: 404,
      message: "Không tìm thấy danh mục",
    });

    let thrown: unknown;
    try {
      await categoryDetailLoader({
        request: new Request("https://projectsale.vn/categories/hidden-child"),
        params: { slug: "hidden-child" },
        context: {} as never,
        url: new URL("https://projectsale.vn/categories/hidden-child"),
        pattern: "/categories/:slug",
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({ init: { status: 404 } });
    expect(categoryDetailMeta({ loaderData: undefined } as never)).toEqual([
      { title: "Không tìm thấy danh mục — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ]);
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
  it("render StorefrontCategoryDirectory với đúng 1 h1, khối cây khi không lọc, ẩn khối cây khi tìm kiếm và fallback ảnh lỗi", () => {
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
      screen.getByRole("heading", { name: "Khám phá theo nhóm danh mục" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kính râm" })).toHaveAttribute(
      "href",
      "/categories/kinh-ram",
    );
    expect(
      screen.getByRole("link", { name: "Kính râm phân cực" }),
    ).toHaveAttribute("href", "/categories/kinh-ram-phan-cuc");
    expect(screen.getByRole("link", { name: /Trang sau/ })).toHaveAttribute(
      "href",
      "/categories?page=2",
    );

    const thumbImg = screen.getByRole("img", { name: "Mắt kính" });
    fireEvent.error(thumbImg);
    expect(screen.queryByRole("img", { name: "Mắt kính" })).toBeNull();
    expect(screen.getByText("MK")).toBeInTheDocument();

    cleanup();
    const filteredRouter = createMemoryRouter(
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
    render(<RouterProvider router={filteredRouter} />);
    expect(
      screen.queryByRole("heading", { name: "Khám phá theo nhóm danh mục" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Không tìm thấy danh mục phù hợp"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Đặt lại bộ lọc" }),
    ).toHaveAttribute("href", "/categories");
  });

  it("render StorefrontCategoryDetail với breadcrumb, 1 thẻ h1, danh mục con ACTIVE và ErrorBoundary 404", () => {
    const detailRouter = createMemoryRouter(
      [
        {
          path: "/categories/:slug",
          element: <StorefrontCategoryDetail category={sampleDetail} />,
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
    expect(screen.getByRole("link", { name: "Kính râm" })).toHaveAttribute(
      "href",
      "/categories/kinh-ram",
    );

    cleanup();
    const errorRouter = createMemoryRouter(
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
    render(<RouterProvider router={errorRouter} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Không tìm thấy danh mục" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách danh mục" }),
    ).toHaveAttribute("href", "/categories");
  });

  it("StorefrontHeader & StorefrontFooter render tree động trỏ /categories/:slug và fallback /categories khi rỗng", async () => {
    const user = userEvent.setup();
    const populatedRouter = createMemoryRouter(
      [
        {
          path: "*",
          element: (
            <>
              <StorefrontHeader user={null} categories={sampleTree} />
              <StorefrontFooter categories={sampleTree} />
            </>
          ),
        },
      ],
      { initialEntries: ["/"] },
    );
    render(<RouterProvider router={populatedRouter} />);

    await user.click(screen.getByRole("button", { name: "CATEGORY" }));
    const megaMenu = document.getElementById("category-menu");
    expect(megaMenu).not.toBeNull();
    expect(
      within(megaMenu!).getByRole("link", { name: "Mắt kính" }),
    ).toHaveAttribute("href", "/categories/mat-kinh");
    expect(
      within(megaMenu!).getByRole("link", { name: "Kính râm" }),
    ).toHaveAttribute("href", "/categories/kinh-ram");
    expect(
      within(megaMenu!).getByRole("link", { name: /Khám phá tất cả danh mục/ }),
    ).toHaveAttribute("href", "/categories");
    expect(
      within(megaMenu!)
        .getAllByRole("link")
        .some((link) => (link.getAttribute("href") ?? "").includes("/products?")),
    ).toBe(false);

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

    await user.click(screen.getByRole("button", { name: "CATEGORY" }));
    const fallbackMenu = document.getElementById("category-menu");
    expect(fallbackMenu).not.toBeNull();
    expect(
      within(fallbackMenu!).getByRole("link", {
        name: "Khám phá tất cả danh mục →",
      }),
    ).toHaveAttribute("href", "/categories");
    expect(
      within(fallbackMenu!)
        .getAllByRole("link")
        .some((link) => (link.getAttribute("href") ?? "").includes("/products?")),
    ).toBe(false);

    const footerCategories = within(screen.getByRole("contentinfo")).getByRole(
      "region",
      { name: /^Danh mục$/ },
    );
    expect(
      within(footerCategories).getByRole("link", { name: "Tất cả danh mục" }),
    ).toHaveAttribute("href", "/categories");
  });
});
