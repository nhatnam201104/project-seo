import type { Route } from "./+types/products";
import { emptyPage, type Page } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import {
  flattenCategoryTree,
  type FlatCategoryRow,
} from "~/features/admin-categories/lib/flatten-tree";
import * as productApi from "~/features/admin-products/api/product.api";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";
import { StorefrontProductCatalog } from "~/features/storefront-products/components/StorefrontProductCatalog";
import {
  buildProductListMeta,
  parseStorefrontProductQuery,
} from "~/features/storefront-products/lib/storefront-product-query";
import { createPublicServerApi } from "~/lib/http.server";

export function meta({ loaderData }: Route.MetaArgs) {
  const query =
    loaderData?.query ??
    parseStorefrontProductQuery(new URL("http://localhost/products"));
  return buildProductListMeta({
    origin: loaderData?.origin ?? "",
    query,
    categoryName: loaderData?.categoryName,
    brandName: loaderData?.brandName,
  });
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const query = parseStorefrontProductQuery(url);
  const origin = resolveRequestOrigin(request);
  const api = createPublicServerApi(request, context);

  let pageData: Page<ProductListItem> = emptyPage(query.size);
  let loadError: string | null = null;

  const productsPromise = productApi
    .listProducts(
      api,
      {
        q: query.q || undefined,
        category: query.category || undefined,
        brand: query.brand || undefined,
        gender: query.gender || undefined,
        minPrice: query.minPrice ?? undefined,
        maxPrice: query.maxPrice ?? undefined,
        sort: query.sort,
        page: query.apiPage,
        size: query.size,
      },
      request.signal,
    )
    .catch(() => {
      loadError =
        "Hệ thống đang bận khi tải danh sách sản phẩm. Vui lòng thử lại sau giây lát.";
      return emptyPage<ProductListItem>(query.size);
    });

  const categoriesPromise = categoryApi
    .getPublicCategoryTree(api, request.signal)
    .then((tree) => flattenCategoryTree(tree))
    .catch(() => [] as FlatCategoryRow[]);

  const brandsPromise = brandApi
    .listBrands(api, { page: 0, size: 100, sort: "name,asc" }, request.signal)
    .then((page) => page.content)
    .catch(() => [] as BrandItem[]);

  const [resolvedPage, categories, brands] = await Promise.all([
    productsPromise,
    categoriesPromise,
    brandsPromise,
  ]);
  pageData = resolvedPage;

  const categoryName = query.category
    ? (categories.find(
        (row) =>
          row.node.slug === query.category || row.node.id === query.category,
      )?.node.name ?? null)
    : null;

  const brandName = query.brand
    ? (brands.find(
        (item) => item.slug === query.brand || item.id === query.brand,
      )?.name ?? null)
    : null;

  return {
    pageData,
    query,
    categories,
    brands,
    categoryName,
    brandName,
    origin,
    loadError,
  };
}

export default function ProductsRoute({ loaderData }: Route.ComponentProps) {
  return (
    <StorefrontProductCatalog
      pageData={loaderData.pageData}
      query={loaderData.query}
      categories={loaderData.categories}
      brands={loaderData.brands}
      categoryName={loaderData.categoryName}
      brandName={loaderData.brandName}
      loadError={loaderData.loadError}
    />
  );
}
