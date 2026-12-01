import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PRODUCT_FIXTURES,
  PRODUCT_REVIEW_FIXTURES,
} from "~/features/product/api/product.fixture";
import { productReviewSchema } from "~/features/product/validation/product.schema";
import type {
  ProductDetail,
  ProductReviewsPage,
  ProductVariant,
} from "~/features/product/api/product.types";
import { buildProduct, buildVariant } from "~/features/product/lib/product-test-data";
import { ProductDetailPage } from "./ProductDetailPage";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";
const SUNGLASSES_SLUG = "kinh-ram-uv400-polarized";
const SOLD_OUT_SLUG = "gong-kinh-vuong-titanium";

type Loaded = {
  product: ProductDetail;
  reviews: ProductReviewsPage;
};

const EMPTY_REVIEWS: ProductReviewsPage = {
  content: [],
  page: 0,
  size: 5,
  totalElements: 0,
  totalPages: 0,
};

async function loadPage(slug: string): Promise<Loaded> {
  const found = PRODUCT_FIXTURES.find((item) => item.slug === slug);
  if (!found) throw new Error(`fixture ${slug} is missing`);
  const product: ProductDetail = {
    ...found,
    images: [...found.images].sort((a, b) => a.sort_order - b.sort_order),
  };
  const reviewFixture = PRODUCT_REVIEW_FIXTURES[slug];
  const published = [...(reviewFixture?.items ?? [])]
    .filter((item) => item.status === "PUBLISHED")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((item) => productReviewSchema.parse(item));
  const totalElements = reviewFixture?.total ?? 0;
  const reviews: ProductReviewsPage = {
    content: published.slice(0, 5),
    page: 0,
    size: 5,
    totalElements,
    totalPages: Math.ceil(totalElements / 5),
  };
  return { product, reviews };
}

function renderPage(loaded: Loaded, onAddToCart: (variant: ProductVariant) => void) {
  return render(
    <MemoryRouter initialEntries={[`/products/${loaded.product.slug}`]}>
      <ProductDetailPage
        product={loaded.product}
        reviews={loaded.reviews}
        onAddToCart={onAddToCart}
      />
    </MemoryRouter>,
  );
}

const renderSynthetic = (product: ProductDetail) =>
  renderPage({ product, reviews: EMPTY_REVIEWS }, vi.fn());

const radio = (name: string) => screen.getByRole("radio", { name });
const cartButton = () => screen.getByRole("button", { name: /thêm vào giỏ|hết hàng/i });

afterEach(() => {
  cleanup();
});

describe("ProductDetailPage default state", () => {
  it("preselects the first in-stock combination and shows its real price", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(radio("Đen hổ phách")).toBeChecked();
    expect(radio("48–20")).toBeChecked();
    expect(radio("Acetate")).toBeChecked();
    expect(radio("Chỉ gọng")).toBeChecked();
    expect(screen.getByText("1.290.000 ₫")).toBeInTheDocument();
    expect(screen.queryByText("Từ")).not.toBeInTheDocument();
    expect(screen.getByText("Còn hàng")).toBeInTheDocument();
    expect(cartButton()).toBeEnabled();
    expect(screen.getByText("Mã sản phẩm: ATM-DEN-48-AC-FR")).toBeInTheDocument();
  });

  it("exposes a single region named after the product title", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(
      screen.getAllByRole("region", { name: "Gọng kính tròn Acetate – Titanium" }),
    ).toHaveLength(1);
  });

  it("shows the rating as 4.6/5 next to the title and in the reviews summary", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(screen.getAllByText("4.6/5")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /128 đánh giá/ })).toHaveAttribute(
      "href",
      "#product-reviews",
    );
  });

  it("renders the breadcrumb from the category path without the product name", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    const breadcrumb = screen.getByRole("navigation", { name: "Đường dẫn" });
    expect(
      within(breadcrumb)
        .getAllByRole("listitem")
        .map((item) => item.textContent?.trim()),
    ).toEqual(["Trang chủ", "Kính gọng", "Gọng tròn", "Unisex"]);
    expect(within(breadcrumb).getByText("Unisex")).toHaveAttribute("aria-current", "page");
  });

  it("switches the main image when a thumbnail is clicked", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    const main = screen.getByRole("img", {
      name: "Gọng kính tròn màu đen hổ phách đặt trên nền giấy hồng",
    });
    expect(main).toHaveAttribute("src", "/landing/panel-shell-800.webp");
    const firstThumb = screen.getByRole("button", {
      name: /Xem ảnh: Gọng kính tròn màu đen hổ phách đặt trên nền giấy hồng/,
    });
    expect(firstThumb).toHaveAttribute("aria-current", "true");
    const secondThumb = screen.getByRole("button", {
      name: /Xem ảnh: Phụ nữ đeo gọng kính tròn đen/,
    });
    expect(secondThumb).not.toHaveAttribute("aria-current");
    fireEvent.click(secondThumb);
    expect(
      screen.getByRole("img", {
        name: "Phụ nữ đeo gọng kính tròn đen, chân dung trên nền tối",
      }),
    ).toHaveAttribute("src", "/landing/hero-800.webp");
    expect(secondThumb).toHaveAttribute("aria-current", "true");
    expect(firstThumb).not.toHaveAttribute("aria-current");
  });

  it("falls back to the product name when an image has no alt text", async () => {
    renderPage(await loadPage(SUNGLASSES_SLUG), vi.fn());
    expect(
      screen.getAllByRole("img", { name: "Kính râm UV400 Polarized" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Kính râm UV400 Polarized, ảnh 1" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Xem ảnh: Người mẫu nam đeo kính râm/ }),
    ).toBeInTheDocument();
  });

  it("maps the gender code to a Vietnamese label and keeps unknown values", () => {
    const first = renderSynthetic(buildProduct({ gender: "MALE" }));
    expect(screen.getByText("Nam")).toBeInTheDocument();
    first.unmount();
    renderSynthetic(buildProduct({ gender: "Trẻ em" }));
    expect(screen.getByText("Trẻ em")).toBeInTheDocument();
  });
});

