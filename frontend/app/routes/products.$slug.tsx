import { useState } from "react";
import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/products.$slug";
import { ProductDetailPage } from "~/components/storefront/product/ProductDetailPage";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { getProductDetail, getProductReviews } from "~/features/product/api/product.api";
import type { ProductVariant } from "~/features/product/api/product.types";
import {
  buildProductMeta,
  buildProductNotFoundMeta,
} from "~/features/product/lib/product-meta";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";
import { createPublicServerApi } from "~/lib/http.server";
import { useNotificationStore } from "~/stores/notification.store";
import "~/components/storefront/product/product.css";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData?.product) {
    return buildProductNotFoundMeta();
  }
  return buildProductMeta({
    origin: loaderData.origin,
    product: loaderData.product,
  });
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const slug = params.slug?.trim() ?? "";
  if (!slug) {
    throw data(null, { status: 404 });
  }

  const api = createPublicServerApi(request, context);
  let product;
  try {
    product = await getProductDetail(api, slug, request.signal);
  } catch {
    throw data(null, { status: 503 });
  }

  if (!product) {
    throw data(null, { status: 404 });
  }

  const reviews = await getProductReviews(slug);
  return { product, reviews, origin: resolveRequestOrigin(request) };
}

export default function ProductDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  const cart = useOptionalCart();
  const pushToast = useNotificationStore((s) => s.push);
  const [adding, setAdding] = useState(false);

  const handleAddToCart = async (variant: ProductVariant, quantity: number) => {
    if (!cart || adding) return;
    setAdding(true);
    const result = await cart.addItem(variant.id, quantity);
    setAdding(false);
    if (result.ok) {
      pushToast("success", "Đã thêm vào giỏ", {
        label: "Xem giỏ",
        onClick: () => cart.openDrawer(),
        to: "/cart",
      });
    } else if (result.error) {
      pushToast("error", result.error);
    }
  };

  const { product, reviews } = loaderData;
  return (
    <ProductDetailPage
      key={product.id}
      product={product}
      reviews={reviews}
      onAddToCart={(variant, quantity) => void handleAddToCart(variant, quantity)}
      adding={adding}
    />
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <section className="sf-product" aria-labelledby="product-error-title">
      <div className="sf-product__state">
        <p className="sf-buybox__brand">
          {isNotFound ? "SẢN PHẨM / 404" : "SẢN PHẨM / LỖI TẠM THỜI"}
        </p>
        <h1 id="product-error-title">
          {isNotFound
            ? "Không tìm thấy sản phẩm"
            : "Không thể tải trang sản phẩm"}
        </h1>
        <p>
          {isNotFound
            ? "Sản phẩm bạn đang tìm không tồn tại hoặc đã bị gỡ khỏi cửa hàng."
            : "Hệ thống đang bận. Vui lòng thử lại sau."}
        </p>
        <Link to="/products">Xem tất cả sản phẩm</Link>
        <Link to="/">Về trang chủ</Link>
      </div>
    </section>
  );
}
