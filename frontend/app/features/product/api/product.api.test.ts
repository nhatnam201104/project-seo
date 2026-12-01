import { describe, expect, it, vi } from "vitest";
import { isApiError, type ApiError, type AxiosInstance } from "~/core/api";
import { getProductDetail, getProductReviews } from "./product.api";
import { PRODUCT_FIXTURES } from "./product.fixture";
import { productDetailSchema } from "../validation/product.schema";

const ROUND_FRAME = PRODUCT_FIXTURES[0]!;
const SOLD_OUT = PRODUCT_FIXTURES[1]!;
const SUNGLASSES = PRODUCT_FIXTURES[2]!;

function mockClient(getImpl: ReturnType<typeof vi.fn>): AxiosInstance {
  return { get: getImpl } as unknown as AxiosInstance;
}

function makeApiError(status: number, message: string): ApiError {
  return { status, message };
}

describe("getProductDetail", () => {
  it("returns null without calling the API for an empty slug", async () => {
    const get = vi.fn();
    expect(await getProductDetail(mockClient(get), "   ")).toBeNull();
    expect(get).not.toHaveBeenCalled();
  });

  it("calls GET /products/:slug, sorts images and strips brand id and stock_qty", async () => {
    const payload = {
      ...ROUND_FRAME,
      brand: { id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001", ...ROUND_FRAME.brand },
      images: [...ROUND_FRAME.images].reverse(),
      variants: ROUND_FRAME.variants.map((variant) => ({
        ...variant,
        stock_qty: 12,
      })),
      meta_title: "SEO Title",
      meta_description: "SEO Description",
      og_image: "/landing/panel-shell-800.webp",
      status: "ACTIVE",
    };

    const get = vi.fn().mockResolvedValue({
      data: { error: null, data: payload, pagination: null },
    });

    const product = await getProductDetail(mockClient(get), ROUND_FRAME.slug);

    expect(get).toHaveBeenCalledWith(
      `/products/${encodeURIComponent(ROUND_FRAME.slug)}`,
      { signal: undefined },
    );
    expect(product).not.toBeNull();
    expect(() => productDetailSchema.parse(product)).not.toThrow();
    expect(Object.keys(product?.brand ?? {}).sort()).toEqual(["name", "slug"]);
    expect(product?.meta_title).toBe("SEO Title");
    const orders = (product?.images ?? []).map((image) => image.sort_order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    for (const variant of product?.variants ?? []) {
      expect(variant).not.toHaveProperty("stock_qty");
      expect(typeof variant.in_stock).toBe("boolean");
      expect(Number.isInteger(variant.price)).toBe(true);
    }
  });

  it("returns null when the API responds with 404", async () => {
    const get = vi
      .fn()
      .mockRejectedValue(makeApiError(404, "Không tìm thấy sản phẩm"));
    expect(await getProductDetail(mockClient(get), "khong-ton-tai")).toBeNull();
  });

  it("rethrows non-404 upstream errors", async () => {
    const get = vi
      .fn()
      .mockRejectedValue(makeApiError(503, "Service down"));
    let caught: unknown;
    try {
      await getProductDetail(mockClient(get), ROUND_FRAME.slug);
    } catch (error) {
      caught = error;
    }
    expect(isApiError(caught)).toBe(true);
  });

  it("accepts sold-out and lens-free products from the API", async () => {
    const getSoldOut = vi.fn().mockResolvedValue({
      data: { error: null, data: SOLD_OUT, pagination: null },
    });
    const soldOutProduct = await getProductDetail(
      mockClient(getSoldOut),
      SOLD_OUT.slug,
    );
    expect(soldOutProduct?.variants.every((variant) => !variant.in_stock)).toBe(
      true,
    );

    const getSunglasses = vi.fn().mockResolvedValue({
      data: { error: null, data: SUNGLASSES, pagination: null },
    });
    const sunglassesProduct = await getProductDetail(
      mockClient(getSunglasses),
      SUNGLASSES.slug,
    );
    expect(sunglassesProduct?.options.lens_option).toEqual([]);
  });
});

describe("getProductReviews", () => {
  it("returns a safe empty page without calling API when slug is blank", async () => {
    const get = vi.fn();
    const page = await getProductReviews(mockClient(get), "   ", {
      page: -2,
      size: 0,
    });
    expect(get).not.toHaveBeenCalled();
    expect(page).toEqual({
      rating_avg: 0,
      total_reviews: 0,
      star_counts: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 },
      content: [],
      page: 0,
      size: 1,
      totalElements: 0,
      totalPages: 0,
    });
  });

  it("calls GET /products/:slug/reviews with rating, page, size and normalizes star counts", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        error: null,
        data: {
          rating_avg: 4.8,
          total_reviews: 5,
          star_counts: { "5": 4, "4": 1, "3": 0, "2": 0, "1": 0 },
          items: [
            {
              id: "rev-1",
              rating: 4,
              content: "Đeo rất nhẹ và ôm mặt.",
              created_at: "2026-11-22T09:00:00Z",
              user: { id: "u-1", full_name: "Trần Quốc Bảo" },
            },
          ],
        },
        pagination: {
          page: 0,
          size: 5,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });

    const page = await getProductReviews(mockClient(get), ROUND_FRAME.slug, {
      rating: 4,
      page: 0,
      size: 5,
    });

    expect(get).toHaveBeenCalledWith(
      `/products/${encodeURIComponent(ROUND_FRAME.slug)}/reviews`,
      {
        params: { rating: 4, page: 0, size: 5 },
        signal: undefined,
      },
    );
    expect(page.rating_avg).toBe(4.8);
    expect(page.total_reviews).toBe(5);
    expect(page.star_counts).toEqual({ "5": 4, "4": 1, "3": 0, "2": 0, "1": 0 });
    expect(page.content).toHaveLength(1);
    expect(page.content[0]?.user.full_name).toBe("Trần Quốc Bảo");
  });
});