describe("ProductDetailPage variant picker", () => {
  it("greys out sold-out and non-existent options once Titanium is chosen", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(radio("Be sừng")).toBeEnabled();
    expect(radio("Xám khói")).toBeEnabled();
    fireEvent.click(radio("Titanium"));
    expect(radio("Titanium")).toBeChecked();
    expect(radio("Be sừng")).toBeDisabled();
    expect(radio("Xám khói")).toBeDisabled();
    expect(radio("Đỏ gạch")).toBeEnabled();
    expect(screen.getByText("1.590.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("Mã sản phẩm: ATM-DEN-48-TI-FR")).toBeInTheDocument();
    expect(screen.getByText("Còn hàng")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Chất liệu: Titanium" })).toBeInTheDocument();
  });

  it("greys out a lens option whose variant is sold out", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    fireEvent.click(radio("Đỏ gạch"));
    expect(radio("Tròng đổi màu")).toBeDisabled();
    expect(radio("Tròng chống blue-light")).toBeEnabled();
    expect(screen.getByText("1.290.000 ₫")).toBeInTheDocument();
  });

  it("calls the add-to-cart callback with the selected variant only", async () => {
    const onAddToCart = vi.fn();
    renderPage(await loadPage(ROUND_FRAME_SLUG), onAddToCart);
    fireEvent.click(radio("Tròng chống blue-light"));
    fireEvent.click(cartButton());
    expect(onAddToCart).toHaveBeenCalledTimes(1);
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        sku: "ATM-DEN-48-AC-BL",
        price: 1_790_000,
        in_stock: true,
      }),
      1,
    );
  });

  it("allows selecting quantity with the buybox stepper before adding to cart", async () => {
    const onAddToCart = vi.fn();
    renderPage(await loadPage(ROUND_FRAME_SLUG), onAddToCart);
    const stepper = screen.getByRole("group", { name: "Số lượng" });
    const dec = within(stepper).getByRole("button", { name: "Giảm số lượng" });
    const inc = within(stepper).getByRole("button", { name: "Tăng số lượng" });

    expect(dec).toBeDisabled();
    expect(within(stepper).getByText("1")).toBeInTheDocument();

    fireEvent.click(inc);
    fireEvent.click(inc);
    expect(within(stepper).getByText("3")).toBeInTheDocument();
    expect(dec).toBeEnabled();

    fireEvent.click(cartButton());
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({ in_stock: true }),
      3,
    );
  });

  it("skips the fieldset of an axis without options and still preselects", () => {
    const onAddToCart = vi.fn();
    renderPage(
      {
        product: buildProduct({
          options: {
            color: ["Đen", "Đỏ"],
            size: ["S", "M"],
            material: ["Acetate"],
            lens_option: [],
          },
          variants: [
            buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: null, price: 1_000_000, in_stock: false }),
            buildVariant({ color: "Đen", size: "M", material: "Acetate", lens_option: null, price: 1_100_000, in_stock: true }),
            buildVariant({ color: "Đỏ", size: "S", material: "Acetate", lens_option: null, price: 1_200_000, in_stock: true }),
          ],
        }),
        reviews: EMPTY_REVIEWS,
      },
      onAddToCart,
    );
    expect(screen.queryByRole("group", { name: /^Tròng/ })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Màu sắc: Đen" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Size: M" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Chất liệu: Acetate" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(radio("S")).toBeDisabled();
    expect(screen.getByText("1.100.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("Còn hàng")).toBeInTheDocument();
    fireEvent.click(cartButton());
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({ size: "M", lens_option: null, in_stock: true }),
      1,
    );
  });

  it("renders a single variant that uses no axis with an enabled cart button", () => {
    const onAddToCart = vi.fn();
    renderPage(
      {
        product: buildProduct({
          options: { color: [], size: [], material: [], lens_option: [] },
          variants: [
            buildVariant({ color: null, size: null, material: null, lens_option: null, price: 990_000, in_stock: true }),
          ],
        }),
        reviews: EMPTY_REVIEWS,
      },
      onAddToCart,
    );
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.queryByRole("group", { name: /^Màu sắc/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Từ")).not.toBeInTheDocument();
    expect(screen.getByText("990.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("Còn hàng")).toBeInTheDocument();
    expect(cartButton()).toBeEnabled();
    fireEvent.click(cartButton());
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({ price: 990_000, in_stock: true }),
      1,
    );
  });

  it("preselects the only in-stock variant", () => {
    renderSynthetic(
      buildProduct({
        variants: [
          buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: "Chỉ gọng", price: 1_000_000, in_stock: false }),
          buildVariant({ color: "Đỏ", size: "M", material: "Titanium", lens_option: "Tròng đổi màu", price: 2_500_000, in_stock: true }),
        ],
      }),
    );
    expect(radio("Đỏ")).toBeChecked();
    expect(radio("M")).toBeChecked();
    expect(radio("Titanium")).toBeChecked();
    expect(radio("Tròng đổi màu")).toBeChecked();
    expect(radio("Đen")).toBeDisabled();
    expect(radio("S")).toBeDisabled();
    expect(screen.getByText("2.500.000 ₫")).toBeInTheDocument();
    expect(cartButton()).toBeEnabled();
  });
});

