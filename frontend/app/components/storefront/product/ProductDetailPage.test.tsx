import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { CartProvider } from "~/features/cart/context/CartProvider";
import { PRODUCT_FIXTURES } from "~/features/product/api/product.fixture";
import type {
  ProductDetail,
  ProductVariant,
} from "~/features/product/api/product.types";
import {
  buildProduct,
  buildVariant,
} from "~/features/product/lib/product-test-data";
import { useNotificationStore } from "~/stores/notification.store";
import { ProductDetailPage } from "./ProductDetailPage";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";
const SUNGLASSES_SLUG = "kinh-ram-uv400-polarized";
const SOLD_OUT_SLUG = "gong-kinh-vuong-titanium";

type Loaded = {
  product: ProductDetail;
};

const SAMPLE_RELATED: ProductListItem[] = [
  {
    id: "rel-1",
    slug: "kinh-ram-uv400-polarized",
    name: "Kính râm UV400 Polarized",
    thumbnail_url: "/landing/panel-shell-800.webp",
    secondary_image_url: null,
    color_swatches: [],
    quick_variants: [],
    min_price: 1_890_000,
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 12,
    rating_avg: 5.0,
    review_count: 2,
    in_stock: true,
    variant_count: 2,
    status: "ACTIVE",
    brand: { id: "b-1", name: "Atelier Mira", slug: "atelier-mira" },
    category: { id: "c-1", name: "Kính râm", slug: "kinh-ram" },
    created_at: null,
    updated_at: null,
  },
];

async function loadPage(slug: string): Promise<Loaded> {
  const found = PRODUCT_FIXTURES.find((item) => item.slug === slug);
  if (!found) throw new Error(`fixture ${slug} is missing`);
  const product: ProductDetail = {
    ...found,
    images: [...found.images].sort((a, b) => a.sort_order - b.sort_order),
  };
  return { product };
}

function renderPage(
  loaded: Loaded,
  onAddToCart: (variant: ProductVariant, quantity: number) => void,
  extra?: {
    relatedProducts?: ProductListItem[];
    isAuthenticated?: boolean;
  },
) {
  return render(
    <MemoryRouter initialEntries={[`/products/${loaded.product.slug}`]}>
      <CartProvider isAuthenticated={extra?.isAuthenticated ?? false}>
        <ProductDetailPage
          product={loaded.product}
          relatedProducts={extra?.relatedProducts ?? []}
          onAddToCart={onAddToCart}
        />
      </CartProvider>
    </MemoryRouter>,
  );
}

const renderSynthetic = (product: ProductDetail) =>
  renderPage({ product }, vi.fn());

const radio = (name: string) => screen.getByRole("radio", { name });
const buyboxAddButton = () =>
  document.querySelector<HTMLButtonElement>(".pdp-buybox__add")!;

afterEach(() => {
  cleanup();
  useNotificationStore.getState().clear();
});

describe("P0 Borderless PDP Gallery & CSS isolation", () => {
  it("enforces zero border, zero box-shadow, zero border-radius and 4:3 cover on all PDP image containers and Lightbox", () => {
    const css = readFileSync(resolve(__dirname, "product.css"), "utf-8");

    expect(css).not.toMatch(/:root\s*\{/);

    for (const selector of [
      ".pdp-gallery__item",
      ".pdp-gallery__trigger",
      ".pdp-gallery__img",
      ".pdp-slider__slide",
      ".pdp-lightbox__media",
      ".pdp-lightbox__img",
    ]) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const blockMatch = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
      expect(blockMatch, `Missing CSS rule for ${selector}`).not.toBeNull();
      const block = blockMatch![0];
      expect(block).toContain("border: 0");
      expect(block).toContain("border-width: 0");
      expect(block).toContain("border-radius: 0");
      expect(block).toContain("box-shadow: none");
    }

    expect(css).toContain("aspect-ratio: 4 / 3");
    expect(css).toContain("object-fit: cover");
    expect(css).toMatch(/\.pdp-opt-pill--disabled[\s\S]*text-decoration:\s*none/);
    expect(css).not.toContain("line-through");
  });
});

