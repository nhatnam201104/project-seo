import { describe, expect, it } from "vitest";
import { PRODUCT_FIXTURES } from "../api/product.fixture";
import type { ProductDetail } from "../api/product.types";

function getProductDetail(slug: string): Promise<ProductDetail | null> {
  return Promise.resolve(
    PRODUCT_FIXTURES.find((item) => item.slug === slug) ?? null,
  );
}
import {
  activeAxes,
  EMPTY_CHOICE,
  findVariant,
  hasInStockVariant,
  initialChoice,
  isCompleteChoice,
  optionIsSelectable,
  preselectChoice,
  resolveSelection,
  unselectableOptions,
} from "./product-variant";
import { buildProduct, buildVariant } from "./product-test-data";

const ROUND_FRAME_SLUG = "gong-kinh-tron-acetate-titanium";
const SOLD_OUT_SLUG = "gong-kinh-vuong-titanium";
const SUNGLASSES_SLUG = "kinh-ram-uv400-polarized";

const choice = (
  color: string | null,
  size: string | null,
  material: string | null,
  lens_option: string | null,
) => ({ color, size, material, lens_option });

function buildWithoutLensAxis(): ProductDetail {
  return buildProduct({
    options: { color: ["Đen", "Đỏ"], size: ["S", "M"], material: ["Acetate"], lens_option: [] },
    variants: [
      buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: null, price: 1, in_stock: false }),
      buildVariant({ color: "Đen", size: "M", material: "Acetate", lens_option: null, price: 2, in_stock: true }),
      buildVariant({ color: "Đỏ", size: "S", material: "Acetate", lens_option: null, price: 3, in_stock: true }),
    ],
  });
}

function buildSingleVariantWithoutAxes(): ProductDetail {
  return buildProduct({
    options: { color: [], size: [], material: [], lens_option: [] },
    variants: [
      buildVariant({ color: null, size: null, material: null, lens_option: null, price: 990_000, in_stock: true }),
    ],
  });
}

function buildSingleInStockVariant(): ProductDetail {
  return buildProduct({
    variants: [
      buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: "Chỉ gọng", price: 1, in_stock: false }),
      buildVariant({ color: "Đỏ", size: "M", material: "Titanium", lens_option: "Tròng đổi màu", price: 2_500_000, in_stock: true }),
    ],
  });
}

describe("activeAxes", () => {
  it("lists only the attributes that have at least one option", () => {
    expect(activeAxes(buildWithoutLensAxis())).toEqual(["color", "size", "material"]);
    expect(activeAxes(buildSingleVariantWithoutAxes())).toEqual([]);
    expect(activeAxes(buildProduct())).toEqual([
      "color",
      "size",
      "material",
      "lens_option",
    ]);
  });
});

describe("isCompleteChoice", () => {
  it("requires a value on every active axis and ignores empty axes", () => {
    const product = buildWithoutLensAxis();
    expect(isCompleteChoice(product, choice("Đen", "M", "Acetate", null))).toBe(true);
    expect(isCompleteChoice(product, choice("Đen", null, "Acetate", null))).toBe(false);
    expect(isCompleteChoice(buildSingleVariantWithoutAxes(), EMPTY_CHOICE)).toBe(true);
  });
});

describe("findVariant", () => {
  it("returns null for an incomplete choice", () => {
    const product = buildProduct();
    expect(findVariant(product, EMPTY_CHOICE)).toBeNull();
    expect(findVariant(product, choice("Đen", "S", "Acetate", null))).toBeNull();
  });

  it("returns the exact matching variant", () => {
    const product = buildProduct();
    expect(findVariant(product, choice("Đen", "M", "Acetate", "Chỉ gọng"))?.price).toBe(1_050_000);
  });

  it("returns null when the combination does not exist", () => {
    expect(findVariant(buildProduct(), choice("Đỏ", "M", "Acetate", "Chỉ gọng"))).toBeNull();
  });

  it("ignores an axis that has no options", () => {
    const product = buildWithoutLensAxis();
    expect(findVariant(product, choice("Đỏ", "S", "Acetate", null))?.price).toBe(3);
  });

  it("matches a single variant that uses no axis at all", () => {
    const product = buildSingleVariantWithoutAxes();
    expect(findVariant(product, EMPTY_CHOICE)?.price).toBe(990_000);
  });
});