describe("ProductDetailPage sold-out product", () => {
  it("shows the from-price, locks every option and disables the cart button", async () => {
    renderPage(await loadPage(SOLD_OUT_SLUG), vi.fn());
    expect(screen.getByText("Từ")).toBeInTheDocument();
    expect(screen.getByText("1.290.000 ₫")).toBeInTheDocument();
    expect(
      screen.getByText("Hết hàng", { selector: "p.sf-buybox__stock" }),
    ).toBeInTheDocument();
    expect(cartButton()).toBeDisabled();
    expect(cartButton()).toHaveTextContent("Hết hàng");
    for (const input of screen.getAllByRole("radio")) {
      expect(input).toBeDisabled();
      expect(input).not.toBeChecked();
    }
    expect(screen.getByText("Sản phẩm tạm hết hàng.")).toBeInTheDocument();
    expect(screen.getByText("Chưa có đánh giá")).toBeInTheDocument();
    expect(screen.getByText("Chưa có đánh giá nào cho sản phẩm này.")).toBeInTheDocument();
  });

  it("does not call the callback from a disabled button", async () => {
    const onAddToCart = vi.fn();
    renderPage(await loadPage(SOLD_OUT_SLUG), onAddToCart);
    fireEvent.click(cartButton());
    expect(onAddToCart).not.toHaveBeenCalled();
  });
});

