import { useEffect, useMemo, useState } from "react";
import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/products.$slug";
import { ProductDetailPage } from "~/components/storefront/product/ProductDetailPage";
import * as adminProductApi from "~/features/admin-products/api/product.api";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { getProductDetail } from "~/features/product/api/product.api";
import type { ProductVariant } from "~/features/product/api/product.types";
import {
  buildPdpJsonLd,
  serializeJsonLd,
} from "~/features/product/lib/json-ld";
import {
  buildProductMeta,
  buildProductNotFoundMeta,
} from "~/features/product/lib/product-meta";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";
import { getAuth } from "~/lib/auth.server";
import { createPublicServerApi } from "~/lib/http.server";
import { useNotificationStore } from "~/stores/notification.store";
import "~/components/storefront/product/product.css";

const SAVED_TIMEOUT_MS = 2000;
const RELATED_LIMIT = 8;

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
  const authPromise = getAuth(request, context);

  let product;
  try {
    product = await getProductDetail(api, slug, request.signal);
  } catch {
    throw data(null, { status: 503 });
  }

  if (!product) {
    throw data(null, { status: 404 });
  }

  const auth = await authPromise;

  const relatedPromise: Promise<ProductListItem[]> = adminProductApi
    .getRelatedProducts(api, slug, RELATED_LIMIT, request.signal)
    .catch(() => [] as ProductListItem[]);

  const savedPromise: Promise<SavedItem[] | null> = auth.isAuthenticated
    ? cartApi
        .getSavedItems(auth.client, createTimedSignal(request.signal))
        .catch(() => [] as SavedItem[])
    : Promise.resolve(null);

  const [relatedProducts, savedItems] = await Promise.all([
    relatedPromise,
    savedPromise,
  ]);

  const headers = new Headers();
  const sessionCookie =
    typeof auth.commit === "function" ? await auth.commit() : null;
  if (sessionCookie) {
    headers.append("Set-Cookie", sessionCookie);
  }

  const payload = {
    product,
    relatedProducts,
    savedItems,
    origin: resolveRequestOrigin(request),
  };

  return headers.getSetCookie().length > 0
    ? data(payload, { headers })
    : payload;
}

export default function ProductDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  const cart = useOptionalCart();
  const pushToast = useNotificationStore((s) => s.push);
  const [adding, setAdding] = useState(false);

  const { product, relatedProducts, savedItems, origin } = loaderData;

  useEffect(() => {
    if (cart && savedItems !== null) {
      cart.hydrateSavedItems(savedItems);
    }
  }, [cart, savedItems]);

  const initialSaved = useMemo(
    () =>
      (savedItems ?? []).some((item) => item.product_id === product.id),
    [savedItems, product.id],
  );

  const jsonLdBlocks = useMemo(
    () => buildPdpJsonLd({ origin, product }),
    [origin, product],
  );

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

  return (
    <>
      {jsonLdBlocks.map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(block) }}
        />
      ))}
      <ProductDetailPage
        key={product.id}
        product={product}
        relatedProducts={relatedProducts}
        initialSaved={initialSaved}
        onAddToCart={(variant, quantity) =>
          void handleAddToCart(variant, quantity)
        }
        adding={adding}
      />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <section className="sf-product" aria-labelledby="product-error-title">
      <div className="wl-container">
        <div className="sf-product__state">
          <p className="pdp-buybox__brand">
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
          <div className="sf-product__state-actions">
            <Link className="wl-btn-primary" to="/products">
              Xem tất cả sản phẩm
            </Link>
            <Link className="wl-btn-ghost" to="/">
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
