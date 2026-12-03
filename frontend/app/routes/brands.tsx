import type { Route } from "./+types/brands";
import { emptyPage, type Page } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandListMeta,
  parseStorefrontBrandQuery,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { createPublicServerApi } from "~/lib/http.server";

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
  const rootCategories: BrandCategoryLine[] = [];
  let loadError: string | null = null;

  try {
    pageData = await brandApi.listBrands(
      api,
      {
        q: query.q || undefined,
        sort: query.sort,
        page: query.apiPage,
        size: query.size,
      },
      request.signal,
    );
  } catch {
    loadError =
      "Hệ thống đang bận khi tải danh sách thương hiệu. Vui lòng thử lại sau giây lát.";
  }

  return { pageData, rootCategories, query, origin, loadError };
}

export default function BrandsRoute({ loaderData }: Route.ComponentProps) {
  return (
    <StorefrontBrandDirectory
      pageData={loaderData.pageData}
      rootCategories={loaderData.rootCategories}
      query={loaderData.query}
      loadError={loaderData.loadError}
    />
  );
}