describe("ProductDetailPage description and reviews", () => {
  it("expands and collapses the description through the Xem thêm toggle", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    const toggle = screen.getByLabelText(/xem thêm|thu gọn/i);
    expect(toggle).not.toBeChecked();
    expect(screen.getByText("Kèm hộp đựng, khăn lau và tua vít nhỏ")).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(screen.getByText("Chi tiết sản phẩm")).toBeInTheDocument();
    const brandLinks = screen.getAllByRole("link", { name: "Atelier Mắt" });
    expect(brandLinks).toHaveLength(2);
    for (const link of brandLinks) {
      expect(link).toHaveAttribute("href", "/brands/atelier-mat");
    }
  });

  it("keeps the brand facts block when the description is missing", () => {
    renderSynthetic(buildProduct({ description: null }));
    const section = screen.getByRole("region", { name: "Mô tả sản phẩm" });
    expect(within(section).getByText("Chi tiết sản phẩm")).toBeInTheDocument();
    expect(within(section).getByRole("link", { name: "Atelier Mắt" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/xem thêm|thu gọn/i)).not.toBeInTheDocument();
    expect(section.querySelector(".sf-description__lead")).toBeNull();
  });

  it("lists only published reviews with full names, stars, dates and content", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    const reviews = screen.getByRole("region", { name: /Đánh giá/ });
    expect(within(reviews).getAllByRole("article")).toHaveLength(5);
    expect(within(reviews).getByText("Nguyễn Minh Anh")).toBeInTheDocument();
    expect(within(reviews).getByText("Vũ Ngọc Mai")).toBeInTheDocument();
    expect(within(reviews).getByText("18/10/2026")).toBeInTheDocument();
    expect(within(reviews).getAllByRole("img", { name: "5 sao" })).toHaveLength(2);
    expect(within(reviews).getAllByRole("img", { name: "4 sao" })).toHaveLength(2);
    expect(within(reviews).queryByText("Đặng Hoàng Long")).not.toBeInTheDocument();
    expect(within(reviews).queryByText("Bùi Ngọc Sơn")).not.toBeInTheDocument();
    expect(within(reviews).getByText("128 đánh giá")).toBeInTheDocument();
  });

  it("labels a reviewer without a full name as a generic customer", async () => {
    renderPage(await loadPage(SUNGLASSES_SLUG), vi.fn());
    const reviews = screen.getByRole("region", { name: /Đánh giá/ });
    expect(within(reviews).getAllByRole("article")).toHaveLength(2);
    expect(within(reviews).getByText("Khách hàng")).toBeInTheDocument();
    expect(within(reviews).queryByText("Ngô Bảo Châu")).not.toBeInTheDocument();
  });
});

describe("ProductDetailPage gallery and size display regressions", () => {
  it("renders size labels without U+25A1 while preserving raw variant size values", async () => {
    const onAddToCart = vi.fn();
    const { container } = renderPage(await loadPage(ROUND_FRAME_SLUG), onAddToCart);

    expect(container.textContent).not.toContain("\u25a1");
    expect(screen.getByRole("group", { name: "Size: 48–20" })).toBeInTheDocument();
    expect(radio("48–20")).toHaveAttribute("value", "48□20");
    expect(radio("50–20")).toHaveAttribute("value", "50□20");
    expect(radio("52–20")).toHaveAttribute("value", "52□20");

    fireEvent.click(radio("50–20"));

    expect(screen.getByRole("group", { name: "Size: 50–20" })).toBeInTheDocument();
    fireEvent.click(cartButton());
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({ size: "50□20", in_stock: true }),
      1,
    );
  });

  it("enforces responsive uncropped gallery and consistent size typography in product.css", () => {
    const css = readFileSync(resolve(__dirname, "product.css"), "utf8");

    expect(css).toMatch(/\.sf-gallery__main\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*3/s);
    expect(css).toMatch(/\.sf-gallery__main\s*\{[^}]*max-height:\s*min\(65svh,\s*520px\)/s);
    expect(css).toMatch(/\.sf-gallery__main img\s*\{[^}]*object-fit:\s*contain/s);
    expect(css).not.toMatch(/\.sf-gallery__main img\s*\{[^}]*object-fit:\s*cover/s);
    expect(css).toMatch(/\.sf-gallery__thumb img\s*\{[^}]*object-fit:\s*contain/s);
    expect(css).not.toMatch(/\.sf-gallery__thumb img\s*\{[^}]*object-fit:\s*cover/s);
    expect(css).toMatch(/@media\s*\(min-width:\s*768px\)\s*\{[\s\S]*\.sf-gallery__main\s*\{[^}]*max-height:/s);
    expect(css).toMatch(/\.sf-option legend b\s*\{[^}]*font-variant-numeric:\s*tabular-nums/s);
    expect(css).toMatch(/\.sf-option__pill\s*\{[^}]*font-variant-numeric:\s*tabular-nums/s);
  });
});
