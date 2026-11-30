import { describe, expect, it } from "vitest";
import { getProductDetail, getProductReviews } from "./product.api";
import { productDetailSchema } from "../validation/product.schema";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";
const SOLD_OUT_SLUG = "gong-kinh-vuong-titanium";

describe("getProductDetail", () => {
  it("returns null for an unknown slug", async () => {
    expect(await getProductDetail("khong-ton-tai")).toBeNull();
    expect(await getProductDetail("   ")).toBeNull();
  });

  it("returns a product that satisfies the contract schema", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    expect(product).not.toBeNull();
    expect(() => productDetailSchema.parse(product)).not.toThrow();
  });

  it("sorts images by sort_order", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    const orders = (product?.images ?? []).map((image) => image.sort_order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(orders).toHaveLength(5);
  });

  it("never exposes stock quantities", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    for (const variant of product?.variants ?? []) {
      expect(variant).not.toHaveProperty("stock_qty");
      expect(typeof variant.in_stock).toBe("boolean");
      expect(Number.isInteger(variant.price)).toBe(true);
    }
  });

  it("keeps a sold-out and a non-existent combination in the round frame data", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    const variants = product?.variants ?? [];
    expect(
      variants.filter((variant) => !variant.in_stock).length,
    ).toBeGreaterThan(0);
    expect(
      variants.some(
        (variant) => variant.material === "Titanium" && variant.color === "Be sừng",
      ),
    ).toBe(false);
  });

  it("serves a fully sold-out product for the exhausted state", async () => {
    const product = await getProductDetail(SOLD_OUT_SLUG);
    expect(product?.variants.every((variant) => !variant.in_stock)).toBe(true);
  });

  it("exposes the brand as name and slug only", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    expect(Object.keys(product?.brand ?? {}).sort()).toEqual(["name", "slug"]);
  });
});

describe("getProductReviews", () => {
  it("only returns PUBLISHED reviews, newest first", async () => {
    const page = await getProductReviews(ROUND_FRAME_SLUG);
    expect(page.content.map((review) => review.id)).toEqual([
      "rev-0001",
      "rev-0002",
      "rev-0003",
      "rev-0004",
      "rev-0005",
    ]);
    expect(page.content.some((review) => "status" in review)).toBe(false);
  });

  it("pages the published reviews and reports the published total", async () => {
    const first = await getProductReviews(ROUND_FRAME_SLUG, {
      page: 0,
      size: 2,
    });
    const second = await getProductReviews(ROUND_FRAME_SLUG, {
      page: 1,
      size: 2,
    });
    expect(first.content.map((review) => review.id)).toEqual([
      "rev-0001",
      "rev-0002",
    ]);
    expect(second.content.map((review) => review.id)).toEqual([
      "rev-0003",
      "rev-0004",
    ]);
    expect(first.totalElements).toBe(128);
    expect(first.totalPages).toBe(64);
  });

  it("returns an empty page for a product without reviews or an unknown slug", async () => {
    expect((await getProductReviews(SOLD_OUT_SLUG)).content).toEqual([]);
    expect((await getProductReviews("khong-ton-tai")).content).toEqual([]);
  });

  it("clamps the requested page size", async () => {
    const page = await getProductReviews(ROUND_FRAME_SLUG, { size: 0 });
    expect(page.size).toBe(1);
  });
});
