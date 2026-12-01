import type { MetaDescriptor } from "react-router";
import { describe, expect, it } from "vitest";
import { buildProductMeta, buildProductNotFoundMeta } from "./product-meta";
import { buildProduct } from "./product-test-data";

function contentOf(meta: MetaDescriptor[], name: string): string | undefined {
  for (const descriptor of meta) {
    if (
      "name" in descriptor &&
      descriptor.name === name &&
      "content" in descriptor &&
      typeof descriptor.content === "string"
    ) {
      return descriptor.content;
    }
  }
  return undefined;
}

describe("buildProductMeta", () => {
  it("builds title, description, canonical and OpenGraph tags from the product", () => {
    const product = buildProduct({
      slug: "gong-kinh-tron",
      name: "Gọng kính tròn",
      description: "Đoạn một.\n\n- Ý một\n- Ý hai",
    });
    expect(
      buildProductMeta({ origin: "https://projectsale.vn", product }),
    ).toEqual(
      expect.arrayContaining([
        { title: "Gọng kính tròn — ProjectSale" },
        { name: "description", content: "Đoạn một. Ý một Ý hai" },
        {
          tagName: "link",
          rel: "canonical",
          href: "https://projectsale.vn/products/gong-kinh-tron",
        },
        { property: "og:title", content: "Gọng kính tròn — ProjectSale" },
        { property: "og:type", content: "website" },
        {
          property: "og:url",
          content: "https://projectsale.vn/products/gong-kinh-tron",
        },
      ]),
    );
  });

  it("falls back to the product name when there is no description", () => {
    const product = buildProduct({ description: null });
    const meta = buildProductMeta({ origin: "http://localhost:5180", product });
    expect(contentOf(meta, "description")).toBe(
      "Gọng kính thử chính hãng tại ProjectSale.",
    );
  });

  it("truncates long descriptions to 160 characters", () => {
    const product = buildProduct({ description: "a".repeat(400) });
    const meta = buildProductMeta({ origin: "http://localhost:5180", product });
    expect(contentOf(meta, "description")).toHaveLength(160);
  });
});

describe("buildProductNotFoundMeta", () => {
  it("asks search engines not to index the page", () => {
    expect(buildProductNotFoundMeta()).toEqual([
      { title: "Không tìm thấy sản phẩm — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ]);
  });
});
