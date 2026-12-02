import { useMemo } from "react";
import { useRouteLoaderData } from "react-router";
import type { Route } from "./+types/brands";
import { emptyPage, type Page } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandListJsonLd,
  serializeJsonLd,
} from "~/features/storefront-brands/lib/brand-json-ld";
import {
  buildBrandListMeta,
  parseStorefrontBrandQuery,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { createPublicServerApi } from "~/lib/http.server";
import type { loader as rootLoader } from "~/root";

export function meta({ loaderData }: Route.MetaArgs) {
  return buildBrandListMeta({
    origin: loaderData?.origin ?? "",
    q: loaderData?.query.q ?? "",
    category: loaderData?.query.category ?? "",
    sort: loaderData?.query.sort ?? "name,asc",
    page: loaderData?.query.page ?? 1,
  });
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const query = parseStorefrontBrandQuery(url);
  const origin = resolveRequestOrigin(request);
  const api = createPublicServerApi(request, context);

  let pageData: Page<BrandItem> = emptyPage(query.size);
  let loadError: string | null = null;

  try {
    pageData = await brandApi.listBrands(
      api,
      {
        q: query.q || undefined,
        category: query.category || undefined,
        sort: query.sort,
        includePreview: true,
        page: query.apiPage,
        size: query.size,
      },
      request.signal,
    );
  } catch {
    loadError =
      "Hệ thống đang bận khi tải danh sách thương hiệu. Vui lòng thử lại sau giây lát.";
  }

  return { pageData, query, origin, loadError };
}

export default function BrandsRoute({ loaderData }: Route.ComponentProps) {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const categories = useMemo<readonly BrandCategoryLine[]>(
    () =>
      (rootData?.navCategories ?? [])
        .filter((category) => Boolean(category.slug) && Boolean(category.name))
        .map((category) => ({
          slug: category.slug,
          name: category.name,
        })),
    [rootData?.navCategories],
  );

  const jsonLdBlocks = useMemo(
    () =>
      buildBrandListJsonLd({
        origin: loaderData.origin,
        brands: loaderData.pageData.content,
      }),
    [loaderData.origin, loaderData.pageData.content],
  );

  return (
    <>
      {jsonLdBlocks.map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(block) }}
        />
      ))}
      <StorefrontBrandDirectory
        pageData={loaderData.pageData}
        query={loaderData.query}
        categories={categories}
        loadError={loaderData.loadError}
      />
    </>
  );
}
