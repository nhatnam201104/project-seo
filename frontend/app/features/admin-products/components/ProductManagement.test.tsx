import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { FlatCategoryRow } from "~/features/admin-categories/lib/flatten-tree";
import type { AdminProductDetail, ProductListItem } from "../api/product.types";
import { parseAdminProductQuery } from "../lib/product-meta";
import type { ProductActionData } from "../services/product-action.server";
import { ProductManagement } from "./ProductManagement";

const SAMPLE_BRAND: BrandItem = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  name: "Atelier Mira",
  slug: "atelier-mira",
  logo_url: null,
  info: null,
  meta_title: null,
  meta_description: null,
  status: "ACTIVE",
  product_count: 5,
  created_at: null,
  updated_at: null,
};

const SAMPLE_CATEGORIES: FlatCategoryRow[] = [
  {
    node: {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-000000000011",
      name: "Gọng kính tròn",
      slug: "gong-kinh-tron",
      parent_id: null,
      path: "/1/2/",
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
    depth: 2,
    hasChildren: false,
    parentName: "Gọng kính",
  },
];

const SAMPLE_ITEM: ProductListItem = {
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
  total_stock: 42,
  status: "ACTIVE",
  brand: {
    id: SAMPLE_BRAND.id,
    name: SAMPLE_BRAND.name,
    slug: SAMPLE_BRAND.slug,
  },
  category: {
    id: SAMPLE_CATEGORIES[0]!.node.id,
    name: SAMPLE_CATEGORIES[0]!.node.name,
    slug: SAMPLE_CATEGORIES[0]!.node.slug,
  },
  created_at: "2026-11-20T12:00:00Z",
  updated_at: "2026-11-20T12:00:00Z",
};

const SAMPLE_DETAIL: AdminProductDetail = {
  ...SAMPLE_ITEM,
  description: "Mô tả sản phẩm thử nghiệm",
  face_tags: ["Mặt tròn"],
  meta_title: "SEO Title",
  meta_description: "SEO Desc",
  og_image: "/landing/panel-shell-800.webp",
  category: {
    ...SAMPLE_ITEM.category,
    breadcrumb: [SAMPLE_ITEM.category],
  },
  options: {
    color: ["Đen"],
    size: ["48□20"],
    material: ["Acetate"],
    lens_option: ["Chỉ gọng"],
  },
  images: [
    {
      id: "22222222-2222-4222-8222-000000000001",
      url: "/landing/panel-shell-800.webp",
      alt: "Ảnh 1",
      sort_order: 0,
    },
  ],
  variants: [
    {
      id: "33333333-3333-4333-8333-000000000001",
      sku: "PS-SEED-001",
      color: "Đen",
      size: "48□20",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      price: 1_290_000,
      in_stock: true,
      stock_qty: 12,
    },
  ],
};

function renderAdminProducts(props?: {
  items?: ProductListItem[];
  editingProduct?: AdminProductDetail | null;
  loadError?: string | null;
  actionData?: ProductActionData;
  initialEntry?: string;
}) {
  const url = props?.initialEntry ?? "/admin/products";
  const query = parseAdminProductQuery(new URL(`http://localhost${url}`));
  const items = props?.items ?? [SAMPLE_ITEM];

  const Stub = createRoutesStub([
    {
      path: "/admin/products",
      Component: () => (
        <ProductManagement
          pageData={{
            content: items,
            number: 0,
            size: 20,
            totalElements: items.length,
            totalPages: items.length > 0 ? 1 : 0,
          }}
          query={query}
          categories={SAMPLE_CATEGORIES}
          brands={[SAMPLE_BRAND]}
          editingProduct={props?.editingProduct ?? null}
          loadError={props?.loadError ?? null}
          actionData={props?.actionData}
        />
      ),
    },
  ]);

  return render(<Stub initialEntries={[url]} />);
}

afterEach(() => {
  cleanup();
});

describe("ProductManagement", () => {
  it("renders product table with stock, variants, price and edit/delete actions", () => {
    renderAdminProducts();

    expect(
      screen.getByRole("heading", { level: 1, name: "Quản lý sản phẩm" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Gọng kính tròn Acetate – Titanium"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("gong-kinh-tron-acetate-titanium"),
    ).toBeInTheDocument();
    expect(screen.getByText("42 sp")).toBeInTheDocument();
    expect(screen.getByText("6 biến thể")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sửa" })).toHaveAttribute(
      "href",
      `/admin/products?edit=${SAMPLE_ITEM.id}`,
    );
  });

  it("opens edit drawer with read-only slug and shows 409 SKU error from actionData", () => {
    renderAdminProducts({
      editingProduct: SAMPLE_DETAIL,
      actionData: {
        intent: "update",
        targetId: SAMPLE_DETAIL.id,
        error: "Mã SKU đã tồn tại trong hệ thống: PS-SEED-001",
        fieldErrors: {},
      },
    });

    const slugInput = screen.getByLabelText(/Slug cố định/i);
    expect(slugInput).toHaveAttribute("readonly");
    expect(slugInput).toHaveValue("gong-kinh-tron-acetate-titanium");
    expect(
      screen.getByText("Mã SKU đã tồn tại trong hệ thống: PS-SEED-001"),
    ).toBeInTheDocument();
  });

  it("shows delete confirmation dialog when clicking Xóa", () => {
    renderAdminProducts();

    fireEvent.click(screen.getByRole("button", { name: "Xóa" }));
    expect(
      screen.getByRole("region", { name: "Xác nhận xóa sản phẩm" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xác nhận xóa" }),
    ).toBeInTheDocument();
  });

  it("renders empty and error states gracefully", () => {
    const { unmount } = renderAdminProducts({ items: [] });
    expect(screen.getByText("Chưa có sản phẩm nào")).toBeInTheDocument();
    unmount();

    renderAdminProducts({
      items: [],
      loadError: "Backend tạm thời không phản hồi",
    });
    expect(
      screen.getByText("Không thể tải danh sách sản phẩm"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Backend tạm thời không phản hồi"),
    ).toBeInTheDocument();
  });
});
