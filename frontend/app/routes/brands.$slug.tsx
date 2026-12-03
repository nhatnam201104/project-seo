import { useEffect, useMemo } from "react";
import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/brands.$slug";
import { emptyPage, isApiError, type Page } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import * as productApi from "~/features/admin-products/api/product.api";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { serializeJsonLd } from "~/features/product/lib/json-ld";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import {
  buildBrandDetailJsonLd,
  buildBrandDetailMeta,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { getAuth } from "~/lib/auth.server";
import { createPublicServerApi } from "~/lib/http.server";
import "~/features/storefront-products/styles/storefront-products.css";
import "~/features/storefront-brands/styles/storefront-brands.css";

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
  if (!loaderData?.brand) {
    return [
      { title: "Không tìm thấy thương hiệu — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ];
  }
  return buildBrandDetailMeta({
    origin: loaderData.origin,
    brand: loaderData.brand,
  });
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const slug = params.slug?.trim();
  if (!slug) {
    throw data(null, { status: 404 });
  }

  const origin = resolveRequestOrigin(request);
  const api = createPublicServerApi(request, context);
  const auth = await getAuth(request, context);
  let brand: BrandItem | null = null;

  try {
    brand = await brandApi.getBrandBySlug(api, slug, request.signal);
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      throw data(null, { status: 404 });
    }
    throw data(
      {
        message:
          "Tạm thời không thể tải thông tin thương hiệu. Vui lòng thử lại sau.",
      },
      { status: 503 },
    );
  }

  if (!brand) {
    throw data(null, { status: 404 });
  }

  let productsLoadError: string | null = null;

  const productsPromise: Promise<Page<ProductListItem>> = productApi
    .listProducts(
      api,
      {
        brand: slug,
        sort: "createdAt,desc",
        page: 0,
        size: 8,
      },
      request.signal,
    )
    .catch(() => {
      productsLoadError =
        "Tạm thời không thể tải sản phẩm của thương hiệu. Vui lòng thử lại sau.";
      return emptyPage<ProductListItem>(8);
    });

  const otherBrandsPromise: Promise<Page<BrandItem>> = brandApi
    .listBrands(
      api,
      {
        sort: "productCount,desc",
        page: 0,
        size: 5,
      },
      request.signal,
    )
    .catch(() => emptyPage<BrandItem>(5));

  const savedPromise: Promise<SavedItem[] | null> = auth.isAuthenticated
    ? cartApi
        .getSavedItems(auth.client, createTimedSignal(request.signal))
        .catch(() => [] as SavedItem[])
    : Promise.resolve(null);

  const [productsPage, otherBrandsPage, savedItems] = await Promise.all([
    productsPromise,
    otherBrandsPromise,
    savedPromise,
  ]);

  const currentBrand = brand;
  const otherBrands = otherBrandsPage.content
    .filter(
      (item) =>
        item.slug !== currentBrand.slug && item.id !== currentBrand.id,
    )
    .slice(0, 4);

  const savedProductIds = (savedItems ?? []).map((item) => item.product_id);

  const headers = new Headers();
  const sessionCookie =
    typeof auth.commit === "function" ? await auth.commit() : null;
  if (sessionCookie) {
    headers.append("Set-Cookie", sessionCookie);
  }

  const payload = {
    brand: currentBrand,
    productsPage,
    productsLoadError,
    otherBrands,
    savedItems,
    savedProductIds,
    origin,
  };

  return headers.getSetCookie().length > 0
    ? (data(payload, { headers }) as unknown as typeof payload)
    : payload;
}

export default function BrandDetailRoute({ loaderData }: Route.ComponentProps) {
  const cart = useOptionalCart();
  const hydrateSavedItems = cart?.hydrateSavedItems;

  useEffect(() => {
    if (hydrateSavedItems && loaderData.savedItems !== null) {
      hydrateSavedItems(loaderData.savedItems);
    }
  }, [hydrateSavedItems, loaderData.savedItems]);

  const jsonLdBlocks = useMemo(
    () =>
      buildBrandDetailJsonLd({
        origin: loaderData.origin,
        brand: loaderData.brand,
        products: loaderData.productsPage.content,
      }),
    [loaderData.origin, loaderData.brand, loaderData.productsPage.content],
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLdBlocks) }}
      />
      <StorefrontBrandDetail
        brand={loaderData.brand}
        products={loaderData.productsPage.content}
        totalProducts={loaderData.productsPage.totalElements}
        productsLoadError={loaderData.productsLoadError}
        otherBrands={loaderData.otherBrands}
        savedProductIds={loaderData.savedProductIds}
      />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <section
      className="sf-brands"
      aria-labelledby="storefront-brand-error-heading"
    >
      <div className="sf-brands__container">
        <div className="sf-brands__state">
          <p className="sf-brands__eyebrow">
            {isNotFound ? "— Thương hiệu" : "— Tạm thời gián đoạn"}
          </p>
          <h1 id="storefront-brand-error-heading">
            {isNotFound
              ? "Không tìm thấy thương hiệu"
              : "Không thể tải trang thương hiệu"}
          </h1>
          <p>
            {isNotFound
              ? "Thương hiệu bạn đang tìm kiếm không tồn tại hoặc hiện đã tạm ngừng hiển thị."
              : "Hệ thống đang bận. Vui lòng quay lại danh sách thương hiệu hoặc thử lại sau."}
          </p>
          <Link className="sf-brands__btn" to="/brands">
            Quay lại danh sách thương hiệu
          </Link>
        </div>
      </div>
    </section>
  );
}
