import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getProductDetail, getProductReviews } from "~/features/product/api/product.api";
import type {
  ProductDetail,
  ProductReviewsPage,
  ProductVariant,
} from "~/features/product/api/product.types";
import { ProductDetailPage } from "./ProductDetailPage";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";
const SOLD_OUT_SLUG = "gong-kinh-vuong-titanium";

type Loaded = {
  product: ProductDetail;
  reviews: ProductReviewsPage;
};

async function loadPage(slug: string): Promise<Loaded> {
  const [product, reviews] = await Promise.all([
    getProductDetail(slug),
    getProductReviews(slug),
  ]);
  if (!product) throw new Error(`fixture ${slug} is missing`);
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

const radio = (name: string) => screen.getByRole("radio", { name });
const cartButton = () => screen.getByRole("button", { name: /thêm vào giỏ|hết hàng/i });

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("ProductDetailPage default state", () => {
  it("preselects the first in-stock combination and shows its real price", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(radio("Đen hổ phách")).toBeChecked();
    expect(radio("48□20")).toBeChecked();
    expect(radio("Acetate")).toBeChecked();
    expect(radio("Chỉ gọng")).toBeChecked();
    expect(screen.getByText("1.290.000 ₫")).toBeInTheDocument();
    expect(screen.queryByText("Từ")).not.toBeInTheDocument();
    expect(screen.getByText("Còn hàng")).toBeInTheDocument();
    expect(cartButton()).toBeEnabled();
    expect(screen.getByText("Mã sản phẩm: ATM-DEN-48-AC-FR")).toBeInTheDocument();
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
    fireEvent.click(
      screen.getByRole("button", { name: /Xem ảnh: Phụ nữ đeo gọng kính tròn đen/ }),
    );
    expect(
      screen.getByRole("img", { name: "Phụ nữ đeo gọng kính tròn đen, chân dung trên nền tối" }),
    ).toHaveAttribute("src", "/landing/hero-800.webp");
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
    );
  });
});

describe("ProductDetailPage sold-out product", () => {
  it("shows the from-price, locks every option and disables the cart button", async () => {
    renderPage(await loadPage(SOLD_OUT_SLUG), vi.fn());
    expect(screen.getByText("Từ")).toBeInTheDocument();
    expect(screen.getByText("1.590.000 ₫")).toBeInTheDocument();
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
});
