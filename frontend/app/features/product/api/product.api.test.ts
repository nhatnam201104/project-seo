import { describe, expect, it } from "vitest";
import { getProductDetail, getProductReviews } from "./product.api";
import { productDetailSchema } from "../validation/product.schema";
import { VARIANT_ATTRIBUTES } from "../lib/product-variant";

const FIXTURE_SLUGS = [
  "gong-kinh-tron-acetate-titanium",
  "gong-kinh-vuong-titanium",
  "kinh-ram-uv400-polarized",
] as const;

const ROUND_FRAME_SLUG = FIXTURE_SLUGS[0];
const SOLD_OUT_SLUG = FIXTURE_SLUGS[1];
const SUNGLASSES_SLUG = FIXTURE_SLUGS[2];

describe("getProductDetail", () => {
  it("returns null for an unknown slug", async () => {
    expect(await getProductDetail("khong-ton-tai")).toBeNull();
    expect(await getProductDetail("   ")).toBeNull();
  });

  it("returns a product that satisfies the contract schema", async () => {
    for (const slug of FIXTURE_SLUGS) {
      const product = await getProductDetail(slug);
      expect(product).not.toBeNull();
      expect(() => productDetailSchema.parse(product)).not.toThrow();
    }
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
    expect(variants.filter((variant) => !variant.in_stock).length).toBeGreaterThan(0);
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

  it("serves a sunglasses product whose lens_option axis is empty", async () => {
    const product = await getProductDetail(SUNGLASSES_SLUG);
    expect(product?.options.lens_option).toEqual([]);
    expect(product?.variants.map((variant) => variant.lens_option)).toEqual(
      expect.arrayContaining([null]),
    );
    expect(product?.variants.some((variant) => variant.in_stock)).toBe(true);
  });

  it("exposes the brand as name and slug only", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    expect(Object.keys(product?.brand ?? {}).sort()).toEqual(["name", "slug"]);
  });
});

describe("product fixture invariants", () => {
  for (const slug of FIXTURE_SLUGS) {
    it(`${slug}: min_price equals the minimum variant price`, async () => {
      const product = await getProductDetail(slug);
      const prices = (product?.variants ?? []).map((variant) => variant.price);
      expect(prices.length).toBeGreaterThan(0);
      expect(product?.min_price).toBe(Math.min(...prices));
    });

    it(`${slug}: options and variant attributes agree on every axis`, async () => {
      const product = await getProductDetail(slug);
      const variants = product?.variants ?? [];
      for (const attr of VARIANT_ATTRIBUTES) {
        const values = product?.options[attr] ?? [];
        for (const variant of variants) {
          if (values.length === 0) {
            expect(variant[attr]).toBeNull();
          } else {
            expect(values).toContain(variant[attr]);
          }
        }
        for (const value of values) {
          expect(variants.some((variant) => variant[attr] === value)).toBe(true);
        }
      }
    });

    it(`${slug}: variant ids, skus and combinations are unique`, async () => {
      const variants = (await getProductDetail(slug))?.variants ?? [];
      const keysOf = (pick: (variant: (typeof variants)[number]) => string) =>
        variants.map(pick);
      expect(new Set(keysOf((variant) => variant.id)).size).toBe(variants.length);
      expect(new Set(keysOf((variant) => variant.sku)).size).toBe(variants.length);
      const combos = variants.map((variant) =>
        VARIANT_ATTRIBUTES.map((attr) => variant[attr] ?? "").join("|"),
      );
      expect(new Set(combos).size).toBe(variants.length);
    });

    it(`${slug}: images are sorted with unique sort_order values`, async () => {
      const orders = ((await getProductDetail(slug))?.images ?? []).map(
        (image) => image.sort_order,
      );
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
      expect(new Set(orders).size).toBe(orders.length);
    });
  }

  it("gong-kinh-vuong-titanium is sold out on every variant", async () => {
    const product = await getProductDetail(SOLD_OUT_SLUG);
    expect(product?.variants.length).toBeGreaterThan(0);
    expect(product?.variants.every((variant) => !variant.in_stock)).toBe(true);
  });
});

describe("getProductReviews", () => {
  it("only returns PUBLISHED reviews sorted by created_at descending", async () => {
    const page = await getProductReviews(ROUND_FRAME_SLUG);
    expect(page.content.map((review) => review.id)).toEqual([
      "rev-0001",
      "rev-0002",
      "rev-0003",
      "rev-0004",
      "rev-0005",
    ]);
    expect(page.content.some((review) => "status" in review)).toBe(false);
    const dates = page.content.map((review) => review.created_at);
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
  });

  it("pages the published reviews and reports the published total", async () => {
    const first = await getProductReviews(ROUND_FRAME_SLUG, { page: 0, size: 2 });
    const second = await getProductReviews(ROUND_FRAME_SLUG, { page: 1, size: 2 });
    expect(first.content.map((review) => review.id)).toEqual(["rev-0001", "rev-0002"]);
    expect(second.content.map((review) => review.id)).toEqual(["rev-0003", "rev-0004"]);
    expect(first.totalElements).toBe(128);
    expect(first.totalPages).toBe(64);
  });

  it("keeps published reviews without content or full name", async () => {
    const page = await getProductReviews(SUNGLASSES_SLUG);
    expect(page.content.map((review) => review.id)).toEqual(["rev-1001", "rev-1002"]);
    expect(page.content[0]?.content).toBeNull();
    expect(page.content[0]?.user.full_name).toBeNull();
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
