import { data, isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/cart";
import { listProducts } from "~/features/admin-products/api/product.api";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import {
  EMPTY_CART_DETAIL,
  type CartDetail,
  type SavedItem,
} from "~/features/cart/api/cart.types";
import { CartPage } from "~/features/cart/components/CartPage";
import { getAuth } from "~/lib/auth.server";
import {
  clearCartToken,
  isValidCartToken,
  readCartToken,
  serializeCartToken,
} from "~/lib/cart-cookie.server";
import { createPublicServerApi } from "~/lib/http.server";

const NO_STORE = "private, no-store";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "Giỏ hàng — ProjectSale" },
    {
      name: "description",
      content: "Xem và quản lý giỏ hàng kính mắt của bạn tại ProjectSale.",
    },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  const responseHeaders = new Headers();
  responseHeaders.set("Cache-Control", NO_STORE);
  const setCookies = loaderHeaders.getSetCookie();
  for (const cookie of setCookies) {
    responseHeaders.append("Set-Cookie", cookie);
  }
  return responseHeaders;
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = await getAuth(request, context);
  const guestCookie = readCartToken(request);
  const cartClient = auth.isAuthenticated
    ? auth.client
    : createPublicServerApi(request, context, guestCookie.token);

  let cart: CartDetail = EMPTY_CART_DETAIL;
  let guestTokenFromResponse: string | null = null;
  let loadError: string | null = null;

  const cartTask = (async () => {
    if (!auth.isAuthenticated && !guestCookie.token) {
      return;
    }
    try {
      const res = await cartApi.getCart(cartClient, request.signal);
      cart = res.data;
      guestTokenFromResponse = res.cartToken;
    } catch {
      loadError = "Không thể tải giỏ hàng lúc này. Vui lòng thử lại.";
    }
  })();

  let savedItems: SavedItem[] = [];
  const savedTask = (async () => {
    if (!auth.isAuthenticated) {
      return;
    }
    try {
      savedItems = await cartApi.getSavedItems(auth.client, request.signal);
    } catch {
      savedItems = [];
    }
  })();

  await Promise.all([cartTask, savedTask]);

  let recommendedProducts: ProductListItem[] = [];
  if (cart.items.length === 0) {
    try {
      const publicApi = createPublicServerApi(request, context);
      const page = await listProducts(
        publicApi,
        { page: 0, size: 4, sort: "createdAt,desc" },
        request.signal,
      );
      recommendedProducts = page.content.slice(0, 4);
    } catch {
      recommendedProducts = [];
    }
  }

  const responseHeaders = new Headers({ "Cache-Control": NO_STORE });
  const sessionCookie = await auth.commit();
  if (sessionCookie) {
    responseHeaders.append("Set-Cookie", sessionCookie);
  }
  if (!auth.isAuthenticated) {
    if (guestTokenFromResponse && isValidCartToken(guestTokenFromResponse)) {
      responseHeaders.append(
        "Set-Cookie",
        serializeCartToken(guestTokenFromResponse),
      );
    } else if (guestCookie.invalid) {
      responseHeaders.append("Set-Cookie", clearCartToken());
    }
  } else if (guestCookie.invalid) {
    responseHeaders.append("Set-Cookie", clearCartToken());
  }

  return data(
    {
      cart,
      savedItems,
      recommendedProducts,
      isAuthenticated: auth.isAuthenticated,
      loadError,
    },
    { headers: responseHeaders },
  );
}

export default function CartRoute({ loaderData }: Route.ComponentProps) {
  return (
    <CartPage
      initialCart={loaderData.cart}
      initialSavedItems={loaderData.savedItems}
      recommendedProducts={loaderData.recommendedProducts}
      isAuthenticated={loaderData.isAuthenticated}
      loadError={loaderData.loadError}
    />
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <section className="sf-cart-page" aria-labelledby="cart-error-title">
      <div className="sf-cart-state">
        <h1 id="cart-error-title">
          {isNotFound ? "Không tìm thấy trang giỏ hàng" : "Không thể tải giỏ hàng"}
        </h1>
        <p>
          {isNotFound
            ? "Đường dẫn bạn truy cập không tồn tại."
            : "Hệ thống đang bận. Vui lòng thử lại sau giây lát."}
        </p>
        <div className="sf-cart-state__actions">
          <Link className="sf-btn sf-btn--sm" to="/products">
            Xem sản phẩm
          </Link>
          <Link className="sf-btn sf-btn--secondary sf-btn--sm" to="/">
            Về trang chủ
          </Link>
        </div>
      </div>
    </section>
  );
}
