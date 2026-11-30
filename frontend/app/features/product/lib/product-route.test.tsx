import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import ProductDetailRoute, {
  ErrorBoundary,
  loader as productLoader,
  meta as productMeta,
} from "~/routes/products.$slug";
import { getProductDetail, getProductReviews } from "../api/product.api";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";
const SOLD_OUT_SLUG = "gong-kinh-vuong-titanium";

type RouteProps = ComponentProps<typeof ProductDetailRoute>;

type RouteData = RouteProps["loaderData"];

const routeProps = (data: RouteData): RouteProps =>
  ({ loaderData: data }) as unknown as RouteProps;

async function routeData(slug: string): Promise<RouteData> {
  const [product, reviews] = await Promise.all([
    getProductDetail(slug),
    getProductReviews(slug),
  ]);
  if (!product) throw new Error(`fixture ${slug} is missing`);
  return { product, reviews, origin: "http://localhost:5180" };
}

function loaderArgs(slug: string) {
  return {
    params: { slug },
    request: new Request(`http://localhost:5180/products/${slug}`),
    context: {},
  } as Parameters<typeof productLoader>[0];
}

const radio = (name: string) => screen.getByRole("radio", { name });
const cartButton = () => screen.getByRole("button", { name: /thêm vào giỏ|hết hàng/i });
const descriptionToggle = () => screen.getByLabelText(/xem thêm|thu gọn/i);
const stockLabel = () =>
  document.querySelector("p.sf-buybox__stock")?.textContent ?? "";
const hint = () => document.querySelector("p.sf-buybox__hint")?.textContent ?? "";
const price = () =>
  document.querySelector(".sf-buybox__price")?.textContent ?? "";

function renderRoute(data: RouteData) {
  return render(
    <MemoryRouter initialEntries={[`/products/${data.product.slug}`]}>
      <ProductDetailRoute {...routeProps(data)} />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
});

describe("product detail loader", () => {
  it("loads the product, its first reviews page and the request origin", async () => {
    const loaded = await productLoader(loaderArgs(ROUND_FRAME_SLUG));
    expect(loaded.product.slug).toBe(ROUND_FRAME_SLUG);
    expect(loaded.product.name).toBe("Gọng kính tròn Acetate – Titanium");
    expect(loaded.reviews.content).toHaveLength(5);
    expect(loaded.reviews.totalElements).toBe(128);
    expect(loaded.origin).toBe("http://localhost:5180");
  });

  it("trusts the forwarded host and protocol behind a proxy", async () => {
    const args = loaderArgs(ROUND_FRAME_SLUG);
    args.request.headers.set("X-Forwarded-Host", "projectsale.vn");
    args.request.headers.set("X-Forwarded-Proto", "https");
    const loaded = await productLoader(args);
    expect(loaded.origin).toBe("https://projectsale.vn");
  });

  it("throws a 404 for an unknown slug", async () => {
    await expect(productLoader(loaderArgs("khong-ton-tai"))).rejects.toMatchObject(
      { init: { status: 404 } },
    );
    await expect(productLoader(loaderArgs("   "))).rejects.toMatchObject({
      init: { status: 404 },
    });
  });
});

describe("product detail meta", () => {
  it("uses the product name and canonical URL", async () => {
    const loaded = await productLoader(loaderArgs(ROUND_FRAME_SLUG));
    const descriptors = productMeta({
      loaderData: loaded,
      location: new URL("http://localhost:5180/").href,
      params: {},
      matches: [],
    } as unknown as Parameters<typeof productMeta>[0]);
    expect(descriptors).toContainEqual({
      title: "Gọng kính tròn Acetate – Titanium — ProjectSale",
    });
    expect(descriptors).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "http://localhost:5180/products/gong-kinh-tron-acetate-titanium",
    });
  });

  it("asks for noindex when there is no product", () => {
    const descriptors = productMeta({
      loaderData: undefined,
      location: new URL("http://localhost:5180/").href,
      params: {},
      matches: [],
    } as unknown as Parameters<typeof productMeta>[0]);
    expect(descriptors).toContainEqual({ name: "robots", content: "noindex, follow" });
  });
});

describe("product detail route across client-side navigation", () => {
  it("resets to the new product's preselection when coming from a sold-out product", async () => {
    const { rerender } = renderRoute(await routeData(SOLD_OUT_SLUG));
    expect(cartButton()).toBeDisabled();
    expect(stockLabel()).toBe("Hết hàng");

    const inStock = await routeData(ROUND_FRAME_SLUG);
    rerender(
      <MemoryRouter initialEntries={["/products/x"]}>
        <ProductDetailRoute {...routeProps(inStock)} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Gọng kính tròn Acetate – Titanium",
    );
    expect(radio("Đen hổ phách")).toBeChecked();
    expect(radio("48□20")).toBeChecked();
    expect(radio("Acetate")).toBeChecked();
    expect(radio("Chỉ gọng")).toBeChecked();
    expect(price()).toBe("1.290.000 ₫");
    expect(screen.queryByText("Từ")).not.toBeInTheDocument();
    expect(stockLabel()).toBe("Còn hàng");
    expect(hint()).toBe("");
    expect(cartButton()).toBeEnabled();
  });

  it("resets to the new product's exhausted state when coming from an in-stock product", async () => {
    const { rerender } = renderRoute(await routeData(ROUND_FRAME_SLUG));
    fireEvent.click(radio("Titanium"));
    fireEvent.click(descriptionToggle());
    expect(descriptionToggle()).toBeChecked();
    expect(price()).toBe("1.590.000 ₫");

    const soldOut = await routeData(SOLD_OUT_SLUG);
    rerender(
      <MemoryRouter initialEntries={["/products/x"]}>
        <ProductDetailRoute {...routeProps(soldOut)} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Gọng kính vuông Titanium",
    );
    const radios = screen.getAllByRole("radio");
    expect(radios.length).toBeGreaterThan(0);
    for (const input of radios) {
      expect(input).not.toBeChecked();
      expect(input).toBeDisabled();
    }
    expect(price()).toBe("Từ1.290.000 ₫");
    expect(stockLabel()).toBe("Hết hàng");
    expect(hint()).toBe("Sản phẩm tạm hết hàng.");
    expect(cartButton()).toBeDisabled();
    expect(cartButton()).toHaveTextContent("Hết hàng");
    expect(descriptionToggle()).not.toBeChecked();
  });
});

describe("product detail error boundary", () => {
  it("renders a not-found state for a 404", () => {
    render(
      <MemoryRouter>
        <ErrorBoundary
          params={{ slug: "khong-ton-tai" }}
          error={{ status: 404, statusText: "Not Found", data: null, internal: false }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Không tìm thấy sản phẩm" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về trang chủ" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("renders a temporary-error state for anything else", () => {
    render(
      <MemoryRouter>
        <ErrorBoundary
          params={{ slug: ROUND_FRAME_SLUG }}
          error={new Error("boom")}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Không thể tải trang sản phẩm" }),
    ).toBeInTheDocument();
  });
});
