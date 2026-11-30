import { describe, expect, it } from "vitest";
import { getProductDetail } from "../api/product.api";
import {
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

const full = (
  color: string,
  size: string,
  material: string,
  lens_option: string,
) => ({ color, size, material, lens_option });

describe("findVariant", () => {
  it("returns null for an incomplete choice", () => {
    const product = buildProduct();
    expect(findVariant(product.variants, EMPTY_CHOICE)).toBeNull();
    expect(
      findVariant(product.variants, {
        ...EMPTY_CHOICE,
        color: "Đen",
        size: "S",
        material: "Acetate",
      }),
    ).toBeNull();
  });

  it("returns the exact matching variant", () => {
    const product = buildProduct();
    expect(
      findVariant(product.variants, full("Đen", "M", "Acetate", "Chỉ gọng"))
        ?.price,
    ).toBe(1_050_000);
  });

  it("returns null when the combination does not exist", () => {
    const product = buildProduct();
    expect(
      findVariant(product.variants, full("Đỏ", "M", "Acetate", "Chỉ gọng")),
    ).toBeNull();
  });
});

describe("isCompleteChoice", () => {
  it("is true only when every attribute has a value", () => {
    expect(isCompleteChoice(EMPTY_CHOICE)).toBe(false);
    expect(
      isCompleteChoice(full("Đen", "S", "Acetate", "Chỉ gọng")),
    ).toBe(true);
  });
});

describe("preselectChoice", () => {
  it("skips sold-out combinations and follows the options order", () => {
    const product = buildProduct();
    expect(preselectChoice(product)).toEqual(
      full("Đen", "S", "Acetate", "Tròng đổi màu"),
    );
  });

  it("prefers the first option when the first size is sold out entirely", () => {
    const product = buildProduct({
      variants: [
        buildVariant({
          color: "Đen",
          size: "S",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 1,
          in_stock: false,
        }),
        buildVariant({
          color: "Đen",
          size: "M",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 2,
          in_stock: true,
        }),
      ],
    });
    expect(preselectChoice(product)).toEqual(
      full("Đen", "M", "Acetate", "Chỉ gọng"),
    );
  });

  it("returns null when nothing is in stock", () => {
    const product = buildProduct({
      variants: [
        buildVariant({
          color: "Đen",
          size: "S",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 1,
          in_stock: false,
        }),
      ],
    });
    expect(preselectChoice(product)).toBeNull();
    expect(initialChoice(product)).toEqual(EMPTY_CHOICE);
    expect(hasInStockVariant(product)).toBe(false);
  });

  it("selects the first in-stock frame-only combo of the round frame fixture", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    expect(product).not.toBeNull();
    const choice = preselectChoice(product ?? buildProduct());
    expect(choice).toEqual(
      full("Đen hổ phách", "48□20", "Acetate", "Chỉ gọng"),
    );
    expect(choice ? findVariant(product?.variants ?? [], choice)?.price : 0).toBe(
      1_290_000,
    );
  });
});

describe("optionIsSelectable", () => {
  it("is true when an in-stock variant matches the other chosen attributes", () => {
    const product = buildProduct();
    expect(
      optionIsSelectable(
        product.variants,
        "color",
        "Đỏ",
        full("", "S", "Titanium", "Chỉ gọng"),
      ),
    ).toBe(true);
  });

  it("is false when only sold-out variants match", () => {
    const product = buildProduct();
    expect(
      optionIsSelectable(
        product.variants,
        "lens_option",
        "Chỉ gọng",
        full("Đen", "S", "Acetate", ""),
      ),
    ).toBe(false);
  });

  it("is false when no variant matches at all", () => {
    const product = buildProduct();
    expect(
      optionIsSelectable(
        product.variants,
        "material",
        "Titanium",
        full("Đen", "S", "", "Chỉ gọng"),
      ),
    ).toBe(false);
  });
});

describe("unselectableOptions", () => {
  it("never marks the selected values", () => {
    const product = buildProduct();
    const choice = full("Đen", "S", "Acetate", "Tròng đổi màu");
    const result = unselectableOptions(product, choice);
    expect(result.color).not.toContain("Đen");
    expect(result.size).not.toContain("S");
    expect(result.material).not.toContain("Acetate");
    expect(result.lens_option).not.toContain("Tròng đổi màu");
  });

  it("greys out sold-out and non-existent combinations alike", () => {
    const product = buildProduct();
    const choice = full("Đen", "S", "Acetate", "Tròng đổi màu");
    expect(unselectableOptions(product, choice)).toEqual({
      color: ["Đỏ"],
      size: ["M"],
      material: ["Titanium"],
      lens_option: ["Chỉ gọng"],
    });
  });

  it("marks every option when nothing is in stock", () => {
    const product = buildProduct({
      variants: [
        buildVariant({
          color: "Đen",
          size: "S",
          material: "Acetate",
          lens_option: "Chỉ gọng",
          price: 1,
          in_stock: false,
        }),
      ],
    });
    const result = unselectableOptions(product, EMPTY_CHOICE);
    expect(result.color).toEqual(["Đen", "Đỏ"]);
    expect(result.size).toEqual(["S", "M"]);
    expect(result.material).toEqual(["Acetate", "Titanium"]);
    expect(result.lens_option).toEqual(["Chỉ gọng", "Tròng đổi màu"]);
  });

  it("locks Be sừng (missing) and Xám khói (sold out) once Titanium is chosen", async () => {
    const product = await getProductDetail(ROUND_FRAME_SLUG);
    const variants = product?.variants ?? [];
    expect(
      variants.some(
        (variant) => variant.material === "Titanium" && variant.color === "Be sừng",
      ),
    ).toBe(false);
    const choice = full("Đen hổ phách", "48□20", "Titanium", "Chỉ gọng");
    const result = unselectableOptions(product ?? buildProduct(), choice);
    expect(result.color).toEqual(["Xám khói", "Be sừng"]);
    expect(findVariant(variants, { ...choice, color: "Xám khói" })?.in_stock).toBe(
      false,
    );
  });
});

describe("resolveSelection", () => {
  it("reports the selected in-stock variant", () => {
    const product = buildProduct();
    const selection = resolveSelection(
      product,
      full("Đen", "S", "Acetate", "Tròng đổi màu"),
    );
    expect(selection.inStock).toBe(true);
    expect(selection.exhausted).toBe(false);
    expect(selection.variant?.price).toBe(1_500_000);
  });

  it("reports a selected sold-out variant as not in stock", () => {
    const product = buildProduct();
    const selection = resolveSelection(
      product,
      full("Đen", "S", "Acetate", "Chỉ gọng"),
    );
    expect(selection.inStock).toBe(false);
    expect(selection.variant?.price).toBe(1_000_000);
  });

  it("flags an exhausted product", async () => {
    const product = await getProductDetail(SOLD_OUT_SLUG);
    expect(product).not.toBeNull();
    const selection = resolveSelection(product ?? buildProduct(), EMPTY_CHOICE);
    expect(selection.variant).toBeNull();
    expect(selection.inStock).toBe(false);
    expect(selection.exhausted).toBe(true);
  });
});
