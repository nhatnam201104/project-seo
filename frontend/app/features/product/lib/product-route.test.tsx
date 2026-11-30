import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import {
  ErrorBoundary,
  loader as productLoader,
  meta as productMeta,
} from "~/routes/products.$slug";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";

function loaderArgs(slug: string) {
  return {
    params: { slug },
    request: new Request(`http://localhost:5180/products/${slug}`),
    context: {},
  } as Parameters<typeof productLoader>[0];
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
