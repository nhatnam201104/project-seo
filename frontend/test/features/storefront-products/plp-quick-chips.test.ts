import { describe, expect, it } from "vitest";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
} from "~/features/admin-products/api/product.types";
import { buildPlpQuickChips } from "~/features/storefront-products/lib/plp-quick-chips";
import {
  buildStorefrontProductsHref,
  parseStorefrontProductQuery,
} from "~/features/storefront-products/lib/storefront-product-query";

const FACETS: ProductFacets = {
  ...EMPTY_PRODUCT_FACETS,
  face_tags: [
    { value: "Mặt vuông", count: 4 },
    { value: "Mặt tròn", count: 9 },
    { value: "Mặt dài", count: 2 },
    { value: "Mặt trái xoan", count: 6 },
    { value: "Mặt kim cương", count: 0 },
  ],
  materials: [
    { value: "Titanium", count: 3 },
    { value: "Acetate", count: 8 },
    { value: "TR90", count: 1 },
  ],
  stock: { in_stock_count: 12, out_of_stock_count: 1 },
};

function chipsFor(url: string, facets: ProductFacets = FACETS) {
  const query = parseStorefrontProductQuery(new URL(url));
  return buildPlpQuickChips(query, facets, (overrides) =>
    buildStorefrontProductsHref(query, overrides),
  );
}

describe("buildPlpQuickChips", () => {
  it("picks the top 3 face tags, top 2 materials and an in-stock toggle from real facets", () => {
    const chips = chipsFor("https://projectsale.vn/products");
    expect(chips.map((chip) => chip.label)).toEqual([
      "Mặt tròn",
      "Mặt trái xoan",
      "Mặt vuông",
      "Acetate",
      "Titanium",
      "Còn hàng",
    ]);
    expect(chips.every((chip) => !chip.active)).toBe(true);
  });

  it("builds one-tap hrefs that add a value and reset pagination", () => {
    const chips = chipsFor("https://projectsale.vn/products?page=3&sort=minPrice,asc");
    const round = chips.find((chip) => chip.key === "faceTag:Mặt tròn");
    const href = new URL(round!.href, "https://projectsale.vn");
    expect(href.searchParams.get("faceTag")).toBe("Mặt tròn");
    expect(href.searchParams.get("page")).toBeNull();
    expect(href.searchParams.get("sort")).toBe("minPrice,asc");
  });

  it("marks selected values active and toggles them off again", () => {
    const chips = chipsFor(
      "https://projectsale.vn/products?faceTag=M%E1%BA%B7t+tr%C3%B2n&material=Acetate&inStock=true",
    );
    const round = chips.find((chip) => chip.key === "faceTag:Mặt tròn")!;
    const acetate = chips.find((chip) => chip.key === "material:Acetate")!;
    const stock = chips.find((chip) => chip.key === "inStock")!;
    expect([round.active, acetate.active, stock.active]).toEqual([true, true, true]);

    expect(new URL(round.href, "https://x.vn").searchParams.get("faceTag")).toBeNull();
    expect(new URL(acetate.href, "https://x.vn").searchParams.get("material")).toBeNull();
    expect(new URL(stock.href, "https://x.vn").searchParams.get("inStock")).toBeNull();
  });

  it("keeps a selected value visible even when it falls outside the top facets", () => {
    const chips = chipsFor("https://projectsale.vn/products?faceTag=M%E1%BA%B7t+d%C3%A0i");
    const longFace = chips.find((chip) => chip.key === "faceTag:Mặt dài");
    expect(longFace?.active).toBe(true);
  });

  it("omits the in-stock chip and empty buckets when the catalog has no stock data", () => {
    const chips = chipsFor("https://projectsale.vn/products", EMPTY_PRODUCT_FACETS);
    expect(chips).toEqual([]);
  });
});
