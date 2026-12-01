import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import type { ApiError } from "~/core/api";
import * as authServer from "~/lib/auth.server";
import * as httpServer from "~/lib/http.server";
import ProductDetailRoute, {
  ErrorBoundary,
  loader as productLoader,
  meta as productMeta,
} from "~/routes/products.$slug";
import { PRODUCT_FIXTURES } from "../api/product.fixture";
import { emptyProductReviewsPage } from "../api/product.types";
import { buildPdpJsonLd, serializeJsonLd } from "./json-ld";

const ROUND_FRAME = PRODUCT_FIXTURES[0]!;
const SOLD_OUT = PRODUCT_FIXTURES[1]!;

type RouteProps = ComponentProps<typeof ProductDetailRoute>;
type RouteData = RouteProps["loaderData"];

const routeProps = (data: RouteData): RouteProps =>
  ({ loaderData: data }) as unknown as RouteProps;

function unwrapLoaderResult<T>(value: T | { data: T }): T {
  if (value && typeof value === "object" && "data" in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function routeData(product: typeof ROUND_FRAME): RouteData {
  return {
    product,
    relatedProducts: [],
    reviews: emptyProductReviewsPage(5),
    reviewRating: null,
    reviewPage: 1,
    savedItems: null,
    origin: "http://localhost:5180",
  };
}

function loaderArgs(slug: string, queryString = "") {
  const suffix = queryString ? `?${queryString}` : "";
  return {
    params: { slug },
    request: new Request(`http://localhost:5180/products/${slug}${suffix}`),
    context: {},
  } as Parameters<typeof productLoader>[0];
}

const radio = (name: string) => screen.getByRole("radio", { name });
const buyboxAddButton = () =>
  document.querySelector<HTMLButtonElement>(".pdp-buybox__add")!;
const stockLabel = () =>
  document.querySelector(".pdp-stock-pill")?.textContent ?? "";
const hint = () =>
  document.querySelector(".pdp-buybox__hint")?.textContent ?? "";
const price = () =>
  document.querySelector(".pdp-buybox__price")?.textContent ?? "";

function renderRoute(data: RouteData) {
  return render(
    <MemoryRouter initialEntries={[`/products/${data.product.slug}`]}>
      <ProductDetailRoute {...routeProps(data)} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(authServer, "getAuth").mockResolvedValue({
    user: null,
    isAuthenticated: false,
    client: {} as never,
    commit: async () => null,
  } as never);
});

afterEach(() => {
  cleanup();
});

describe("product detail loader", () => {
  it("loads product, related products and reviews from the public backend API", async () => {
    const mockGet = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith("/related")) {
        return Promise.resolve({
          data: { error: null, data: [], pagination: null },
        });
      }
      if (url.endsWith("/reviews")) {
        return Promise.resolve({
          data: {
            error: null,
            data: {
              rating_avg: 4.8,
              total_reviews: 5,
              star_counts: { "5": 4, "4": 1, "3": 0, "2": 0, "1": 0 },
              items: [],
            },
            pagination: { page: 0, size: 5, totalElements: 0, totalPages: 0 },
          },
        });
      }
      return Promise.resolve({
        data: { error: null, data: ROUND_FRAME, pagination: null },
      });
    });
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({
      get: mockGet,
    } as never);

    const loaded = unwrapLoaderResult(
      await productLoader(loaderArgs(ROUND_FRAME.slug, "reviewRating=4&reviewPage=2")),
    );

    expect(mockGet).toHaveBeenCalledWith(
      `/products/${encodeURIComponent(ROUND_FRAME.slug)}`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(mockGet).toHaveBeenCalledWith(
      `/products/${encodeURIComponent(ROUND_FRAME.slug)}/related`,
      expect.objectContaining({ params: { limit: 8 } }),
    );
    expect(mockGet).toHaveBeenCalledWith(
      `/products/${encodeURIComponent(ROUND_FRAME.slug)}/reviews`,
      expect.objectContaining({ params: { rating: 4, page: 1, size: 5 } }),
    );
    expect(loaded.product.slug).toBe(ROUND_FRAME.slug);
    expect(loaded.product.name).toBe("Gọng kính tròn Acetate – Titanium");
    expect(loaded.reviewRating).toBe(4);
    expect(loaded.reviewPage).toBe(2);
    expect(loaded.reviews.total_reviews).toBe(5);
    expect(loaded.origin).toBe("http://localhost:5180");
  });

  it("trusts the forwarded host and protocol behind a proxy", async () => {
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({
      get: vi.fn().mockImplementation((url: string) => {
        if (url.endsWith("/related")) {
          return Promise.resolve({ data: { error: null, data: [], pagination: null } });
        }
        if (url.endsWith("/reviews")) {
          return Promise.resolve({
            data: {
              error: null,
              data: { rating_avg: 0, total_reviews: 0, star_counts: {}, items: [] },
              pagination: { page: 0, size: 5, totalElements: 0, totalPages: 0 },
            },
          });
        }
        return Promise.resolve({
          data: { error: null, data: ROUND_FRAME, pagination: null },
        });
      }),
    } as never);

    const args = loaderArgs(ROUND_FRAME.slug);
    args.request.headers.set("X-Forwarded-Host", "projectsale.vn");
    args.request.headers.set("X-Forwarded-Proto", "https");
    const loaded = unwrapLoaderResult(await productLoader(args));
    expect(loaded.origin).toBe("https://projectsale.vn");
  });

  it("throws a 404 when the API returns 404 or slug is blank", async () => {
    const notFoundError: ApiError = { status: 404, message: "Not found" };
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({
      get: vi.fn().mockRejectedValue(notFoundError),
    } as never);

    await expect(productLoader(loaderArgs("khong-ton-tai"))).rejects.toMatchObject({
      init: { status: 404 },
    });
    await expect(productLoader(loaderArgs("   "))).rejects.toMatchObject({
      init: { status: 404 },
    });
  });

  it("throws a 503 when the backend fails unexpectedly", async () => {
    const serverError: ApiError = { status: 500, message: "Server error" };
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({
      get: vi.fn().mockRejectedValue(serverError),
    } as never);

    await expect(productLoader(loaderArgs(ROUND_FRAME.slug))).rejects.toMatchObject({
      init: { status: 503 },
    });
  });
});