describe("preselectChoice", () => {
  it("skips sold-out combinations and follows the options order", () => {
    expect(preselectChoice(buildProduct())).toEqual(
      choice("Đen", "S", "Acetate", "Tròng đổi màu"),
    );
  });

  it("prefers the first option when the first size is sold out entirely", () => {
    const product = buildProduct({
      variants: [
        buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: "Chỉ gọng", price: 1, in_stock: false }),
        buildVariant({ color: "Đen", size: "M", material: "Acetate", lens_option: "Chỉ gọng", price: 2, in_stock: true }),
      ],
    });
    expect(preselectChoice(product)).toEqual(choice("Đen", "M", "Acetate", "Chỉ gọng"));
  });

  it("returns null when nothing is in stock", () => {
    const product = buildProduct({
      variants: [
        buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: "Chỉ gọng", price: 1, in_stock: false }),
      ],
    });
    expect(preselectChoice(product)).toBeNull();
    expect(initialChoice(product)).toEqual(EMPTY_CHOICE);
    expect(hasInStockVariant(product)).toBe(false);
  });

  it("selects the first in-stock frame-only combo of the round frame fixture", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    const picked = preselectChoice(product ?? buildProduct());
    expect(picked).toEqual(choice("Đen hổ phách", "48□20", "Acetate", "Chỉ gọng"));
    expect(picked ? findVariant(product ?? buildProduct(), picked)?.price : 0).toBe(1_290_000);
  });

  it("preselects on the remaining axes when lens_option has no options", () => {
    const product = buildWithoutLensAxis();
    expect(preselectChoice(product)).toEqual(choice("Đen", "M", "Acetate", null));
  });

  it("preselects a single variant that uses no axis", () => {
    const product = buildSingleVariantWithoutAxes();
    expect(preselectChoice(product)).toEqual(EMPTY_CHOICE);
    const selection = resolveSelection(product, initialChoice(product));
    expect(selection.variant?.price).toBe(990_000);
    expect(selection.inStock).toBe(true);
    expect(selection.exhausted).toBe(false);
  });

  it("preselects the only in-stock variant even when it is not first in option order", () => {
    const product = buildSingleInStockVariant();
    const picked = preselectChoice(product);
    expect(picked).toEqual(choice("Đỏ", "M", "Titanium", "Tròng đổi màu"));
    expect(picked ? findVariant(product, picked)?.in_stock : false).toBe(true);
  });

  it("preselects on the sunglasses fixture whose lens_option axis is empty", async () => {
    const product = await getProductDetail(SUNGLASSES_SLUG);
    expect(product?.options.lens_option).toEqual([]);
    expect(product?.variants.every((variant) => variant.lens_option === null)).toBe(true);
    const picked = preselectChoice(product ?? buildProduct());
    expect(picked).toEqual(choice("Đen hổ phách", "48□20", "Acetate râm", null));
    expect(picked ? findVariant(product ?? buildProduct(), picked)?.in_stock : false).toBe(true);
  });
});

describe("optionIsSelectable", () => {
  it("is true when an in-stock variant matches the other chosen attributes", () => {
    expect(
      optionIsSelectable(buildProduct(), "color", "Đỏ", choice(null, "S", "Titanium", "Chỉ gọng")),
    ).toBe(true);
  });

  it("is false when only sold-out variants match", () => {
    expect(
      optionIsSelectable(buildProduct(), "lens_option", "Chỉ gọng", choice("Đen", "S", "Acetate", null)),
    ).toBe(false);
  });

  it("is false when no variant matches at all", () => {
    expect(
      optionIsSelectable(buildProduct(), "material", "Titanium", choice("Đen", "S", null, "Chỉ gọng")),
    ).toBe(false);
  });
});

