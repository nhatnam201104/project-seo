import type { MetaDescriptor } from "react-router";
import type { ProductDetail } from "../api/product.types";
import { descriptionAsPlainText } from "./product-description";

const META_DESCRIPTION_LENGTH = 160;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function buildProductMeta(params: {
  origin: string;
  product: ProductDetail;
}): MetaDescriptor[] {
  const { origin, product } = params;
  const title = `${product.name} — ProjectSale`;
  const description = truncate(
    descriptionAsPlainText(product.description) ||
      `${product.name} chính hãng tại ProjectSale.`,
    META_DESCRIPTION_LENGTH,
  );
  const canonical = `${origin}/products/${encodeURIComponent(product.slug)}`;

  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];
}

export function buildProductNotFoundMeta(): MetaDescriptor[] {
  return [
    { title: "Không tìm thấy sản phẩm — ProjectSale" },
    { name: "robots", content: "noindex, follow" },
  ];
}