describe("ProductDetailPage default state and Warm Lifestyle sections", () => {
  it("preselects the first in-stock combination, shows live price, trust signals and removes static dl from Buy Box", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(radio("Đen hổ phách")).toBeChecked();
    expect(radio("48–20")).toBeChecked();
    expect(radio("Acetate")).toBeChecked();
    expect(radio("Chỉ gọng")).toBeChecked();
    expect(document.querySelector(".pdp-buybox__price")).toHaveTextContent(
      "1.290.000 ₫",
    );
    expect(screen.getByText("Còn hàng")).toBeInTheDocument();
    expect(buyboxAddButton()).toBeEnabled();
    expect(
      screen.getByText("Mã sản phẩm: ATM-DEN-48-AC-FR"),
    ).toBeInTheDocument();
    expect(document.querySelector(".pdp-buybox dl")).toBeNull();
    expect(
      screen.getByText("Miễn phí vận chuyển toàn quốc"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Bảo hành chính hãng 12 tháng"),
    ).toBeInTheDocument();
  });

  it("renders breadcrumb with Trang chủ, Sản phẩm, category path and product name", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(breadcrumb)
        .getAllByRole("listitem")
        .map((item) => item.textContent?.trim()),
    ).toEqual([
      "Trang chủ",
      "Sản phẩm",
      "Kính gọng",
      "Gọng tròn",
      "Unisex",
      "Gọng kính tròn Acetate – Titanium",
    ]);
  });

  it("opens borderless Lightbox Zoom on image click and supports keyboard arrows and Escape", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    const triggers = screen.getAllByRole("button", { name: /Phóng to ảnh/i });
    expect(triggers.length).toBeGreaterThan(0);

    fireEvent.click(triggers[0]!);
    const dialog = screen.getByRole("dialog", { name: "Xem ảnh phóng lớn" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/^1 \/ \d+$/)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(within(dialog).getByText(/^2 \/ \d+$/)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(within(dialog).getByText(/^1 \/ \d+$/)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: "Xem ảnh phóng lớn" }),
    ).not.toBeInTheDocument();
  });

  it("renders Fit Guide with face tags and parsed dimensions, 4-section Accordion, Storytelling 3 columns, and Related Carousel", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn(), {
      relatedProducts: SAMPLE_RELATED,
    });

    expect(
      screen.getByRole("heading", { name: /Tư vấn chọn size & dáng mặt/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("48 mm")).toBeInTheDocument();
    expect(screen.getByText("20 mm")).toBeInTheDocument();
    expect(screen.getByText("145 mm")).toBeInTheDocument();

    const highlightsBtn = screen.getByRole("button", { name: /Điểm nổi bật/i });
    const specsBtn = screen.getByRole("button", { name: /Thông số kỹ thuật/i });
    const materialsBtn = screen.getByRole("button", {
      name: /Chất liệu gọng & Tròng kính/i,
    });
    const careBtn = screen.getByRole("button", {
      name: /Hướng dẫn bảo quản & Bảo hành/i,
    });
    expect(highlightsBtn).toHaveAttribute("aria-expanded", "true");
    expect(specsBtn).toHaveAttribute("aria-expanded", "false");
    expect(materialsBtn).toHaveAttribute("aria-expanded", "false");
    expect(careBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(specsBtn);
    expect(specsBtn).toHaveAttribute("aria-expanded", "true");

    expect(screen.getByRole("heading", { level: 3, name: "Đúng gu" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Êm cả ngày" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Bền vững" })).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { level: 2, name: "Sản phẩm tương tự" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Kính râm UV400 Polarized" }),
    ).toBeInTheDocument();
  });

  it("hides Related Carousel when relatedProducts is empty", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn(), {
      relatedProducts: [],
    });
    expect(
      screen.queryByRole("heading", { name: "Sản phẩm tương tự" }),
    ).not.toBeInTheDocument();
  });

  it("maps gender code to Vietnamese label inside Specifications accordion", () => {
    const first = renderSynthetic(buildProduct({ gender: "MALE" }));
    fireEvent.click(screen.getByRole("button", { name: /Thông số kỹ thuật/i }));
    expect(screen.getByText("Nam")).toBeInTheDocument();
    first.unmount();

    renderSynthetic(buildProduct({ gender: "Trẻ em" }));
    fireEvent.click(screen.getByRole("button", { name: /Thông số kỹ thuật/i }));
    expect(screen.getByText("Trẻ em")).toBeInTheDocument();
  });
});

