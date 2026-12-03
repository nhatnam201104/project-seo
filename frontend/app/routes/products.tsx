import { useEffect, useMemo } from "react";
import { data } from "react-router";
import type { Route } from "./+types/products";
import { emptyPage, type Page } from "~/core/api";
import * as productApi from "~/features/admin-products/api/product.api";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import {
  buildPlpJsonLd,
  serializeJsonLd,
} from "~/features/product/lib/json-ld";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";
import { StorefrontProductCatalog } from "~/features/storefront-products/components/StorefrontProductCatalog";
import {
  buildProductListMeta,
  parseStorefrontProductQuery,
} from "~/features/storefront-products/lib/storefront-product-query";
import { getAuth } from "~/lib/auth.server";
import { createPublicServerApi } from "~/lib/http.server";

const SAVED_TIMEOUT_MS = 2000;

function createTimedSignal(requestSignal: AbortSignal): AbortSignal {
  if (typeof AbortSignal.timeout !== "function") {
    return requestSignal;
  }
  const timeoutSignal = AbortSignal.timeout(SAVED_TIMEOUT_MS);
  return typeof AbortSignal.any === "function"
    ? AbortSignal.any([requestSignal, timeoutSignal])
    : timeoutSignal;
}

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
  const auth = await getAuth(request, context);

  let loadError: string | null = null;

  const productsPromise: Promise<Page<ProductListItem>> = productApi
    .listProducts(
      api,
      {
        q: query.q || undefined,
        category: query.category || undefined,
        brand: query.brands.length > 0 ? query.brands.join(",") : undefined,
        gender: query.genders.length > 0 ? query.genders.join(",") : undefined,
        color: query.colors.length > 0 ? query.colors.join(",") : undefined,
        material:
          query.materials.length > 0 ? query.materials.join(",") : undefined,
        faceTag:
          query.faceTags.length > 0 ? query.faceTags.join(",") : undefined,
        lensOption:
          query.lensOptions && query.lensOptions.length > 0
            ? query.lensOptions.join(",")
            : undefined,
        minPrice: query.minPrice ?? undefined,
        maxPrice: query.maxPrice ?? undefined,
        inStock: query.inStock ?? undefined,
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

  const facetsPromise: Promise<ProductFacets> = productApi
    .getProductFacets(api, request.signal)
    .catch(() => EMPTY_PRODUCT_FACETS);

  const savedPromise: Promise<SavedItem[] | null> = auth.isAuthenticated
    ? cartApi
        .getSavedItems(auth.client, createTimedSignal(request.signal))
        .catch(() => [] as SavedItem[])
    : Promise.resolve(null);

  const [pageData, facets, savedItems] = await Promise.all([
    productsPromise,
    facetsPromise,
    savedPromise,
  ]);

  const categoryName = query.category
    ? (facets.categories.find(
        (cat) => cat.slug === query.category || cat.id === query.category,
      )?.name ?? null)
    : null;

  const singleBrandSlug = query.brands.length === 1 ? query.brands[0] : null;
  const brandName = singleBrandSlug
    ? (facets.brands.find(
        (item) => item.slug === singleBrandSlug || item.id === singleBrandSlug,
      )?.name ?? null)
    : null;

  const headers = new Headers();
  const sessionCookie =
    typeof auth.commit === "function" ? await auth.commit() : null;
  if (sessionCookie) {
    headers.append("Set-Cookie", sessionCookie);
  }

  const payload = {
    pageData,
    query,
    facets,
    savedItems,
    categoryName,
    brandName,
    origin,
    loadError,
  };

  return headers.getSetCookie().length > 0
    ? data(payload, { headers })
    : payload;
}

export default function ProductsRoute({ loaderData }: Route.ComponentProps) {
  const cart = useOptionalCart();

  useEffect(() => {
    if (cart && loaderData.savedItems !== null) {
      cart.hydrateSavedItems(loaderData.savedItems);
    }
  }, [cart, loaderData.savedItems]);

  const savedProductIds = useMemo(
    () =>
      new Set((loaderData.savedItems ?? []).map((item) => item.product_id)),
    [loaderData.savedItems],
  );

  const jsonLdBlocks = useMemo(
    () =>
      buildPlpJsonLd({
        origin: loaderData.origin,
        products: loaderData.pageData.content,
        categoryName: loaderData.categoryName,
        categorySlug: loaderData.query.category || null,
      }),
    [
      loaderData.origin,
      loaderData.pageData.content,
      loaderData.categoryName,
      loaderData.query.category,
    ],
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
      <StorefrontProductCatalog
        pageData={loaderData.pageData}
        query={loaderData.query}
        facets={loaderData.facets}
        savedProductIds={savedProductIds}
        categoryName={loaderData.categoryName}
        brandName={loaderData.brandName}
        loadError={loaderData.loadError}
      />
    </>
  );
}