describe("product detail meta and JSON-LD", () => {
  it("uses fixed canonical URL without review query params and og:image", () => {
    const descriptors = productMeta({
      loaderData: { ...routeData(ROUND_FRAME), reviewRating: 4, reviewPage: 2 },
      location: new URL("http://localhost:5180/products/gong-kinh-tron-acetate-titanium?reviewRating=4").href,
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
    expect(descriptors).toContainEqual({
      property: "og:image",
      content: "http://localhost:5180/landing/panel-shell-800.webp",
    });
  });

  it("asks for noindex when there is no product", () => {
    const descriptors = productMeta({
      loaderData: undefined,
      location: new URL("http://localhost:5180/").href,
      params: {},
      matches: [],
    } as unknown as Parameters<typeof productMeta>[0]);
    expect(descriptors).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("escapes XSS characters in JSON-LD and omits aggregateRating when review_count is 0", () => {
    const xssProduct = {
      ...ROUND_FRAME,
      name: "Gọng </script><script>alert(1)</script> & Test",
      review_count: 0,
    };
    const blocks = buildPdpJsonLd({
      origin: "https://projectsale.vn",
      product: xssProduct,
    });
    const serialized = serializeJsonLd(blocks);
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
    expect(blocks[0]).toMatchObject({ "@type": "BreadcrumbList" });
    expect(blocks[1]).toMatchObject({ "@type": "Product" });
    expect(blocks[1]).not.toHaveProperty("aggregateRating");

    const ratedBlocks = buildPdpJsonLd({
      origin: "https://projectsale.vn",
      product: ROUND_FRAME,
    });
    expect(ratedBlocks[1]).toHaveProperty("aggregateRating");
  });
});

describe("product detail route across client-side navigation", () => {
  it("resets to the new product preselection when coming from a sold-out product", () => {
    const { rerender } = renderRoute(routeData(SOLD_OUT));
    expect(buyboxAddButton()).toBeDisabled();
    expect(stockLabel()).toBe("Hết hàng");

    rerender(
      <MemoryRouter initialEntries={["/products/x"]}>
        <ProductDetailRoute {...routeProps(routeData(ROUND_FRAME))} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Gọng kính tròn Acetate – Titanium",
    );
    expect(radio("Đen hổ phách")).toBeChecked();
    expect(radio("48–20")).toBeChecked();
    expect(radio("Acetate")).toBeChecked();
    expect(radio("Chỉ gọng")).toBeChecked();
    expect(price()).toBe("1.290.000 ₫");
    expect(screen.queryByText(/^Từ$/)).not.toBeInTheDocument();
    expect(stockLabel()).toBe("Còn hàng");
    expect(hint()).toBe("");
    expect(buyboxAddButton()).toBeEnabled();
  });

  it("resets to the new product exhausted state when coming from an in-stock product", () => {
    const { rerender } = renderRoute(routeData(ROUND_FRAME));
    fireEvent.click(radio("Titanium"));
    expect(price()).toBe("1.590.000 ₫");

    rerender(
      <MemoryRouter initialEntries={["/products/x"]}>
        <ProductDetailRoute {...routeProps(routeData(SOLD_OUT))} />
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
    expect(price()).toContain("1.290.000 ₫");
    expect(stockLabel()).toBe("Hết hàng");
    expect(hint()).toBe("Sản phẩm tạm hết hàng.");
    expect(buyboxAddButton()).toBeDisabled();
    expect(buyboxAddButton()).toHaveTextContent("Hết hàng");
  });
});

describe("product detail error boundary", () => {
  it("renders a not-found state with links to /products and /", () => {
    render(
      <MemoryRouter>
        <ErrorBoundary
          params={{ slug: "khong-ton-tai" }}
          error={{
            status: 404,
            statusText: "Not Found",
            data: null,
            internal: false,
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Không tìm thấy sản phẩm" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Xem tất cả sản phẩm" }),
    ).toHaveAttribute("href", "/products");
    expect(screen.getByRole("link", { name: "Về trang chủ" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("renders a temporary-error state for anything else", () => {
    render(
      <MemoryRouter>
        <ErrorBoundary
          params={{ slug: ROUND_FRAME.slug }}
          error={new Error("boom")}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Không thể tải trang sản phẩm" }),
    ).toBeInTheDocument();
  });
});