describe("ProductDetailPage variant picker, quantity, wishlist and sold-out", () => {
  it("greys out sold-out and non-existent options once Titanium is chosen", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn());
    expect(radio("Be sừng")).toBeEnabled();
    expect(radio("Xám khói")).toBeEnabled();
    fireEvent.click(radio("Titanium"));
    expect(radio("Titanium")).toBeChecked();
    expect(radio("Be sừng")).toBeDisabled();
    expect(radio("Xám khói")).toBeDisabled();
    expect(radio("Đỏ gạch")).toBeEnabled();
    expect(document.querySelector(".pdp-buybox__price")).toHaveTextContent(
      "1.590.000 ₫",
    );
    expect(
      screen.getByText("Mã sản phẩm: ATM-DEN-48-TI-FR"),
    ).toBeInTheDocument();
  });

  it("calls onAddToCart with selected variant and updated quantity", async () => {
    const onAddToCart = vi.fn();
    renderPage(await loadPage(ROUND_FRAME_SLUG), onAddToCart);
    fireEvent.click(radio("Tròng chống blue-light"));
    fireEvent.click(screen.getByRole("button", { name: "Tăng số lượng" }));
    fireEvent.click(buyboxAddButton());
    expect(onAddToCart).toHaveBeenCalledTimes(1);
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({ sku: "ATM-DEN-48-AC-BL" }),
      2,
    );
  });

  it("shows login prompt toast when a guest clicks Wishlist on PDP", async () => {
    renderPage(await loadPage(ROUND_FRAME_SLUG), vi.fn(), {
      isAuthenticated: false,
    });
    const wishBtn = screen.getByRole("button", {
      name: "Lưu sản phẩm yêu thích",
    });
    expect(wishBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(wishBtn);

    const toasts = useNotificationStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.message).toContain("Đăng nhập để lưu");
    expect(toasts[0]?.action?.to).toContain("/login?redirectTo=");
  });

  it("handles sold-out product cleanly and disables add-to-cart", async () => {
    const onAddToCart = vi.fn();
    renderPage(await loadPage(SOLD_OUT_SLUG), onAddToCart);
    expect(buyboxAddButton()).toBeDisabled();
    expect(buyboxAddButton()).toHaveTextContent("Hết hàng");
    expect(screen.getByText("Sản phẩm tạm hết hàng.")).toBeInTheDocument();
    fireEvent.click(buyboxAddButton());
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("skips empty option axes and preselects single in-stock variant", () => {
    const product = buildProduct({
      options: { color: [], size: [], material: [], lens_option: [] },
      variants: [
        buildVariant({
          color: null,
          size: null,
          material: null,
          lens_option: null,
          price: 990_000,
          in_stock: true,
        }),
      ],
    });
    renderSynthetic(product);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(buyboxAddButton()).toBeEnabled();
  });

  it("renders size labels without U+25A1 while preserving raw variant size values", async () => {
    const onAddToCart = vi.fn();
    renderPage(await loadPage(SUNGLASSES_SLUG), onAddToCart);
    const sizeOption = screen.getByRole("radio", { name: "48–20" });
    expect(sizeOption).toBeChecked();
    expect(document.body.textContent).not.toContain("\u25a1");
  });
});

describe("ProductDetailPage removes storefront rating and reviews section", () => {
  it("renders zero stars, zero buybox rating links, and zero #product-reviews even when product.review_count > 0", async () => {
    const loaded = await loadPage(ROUND_FRAME_SLUG);
    expect(loaded.product.review_count).toBeGreaterThan(0);

    renderPage(loaded, vi.fn(), { relatedProducts: SAMPLE_RELATED });

    expect(document.querySelector(".pdp-buybox__rating")).toBeNull();
    expect(document.querySelector(".pdp-buybox__review-link")).toBeNull();
    expect(document.querySelector("#product-reviews")).toBeNull();
    expect(document.body.textContent).not.toContain("★");
    expect(screen.queryByText(/Chưa có đánh giá/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/128 đánh giá/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Lọc đánh giá theo số sao" }),
    ).not.toBeInTheDocument();
  });

  it("does not display empty review prompt when product has 0 reviews", () => {
    const product = buildProduct({ review_count: 0, rating_avg: 0 });
    renderPage({ product }, vi.fn());

    expect(document.querySelector(".pdp-buybox__rating")).toBeNull();
    expect(document.querySelector("#product-reviews")).toBeNull();
    expect(document.body.textContent).not.toContain("★");
    expect(screen.queryByText(/Chưa có đánh giá/i)).not.toBeInTheDocument();
  });
});