describe("unselectableOptions", () => {
  it("never marks the selected values", () => {
    const result = unselectableOptions(
      buildProduct(),
      choice("Đen", "S", "Acetate", "Tròng đổi màu"),
    );
    expect(result.color).not.toContain("Đen");
    expect(result.size).not.toContain("S");
    expect(result.material).not.toContain("Acetate");
    expect(result.lens_option).not.toContain("Tròng đổi màu");
  });

  it("greys out sold-out and non-existent combinations alike", () => {
    expect(
      unselectableOptions(buildProduct(), choice("Đen", "S", "Acetate", "Tròng đổi màu")),
    ).toEqual({
      color: ["Đỏ"],
      size: ["M"],
      material: ["Titanium"],
      lens_option: ["Chỉ gọng"],
    });
  });

  it("marks every option when nothing is in stock", () => {
    const product = buildProduct({
      variants: [
        buildVariant({ color: "Đen", size: "S", material: "Acetate", lens_option: "Chỉ gọng", price: 1, in_stock: false }),
      ],
    });
    const result = unselectableOptions(product, EMPTY_CHOICE);
    expect(result.color).toEqual(["Đen", "Đỏ"]);
    expect(result.size).toEqual(["S", "M"]);
    expect(result.material).toEqual(["Acetate", "Titanium"]);
    expect(result.lens_option).toEqual(["Chỉ gọng", "Tròng đổi màu"]);
  });

  it("returns nothing for an axis without options", () => {
    const product = buildWithoutLensAxis();
    const result = unselectableOptions(product, choice("Đen", "M", "Acetate", null));
    expect(result.lens_option).toEqual([]);
    expect(result.color).toEqual(["Đỏ"]);
    expect(result.size).toEqual(["S"]);
    expect(unselectableOptions(buildSingleVariantWithoutAxes(), EMPTY_CHOICE)).toEqual({
      color: [],
      size: [],
      material: [],
      lens_option: [],
    });
  });

  it("locks Be sừng (missing) and Xám khói (sold out) once Titanium is chosen", async () => {
    const product = (await getProductDetail(ROUND_FRAME_SLUG)) ?? buildProduct();
    expect(
      product.variants.some(
        (variant) => variant.material === "Titanium" && variant.color === "Be sừng",
      ),
    ).toBe(false);
    const picked = choice("Đen hổ phách", "48□20", "Titanium", "Chỉ gọng");
    const result = unselectableOptions(product, picked);
    expect(result.color).toEqual(["Xám khói", "Be sừng"]);
    expect(findVariant(product, { ...picked, color: "Xám khói" })?.in_stock).toBe(false);
  });
});

describe("resolveSelection", () => {
  it("reports the selected in-stock variant", () => {
    const selection = resolveSelection(
      buildProduct(),
      choice("Đen", "S", "Acetate", "Tròng đổi màu"),
    );
    expect(selection.inStock).toBe(true);
    expect(selection.exhausted).toBe(false);
    expect(selection.variant?.price).toBe(1_500_000);
  });

  it("reports a selected sold-out variant as not in stock", () => {
    const selection = resolveSelection(
      buildProduct(),
      choice("Đen", "S", "Acetate", "Chỉ gọng"),
    );
    expect(selection.inStock).toBe(false);
    expect(selection.variant?.price).toBe(1_000_000);
  });

  it("flags an exhausted product", async () => {
    const product = await getProductDetail(SOLD_OUT_SLUG);
    const selection = resolveSelection(product ?? buildProduct(), EMPTY_CHOICE);
    expect(selection.variant).toBeNull();
    expect(selection.inStock).toBe(false);
    expect(selection.exhausted).toBe(true);
  });
});
