import { useEffect, useMemo } from "react";
import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/categories.$slug";
import { emptyPage, isApiError, type Page } from "~/core/api";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import * as productApi from "~/features/admin-products/api/product.api";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import {
  buildCategoryDetailJsonLd,
  buildCategoryDetailMeta,
  hasActiveCategorySubFilters,
  parseCategoryProductQuery,
  resolveRequestOrigin,
} from "~/features/storefront-categories/lib/storefront-category-query";
import { getAuth } from "~/lib/auth.server";
import { createPublicServerApi } from "~/lib/http.server";
import "~/features/storefront-products/styles/storefront-products.css";
import "~/features/storefront-categories/styles/storefront-categories.css";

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
  if (!loaderData?.category) {
    return [
      { title: "Không tìm thấy danh mục — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ];
  }
  return buildCategoryDetailMeta({
    origin: loaderData.origin,
    category: loaderData.category,
    page: loaderData.query?.page ?? 1,
    hasSubFilters: loaderData.query
      ? hasActiveCategorySubFilters(loaderData.query)
      : false,
  });
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const slug = params.slug?.trim();
  if (!slug) {
    throw data(null, { status: 404 });
  }

  const url = new URL(request.url);
  const query = parseCategoryProductQuery(url, slug);
  const origin = resolveRequestOrigin(request);
  const api = createPublicServerApi(request, context);
  const auth = await getAuth(request, context);

  let category: CategoryDetail | null = null;
  try {
    category = await categoryApi.getCategoryBySlug(api, slug, request.signal);
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      throw data(null, { status: 404 });
    }
    throw data(
      {
        message:
          "Tạm thời không thể tải thông tin danh mục. Vui lòng thử lại sau.",
      },
      { status: 503 },
    );
  }

  if (!category) {
    throw data(null, { status: 404 });
  }

  let productsLoadError: string | null = null;

  const productsPromise: Promise<Page<ProductListItem>> = productApi
    .listProducts(
      api,
      {
        q: query.q || undefined,
        category: slug,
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
      productsLoadError =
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

  const headers = new Headers();
  const sessionCookie =
    typeof auth.commit === "function" ? await auth.commit() : null;
  if (sessionCookie) {
    headers.append("Set-Cookie", sessionCookie);
  }

  const payload = {
    category,
    pageData,
    query,
    facets,
    savedItems,
    origin,
    productsLoadError,
  };

  return headers.getSetCookie().length > 0
    ? (data(payload, { headers }) as unknown as typeof payload)
    : payload;
}

export default function CategoryDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  const cart = useOptionalCart();
  const hydrateSavedItems = cart?.hydrateSavedItems;

  useEffect(() => {
    if (hydrateSavedItems && loaderData.savedItems !== null) {
      hydrateSavedItems(loaderData.savedItems);
    }
  }, [hydrateSavedItems, loaderData.savedItems]);

  const savedProductIds = useMemo(
    () =>
      new Set((loaderData.savedItems ?? []).map((item) => item.product_id)),
    [loaderData.savedItems],
  );

  const jsonLdBlocks = useMemo(
    () =>
      buildCategoryDetailJsonLd({
        origin: loaderData.origin,
        category: loaderData.category,
        products: loaderData.pageData.content,
      }),
    [loaderData.origin, loaderData.category, loaderData.pageData.content],
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLdBlocks) }}
      />
      <StorefrontCategoryDetail
        category={loaderData.category}
        pageData={loaderData.pageData}
        query={loaderData.query}
        facets={loaderData.facets}
        savedProductIds={savedProductIds}
        productsLoadError={loaderData.productsLoadError}
      />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <section
      className="sf-cats"
      aria-labelledby="storefront-category-error-heading"
    >
      <div className="sf-cats__container">
        <div className="sf-cats__state">
          <h1 id="storefront-category-error-heading">
            {isNotFound
              ? "Không tìm thấy danh mục"
              : "Không thể tải trang danh mục"}
          </h1>
          <p>
            {isNotFound
              ? "Danh mục bạn đang tìm kiếm không tồn tại hoặc hiện đã tạm ngừng hiển thị."
              : "Hệ thống đang bận. Vui lòng quay lại danh sách danh mục hoặc thử lại sau."}
          </p>
          <Link className="sf-cats__btn" to="/categories">
            Quay lại danh sách danh mục
          </Link>
        </div>
      </div>
    </section>
  );
}
