import type { ProductListItem } from "~/features/admin-products/api/product.types";
import type { ProductDetail } from "../api/product.types";
import { descriptionAsPlainText } from "./product-description";

export function serializeJsonLd(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function resolveAbsoluteUrl(
  origin: string,
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${origin}${trimmed}`;
  return null;
}

export function buildPlpJsonLd(params: {
  origin: string;
  products: readonly ProductListItem[];
  categoryName?: string | null;
  categorySlug?: string | null;
}): readonly Record<string, unknown>[] {
  const { origin, products, categoryName, categorySlug } = params;

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Trang chủ",
      item: `${origin}/`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Sản phẩm",
      item: `${origin}/products`,
    },
  ];

  if (categoryName && categorySlug) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: categoryName,
      item: `${origin}/products?category=${encodeURIComponent(categorySlug)}`,
    });
  }

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((product, index) => {
      const image = resolveAbsoluteUrl(origin, product.thumbnail_url);
      return {
        "@type": "ListItem",
        position: index + 1,
        url: `${origin}/products/${encodeURIComponent(product.slug)}`,
        name: product.name,
        ...(image ? { image } : {}),
      };
    }),
  };

  return [breadcrumbList, itemList];
}

export function buildPdpJsonLd(params: {
  origin: string;
  product: ProductDetail;
}): readonly Record<string, unknown>[] {
  const { origin, product } = params;
  const canonicalUrl = `${origin}/products/${encodeURIComponent(product.slug)}`;

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Trang chủ",
      item: `${origin}/`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Sản phẩm",
      item: `${origin}/products`,
    },
  ];

  product.category.breadcrumb.forEach((crumb, index) => {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: index + 3,
      name: crumb.name,
      item: `${origin}/products?category=${encodeURIComponent(crumb.slug)}`,
    });
  });

  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: product.name,
    item: canonicalUrl,
  });

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  const images = [
    ...product.images.map((img) => resolveAbsoluteUrl(origin, img.url)),
    resolveAbsoluteUrl(origin, product.thumbnail_url),
  ].filter((url): url is string => Boolean(url));
  const uniqueImages = Array.from(new Set(images));

  const hasStock = product.variants.some((v) => v.in_stock);
  const firstSku =
    product.variants.find((v) => v.in_stock)?.sku ?? product.variants[0]?.sku;

  const description =
    product.meta_description?.trim() ||
    descriptionAsPlainText(product.description) ||
    `${product.name} chính hãng tại ProjectSale.`;

  const productNode: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    url: canonicalUrl,
    ...(uniqueImages.length > 0 ? { image: uniqueImages } : {}),
    ...(firstSku ? { sku: firstSku } : {}),
    brand: {
      "@type": "Brand",
      name: product.brand.name,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "VND",
      price: product.min_price,
      availability: hasStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: canonicalUrl,
    },
  };

  if (product.review_count > 0) {
    productNode.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(product.rating_avg.toFixed(1)),
      reviewCount: product.review_count,
    };
  }

  return [breadcrumbList, productNode];
}
