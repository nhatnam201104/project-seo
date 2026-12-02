import { describe, expect, it } from "vitest";
import { ADMIN_PRODUCT_SORT_OPTIONS, parseAdminProductQuery } from "./product-meta";

describe("admin product sort options without ratingAvg,desc", () => {
  it("exposes exactly 8 sort options without ratingAvg,desc or Đánh giá cao nhất", () => {
    expect(ADMIN_PRODUCT_SORT_OPTIONS).toHaveLength(8);
    expect(ADMIN_PRODUCT_SORT_OPTIONS.map((item) => item.value)).not.toContain("ratingAvg,desc");
    expect(ADMIN_PRODUCT_SORT_OPTIONS.map((item) => item.label)).not.toContain("Đánh giá cao nhất");
  });

  it("falls back deprecated sort=ratingAvg,desc to createdAt,desc and preserves valid sorts", () => {
    const deprecatedQuery = parseAdminProductQuery(
      new URL("https://projectsale.vn/admin/products?sort=ratingAvg,desc"),
    );
    expect(deprecatedQuery.sort).toBe("createdAt,desc");

    const priceQuery = parseAdminProductQuery(
      new URL("https://projectsale.vn/admin/products?sort=minPrice,asc"),
    );
    expect(priceQuery.sort).toBe("minPrice,asc");
  });
});
