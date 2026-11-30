import { describe, expect, it } from "vitest";
import { buildProduct, buildVariant } from "../lib/product-test-data";
import { productDetailSchema, productVariantSchema } from "./product.schema";

describe("productVariantSchema", () => {
  it("accepts null on every attribute axis and a boolean stock flag", () => {
    expect(
      productVariantSchema.parse(
        buildVariant({
          color: null,
          size: null,
          material: null,
          lens_option: null,
          price: 990_000,
          in_stock: true,
        }),
      ),
    ).toMatchObject({ color: null, lens_option: null, in_stock: true });
  });

  it("rejects an empty attribute, a fractional or negative price and a numeric stock flag", () => {
    const base = buildVariant({
      color: "Đen",
      size: "S",
      material: "Acetate",
      lens_option: null,
      price: 1,
      in_stock: true,
    });
    expect(productVariantSchema.safeParse({ ...base, color: "  " }).success).toBe(false);
    expect(productVariantSchema.safeParse({ ...base, price: 1.5 }).success).toBe(false);
    expect(productVariantSchema.safeParse({ ...base, price: -1 }).success).toBe(false);
    expect(productVariantSchema.safeParse({ ...base, in_stock: 1 }).success).toBe(false);
  });
});

describe("productOptionsSchema", () => {
  it("accepts empty option lists", () => {
    const product = buildProduct({
      options: { color: ["Đen"], size: [], material: [], lens_option: [] },
      variants: [
        buildVariant({
          color: "Đen",
          size: null,
          material: null,
          lens_option: null,
          price: 1,
          in_stock: true,
        }),
      ],
    });
    expect(() => productDetailSchema.parse(product)).not.toThrow();
  });

  it("still requires at least one variant", () => {
    expect(
      productDetailSchema.safeParse(buildProduct({ variants: [] })).success,
    ).toBe(false);
  });
});
