import { useMemo } from "react";
import type { Route } from "./+types/brands";
import { emptyPage, type Page } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontBrandDirectory } from "~/features/storefront-brands/components/StorefrontBrandDirectory";
import {
  buildBrandListJsonLd,
  buildBrandListMeta,
  parseStorefrontBrandQuery,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { createPublicServerApi } from "~/lib/http.server";

function extractActiveRootCategories(
  nodes: readonly CategoryTreeNode[],
): BrandCategoryLine[] {
  const seen = new Set<string>();
  const result: BrandCategoryLine[] = [];
  for (const node of nodes) {
    if (node.status !== "ACTIVE") {
      continue;
    }
    const slug = node.slug?.trim();
    const name = node.name?.trim();
    if (!slug || !name || seen.has(slug)) {
      continue;
    }
    seen.add(slug);
    result.push({ slug, name });
  }
  return result;
}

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
  let rootCategories: BrandCategoryLine[] = [];
  let loadError: string | null = null;

  const brandsPromise = brandApi.listBrands(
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
  const treePromise = categoryApi
    .getCategoryTree(api, request.signal)
    .catch(() => [] as CategoryTreeNode[]);

  const [brandsResult, treeResult] = await Promise.allSettled([
    brandsPromise,
    treePromise,
  ]);

  if (brandsResult.status === "fulfilled") {
    pageData = brandsResult.value;
  } else {
    loadError =
      "Hệ thống đang bận khi tải danh sách thương hiệu. Vui lòng thử lại sau giây lát.";
  }

  if (treeResult.status === "fulfilled") {
    rootCategories = extractActiveRootCategories(treeResult.value);
  }

  return { pageData, rootCategories, query, origin, loadError };
}

export default function BrandsRoute({ loaderData }: Route.ComponentProps) {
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLdBlocks) }}
      />
      <StorefrontBrandDirectory
        pageData={loaderData.pageData}
        rootCategories={loaderData.rootCategories}
        query={loaderData.query}
        loadError={loaderData.loadError}
      />
    </>
  );
}
