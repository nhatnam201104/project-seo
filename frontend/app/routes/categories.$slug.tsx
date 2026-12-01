import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/categories.$slug";
import { isApiError } from "~/core/api";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import { StorefrontCategoryDetail } from "~/features/storefront-categories/components/StorefrontCategoryDetail";
import {
  buildCategoryDetailMeta,
  resolveRequestOrigin,
} from "~/features/storefront-categories/lib/storefront-category-query";
import { createPublicServerApi } from "~/lib/http.server";
import "~/features/storefront-categories/styles/storefront-categories.css";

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
  });
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const slug = params.slug?.trim();
  if (!slug) {
    throw data(null, { status: 404 });
  }

  const origin = resolveRequestOrigin(request);
  const api = createPublicServerApi(request, context);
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

  return { category, origin };
}

export default function CategoryDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  return <StorefrontCategoryDetail category={loaderData.category} />;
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
          <p className="sf-cats__eyebrow">
            {isNotFound ? "DANH MỤC / 404" : "DANH MỤC / LỖI TẠM THỜI"}
          </p>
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
