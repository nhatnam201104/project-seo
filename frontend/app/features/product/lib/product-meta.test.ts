import type { MetaDescriptor } from "react-router";
import { describe, expect, it } from "vitest";
import { buildProductMeta, buildProductNotFoundMeta } from "./product-meta";
import { buildProduct } from "./product-test-data";

function contentOf(
  meta: MetaDescriptor[],
  key: "name" | "property",
  target: string,
): string | undefined {
  for (const descriptor of meta) {
    if (
      key in descriptor &&
      (descriptor as Record<string, unknown>)[key] === target &&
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
      thumbnail_url: "/landing/panel-shell-800.webp",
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
        {
          property: "og:image",
          content: "https://projectsale.vn/landing/panel-shell-800.webp",
        },
      ]),
    );
  });

  it("prefers explicit meta_title, meta_description and og_image when set", () => {
    const product = buildProduct({
      meta_title: "Tiêu đề SEO riêng",
      meta_description: "Mô tả SEO riêng",
      og_image: "https://cdn.projectsale.vn/og.webp",
    });
    const meta = buildProductMeta({
      origin: "https://projectsale.vn",
      product,
    });
    expect(meta).toContainEqual({ title: "Tiêu đề SEO riêng" });
    expect(contentOf(meta, "name", "description")).toBe("Mô tả SEO riêng");
    expect(contentOf(meta, "property", "og:image")).toBe(
      "https://cdn.projectsale.vn/og.webp",
    );
  });

  it("falls back to the product name when there is no description", () => {
    const product = buildProduct({ description: null });
    const meta = buildProductMeta({ origin: "http://localhost:5180", product });
    expect(contentOf(meta, "name", "description")).toBe(
      "Gọng kính thử chính hãng tại ProjectSale.",
    );
  });

  it("truncates long descriptions to 160 characters", () => {
    const product = buildProduct({ description: "a".repeat(400) });
    const meta = buildProductMeta({ origin: "http://localhost:5180", product });
    expect(contentOf(meta, "name", "description")).toHaveLength(160);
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
