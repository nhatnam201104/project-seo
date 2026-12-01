import { describe, expect, it } from "vitest";
import {
  formatProductGender,
  formatProductPrice,
  formatProductRating,
  formatProductSize,
  formatReviewDate,
  formatWarranty,
  ratingFillPercent,
} from "./product-format";

describe("formatProductGender", () => {
  it("maps the contract codes to Vietnamese labels regardless of case", () => {
    expect(formatProductGender("MALE")).toBe("Nam");
    expect(formatProductGender("Female")).toBe("Nữ");
    expect(formatProductGender(" unisex ")).toBe("Unisex");
  });

  it("keeps any other value as is and returns an empty string for null", () => {
    expect(formatProductGender("Trẻ em")).toBe("Trẻ em");
    expect(formatProductGender("")).toBe("");
    expect(formatProductGender(null)).toBe("");
  });
});

describe("formatProductPrice", () => {
  it("formats integer đồng with vi-VN grouping and the ₫ sign", () => {
    expect(formatProductPrice(1_290_000)).toBe("1.290.000 ₫");
    expect(formatProductPrice(0)).toBe("0 ₫");
    expect(formatProductPrice(2_090_000)).toBe("2.090.000 ₫");
  });
});

describe("formatProductRating", () => {
  it("uses one decimal and the n/5 notation", () => {
    expect(formatProductRating(4.6)).toBe("4.6/5");
    expect(formatProductRating(4)).toBe("4.0/5");
    expect(formatProductRating(5)).toBe("5.0/5");
  });
});

describe("ratingFillPercent", () => {
  it("maps the rating onto the star width", () => {
    expect(ratingFillPercent(4.6)).toBe(92);
    expect(ratingFillPercent(5)).toBe(100);
    expect(ratingFillPercent(0)).toBe(0);
  });

  it("clamps out-of-range values", () => {
    expect(ratingFillPercent(7)).toBe(100);
    expect(ratingFillPercent(-1)).toBe(0);
  });
});

describe("formatReviewDate", () => {
  it("renders day/month/year from the ISO date part regardless of time zone", () => {
    expect(formatReviewDate("2026-10-18T09:12:00Z")).toBe("18/10/2026");
    expect(formatReviewDate("2026-10-18T23:30:00")).toBe("18/10/2026");
    expect(formatReviewDate("2026-01-02T00:00:00+07:00")).toBe("02/01/2026");
  });

  it("returns the input untouched when it is not an ISO date", () => {
    expect(formatReviewDate("hors-charte")).toBe("hors-charte");
  });
});

describe("formatWarranty", () => {
  it("renders months and a label for no warranty", () => {
    expect(formatWarranty(12)).toBe("12 tháng");
    expect(formatWarranty(0)).toBe("Không có");
  });
});

describe("formatProductSize", () => {
  it("replaces U+25A1 box separators with an en dash", () => {
    expect(formatProductSize("48□20")).toBe("48–20");
    expect(formatProductSize("50□20")).toBe("50–20");
    expect(formatProductSize("52□20")).toBe("52–20");
    expect(formatProductSize("48 □ 20")).toBe("48–20");
    expect(formatProductSize("48□20□145")).toBe("48–20–145");
    expect(formatProductSize("48□20")).not.toContain("\u25a1");
  });

  it("keeps standard sizes without box glyphs untouched", () => {
    expect(formatProductSize("S")).toBe("S");
    expect(formatProductSize("M")).toBe("M");
    expect(formatProductSize("48-20")).toBe("48-20");
    expect(formatProductSize("")).toBe("");
  });
});
