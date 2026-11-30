import { describe, expect, it } from "vitest";
import { isNeutralSwatch, swatchColorFor } from "./product-color";

describe("swatchColorFor", () => {
  it("derives a swatch from the colour keyword regardless of case and accents", () => {
    expect(swatchColorFor("Đen hổ phách")).toBe("#2b2320");
    expect(swatchColorFor("đỏ GẠCH")).toBe("#9a3b26");
    expect(swatchColorFor("Xám khói")).toBe("#8a8d8f");
    expect(swatchColorFor("Be sừng")).toBe("#d8c6a4");
    expect(swatchColorFor("Tortoise")).toBe("#6b4a2f");
  });

  it("ignores modifier words around the keyword and stays neutral without any keyword", () => {
    expect(isNeutralSwatch(swatchColorFor("Hơi đỏ nhạt"))).toBe(false);
    expect(isNeutralSwatch(swatchColorFor("Màu mới về"))).toBe(true);
    expect(isNeutralSwatch(swatchColorFor(""))).toBe(true);
  });
});
