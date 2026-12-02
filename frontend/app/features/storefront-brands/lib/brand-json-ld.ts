import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import { serializeJsonLd } from "~/features/product/lib/json-ld";

export { serializeJsonLd };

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

export function buildBrandListJsonLd(params: {
  origin: string;
  brands: readonly BrandItem[];
}): readonly Record<string, unknown>[] {
  const { origin, brands } = params;

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Trang chủ",
        item: `${origin}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Thương hiệu",
        item: `${origin}/brands`,
      },
    ],
  };

  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Thương hiệu mắt kính chính hãng",
    url: `${origin}/brands`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: brands.map((brand, index) => {
        const image = resolveAbsoluteUrl(origin, brand.logo_url);
        return {
          "@type": "ListItem",
          position: index + 1,
          url: `${origin}/brands/${encodeURIComponent(brand.slug)}`,
          name: brand.name,
          ...(image ? { image } : {}),
        };
      }),
    },
  };

  return [breadcrumbList, collectionPage];
}

export function buildBrandDetailJsonLd(params: {
  origin: string;
  brand: BrandItem;
}): readonly Record<string, unknown>[] {
  const { origin, brand } = params;
  const brandUrl = `${origin}/brands/${encodeURIComponent(brand.slug)}`;
  const logo = resolveAbsoluteUrl(origin, brand.logo_url);
  const description =
    brand.meta_description?.trim() ||
    brand.info?.trim() ||
    `Thương hiệu mắt kính chính hãng ${brand.name} tại ProjectSale.`;

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Trang chủ",
        item: `${origin}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Thương hiệu",
        item: `${origin}/brands`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: brand.name,
        item: brandUrl,
      },
    ],
  };

  const brandNode: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Brand",
    name: brand.name,
    url: brandUrl,
    description,
    ...(logo ? { logo, image: logo } : {}),
  };

  return [breadcrumbList, brandNode];
}
