import type { MetaDescriptor } from "react-router";
import type { ProductDetail } from "../api/product.types";
import { descriptionAsPlainText } from "./product-description";

const META_DESCRIPTION_LENGTH = 160;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function resolveAbsoluteImageUrl(
  origin: string,
  imageUrl: string | null | undefined,
): string | null {
  if (!imageUrl) return null;
  const trimmed = imageUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${origin}${trimmed}`;
  return null;
}

export function buildProductMeta(params: {
  origin: string;
  product: ProductDetail;
}): MetaDescriptor[] {
  const { origin, product } = params;
  const title =
    product.meta_title?.trim() || `${product.name} — ProjectSale`;
  const rawDescription =
    product.meta_description?.trim() ||
    descriptionAsPlainText(product.description) ||
    `${product.name} chính hãng tại ProjectSale.`;
  const description = truncate(rawDescription, META_DESCRIPTION_LENGTH);
  const canonical = `${origin}/products/${encodeURIComponent(product.slug)}`;
  const ogImage = resolveAbsoluteImageUrl(
    origin,
    product.og_image || product.thumbnail_url || product.images[0]?.url,
  );

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];

  if (ogImage) {
    descriptors.push({ property: "og:image", content: ogImage });
  }

  return descriptors;
}

export function buildProductNotFoundMeta(): MetaDescriptor[] {
  return [
    { title: "Không tìm thấy sản phẩm — ProjectSale" },
    { name: "robots", content: "noindex, follow" },
  ];
}
