import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/brands.$slug";
import { emptyPage, isApiError, type Page } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import {
  buildBrandDetailMeta,
  resolveRequestOrigin,
} from "~/features/storefront-brands/lib/storefront-brand-query";
import { createPublicServerApi } from "~/lib/http.server";
import "~/features/storefront-brands/styles/storefront-brands.css";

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

  const productsPage: Page<ProductListItem> = emptyPage(8);
  const productsLoadError: string | null = null;
  const otherBrands: BrandItem[] = [];
  const savedProductIds: string[] = [];

  return {
    brand,
    productsPage,
    productsLoadError,
    otherBrands,
    savedProductIds,
    origin,
  };
}

export default function BrandDetailRoute({ loaderData }: Route.ComponentProps) {
  return (
    <StorefrontBrandDetail
      brand={loaderData.brand}
      products={loaderData.productsPage.content}
      totalProducts={loaderData.productsPage.totalElements}
      productsLoadError={loaderData.productsLoadError}
      otherBrands={loaderData.otherBrands}
      savedProductIds={loaderData.savedProductIds}
    />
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
            {isNotFound ? "THƯƠNG HIỆU / 404" : "THƯƠNG HIỆU / LỖI TẠM THỜI"}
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
