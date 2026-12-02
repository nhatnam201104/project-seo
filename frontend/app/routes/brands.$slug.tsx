import { useMemo } from "react";
import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/brands.$slug";
import { isApiError } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import * as productApi from "~/features/admin-products/api/product.api";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { StorefrontBrandDetail } from "~/features/storefront-brands/components/StorefrontBrandDetail";
import {
  buildBrandDetailJsonLd,
  serializeJsonLd,
} from "~/features/storefront-brands/lib/brand-json-ld";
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

  const [brandResult, productsResult, otherBrandsResult] =
    await Promise.allSettled([
      brandApi.getBrandBySlug(api, slug, request.signal),
      productApi.listProducts(
        api,
        {
          brand: slug,
          sort: "createdAt,desc",
          page: 0,
          size: 8,
        },
        request.signal,
      ),
      brandApi.listBrands(
        api,
        {
          sort: "productCount,desc",
          page: 0,
          size: 5,
        },
        request.signal,
      ),
    ]);

  if (brandResult.status === "rejected") {
    const reason = brandResult.reason;
    if (isApiError(reason) && reason.status === 404) {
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

  const brand: BrandItem | null = brandResult.value;
  if (!brand) {
    throw data(null, { status: 404 });
  }

  const products: ProductListItem[] =
    productsResult.status === "fulfilled"
      ? productsResult.value.content
      : [];

  const otherBrands: BrandItem[] =
    otherBrandsResult.status === "fulfilled"
      ? otherBrandsResult.value.content
          .filter((item) => item.slug !== brand.slug && item.id !== brand.id)
          .slice(0, 4)
      : [];

  return { brand, products, otherBrands, origin };
}

export default function BrandDetailRoute({ loaderData }: Route.ComponentProps) {
  const jsonLdBlocks = useMemo(
    () =>
      buildBrandDetailJsonLd({
        origin: loaderData.origin,
        brand: loaderData.brand,
      }),
    [loaderData.origin, loaderData.brand],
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
      <StorefrontBrandDetail
        brand={loaderData.brand}
        products={loaderData.products}
        otherBrands={loaderData.otherBrands}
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
          <p className="sf-brands__eyebrow">— Thương hiệu</p>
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
