import { data, type AppLoadContext } from "react-router";
import type { Route } from "./+types/api.cart";
import { isApiError } from "~/core/api";
import { getAuth } from "~/lib/auth.server";
import {
  clearCartToken,
  isValidCartToken,
  readCartToken,
  serializeCartToken,
} from "~/lib/cart-cookie.server";
import { createPublicServerApi } from "~/lib/http.server";
import * as cartApi from "~/features/cart/api/cart.api";
import {
  cartSummaryFromDetail,
  type CartActionResponse,
  type CartDetail,
} from "~/features/cart/api/cart.types";
import {
  MAX_CART_QUANTITY,
  MIN_CART_QUANTITY,
} from "~/features/cart/lib/cart-format";

const NO_STORE = "private, no-store";

type CartPayload = {
  intent: string;
  variantId: string;
  itemId: string;
  productId: string;
  code: string;
  redirectTo: string;
  quantity: number | null;
};

function sanitizeRedirectTarget(raw: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/products";
  }
  return raw;
}

async function parsePayload(request: Request): Promise<CartPayload> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (contentType.includes("application/json")) {
    const raw = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const rawQty = raw.quantity;
    const parsedQty =
      typeof rawQty === "number"
        ? rawQty
        : typeof rawQty === "string" && rawQty.trim() !== ""
          ? Number(rawQty)
          : null;
    return {
      intent: typeof raw.intent === "string" ? raw.intent.trim() : "",
      variantId: typeof raw.variantId === "string" ? raw.variantId.trim() : "",
      itemId: typeof raw.itemId === "string" ? raw.itemId.trim() : "",
      productId: typeof raw.productId === "string" ? raw.productId.trim() : "",
      code: typeof raw.code === "string" ? raw.code.trim() : "",
      redirectTo:
        typeof raw.redirectTo === "string" ? raw.redirectTo.trim() : "",
      quantity:
        parsedQty !== null && Number.isInteger(parsedQty) ? parsedQty : null,
    };
  }

  const form = await request.formData();
  const str = (key: string) => {
    const v = form.get(key);
    return typeof v === "string" ? v.trim() : "";
  };
  const qtyText = str("quantity");
  const parsedQty = qtyText !== "" ? Number(qtyText) : null;
  return {
    intent: str("intent"),
    variantId: str("variantId"),
    itemId: str("itemId"),
    productId: str("productId"),
    code: str("code"),
    redirectTo: str("redirectTo"),
    quantity:
      parsedQty !== null && Number.isInteger(parsedQty) ? parsedQty : null,
  };
}

async function resolveContext(request: Request, context: AppLoadContext) {
  const auth = await getAuth(request, context);
  const guestCookie = readCartToken(request);
  const client = auth.isAuthenticated
    ? auth.client
    : createPublicServerApi(request, context, guestCookie.token);
  return { auth, guestCookie, client };
}

async function finalizeHeaders(input: {
  auth: Awaited<ReturnType<typeof getAuth>>;
  guestTokenFromResponse?: string | null;
  clearGuestCookie?: boolean;
}): Promise<Headers> {
  const headers = new Headers({ "Cache-Control": NO_STORE });
  const sessionCookie = await input.auth.commit();
  if (sessionCookie) {
    headers.append("Set-Cookie", sessionCookie);
  }
  if (!input.auth.isAuthenticated) {
    if (
      input.guestTokenFromResponse &&
      isValidCartToken(input.guestTokenFromResponse)
    ) {
      headers.append(
        "Set-Cookie",
        serializeCartToken(input.guestTokenFromResponse),
      );
    } else if (input.clearGuestCookie) {
      headers.append("Set-Cookie", clearCartToken());
    }
  } else if (input.clearGuestCookie) {
    headers.append("Set-Cookie", clearCartToken());
  }
  return headers;
}

function errorMessageFor(status: number, fallback: string): string {
  if (status === 429) {
    return "Bạn thao tác quá nhanh, vui lòng thử lại sau giây lát.";
  }
  return fallback;
}

const INVALID_CART_TOKEN_MESSAGE = "Mã phiên giỏ hàng không hợp lệ";

function isInvalidCartTokenError(error: unknown): boolean {
  if (!isApiError(error) || error.status !== 400) {
    return false;
  }
  const normalized = error.message.trim().toLowerCase();
  return (
    normalized === INVALID_CART_TOKEN_MESSAGE.toLowerCase() ||
    normalized.includes("invalid_cart_token")
  );
}

async function toErrorResponse(
  error: unknown,
  auth: Awaited<ReturnType<typeof getAuth>>,
  guestInvalid: boolean,
  fallbackCart?: CartDetail,
) {
  const status = isApiError(error) && error.status >= 400 ? error.status : 500;
  const shouldClearGuest =
    guestInvalid || (!auth.isAuthenticated && isInvalidCartTokenError(error));
  const headers = await finalizeHeaders({
    auth,
    clearGuestCookie: shouldClearGuest,
  });
  const baseMessage = isApiError(error)
    ? error.message
    : "Không thể xử lý yêu cầu giỏ hàng. Vui lòng thử lại.";
  const payload: CartActionResponse = {
    ok: false,
    status,
    error: errorMessageFor(status, baseMessage),
    detailMessage: isApiError(error) ? error.detailMessage : undefined,
    requiresAuth: status === 401 ? true : undefined,
    redirectTo: status === 401 ? "/login?redirectTo=%2Fcart" : undefined,
    cart: fallbackCart,
    summary: fallbackCart ? cartSummaryFromDetail(fallbackCart) : undefined,
  };
  return data<CartActionResponse>(payload, { status, headers });
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { auth, guestCookie, client } = await resolveContext(request, context);
  try {
    const res = await cartApi.getCart(client, request.signal);
    const headers = await finalizeHeaders({
      auth,
      guestTokenFromResponse: res.cartToken,
      clearGuestCookie: guestCookie.invalid,
    });
    return data<CartActionResponse>(
      {
        ok: true,
        cart: res.data,
        summary: cartSummaryFromDetail(res.data),
      },
      { headers },
    );
  } catch (error) {
    return toErrorResponse(error, auth, guestCookie.invalid);
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  const { auth, guestCookie, client } = await resolveContext(request, context);
  const payload = await parsePayload(request);

  try {
    switch (payload.intent) {
      case "add": {
        const quantity = payload.quantity ?? MIN_CART_QUANTITY;
        if (
          !payload.variantId ||
          quantity < MIN_CART_QUANTITY ||
          quantity > MAX_CART_QUANTITY
        ) {
          const headers = await finalizeHeaders({
            auth,
            clearGuestCookie: guestCookie.invalid,
          });
          return data<CartActionResponse>(
            {
              ok: false,
              status: 400,
              error: "Số lượng sản phẩm phải từ 1 đến 99.",
            },
            { status: 400, headers },
          );
        }
        const res = await cartApi.addCartItem(
          client,
          { variant_id: payload.variantId, quantity },
          request.signal,
        );
        const headers = await finalizeHeaders({
          auth,
          guestTokenFromResponse: res.cartToken,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: res.data,
            summary: cartSummaryFromDetail(res.data),
          },
          { headers },
        );
      }

      case "update": {
        if (
          !payload.itemId ||
          payload.quantity === null ||
          payload.quantity < MIN_CART_QUANTITY ||
          payload.quantity > MAX_CART_QUANTITY
        ) {
          const headers = await finalizeHeaders({
            auth,
            clearGuestCookie: guestCookie.invalid,
          });
          return data<CartActionResponse>(
            {
              ok: false,
              status: 400,
              error: "Số lượng sản phẩm phải từ 1 đến 99.",
            },
            { status: 400, headers },
          );
        }
        const res = await cartApi.updateCartItem(
          client,
          payload.itemId,
          { quantity: payload.quantity },
          request.signal,
        );
        const headers = await finalizeHeaders({
          auth,
          guestTokenFromResponse: res.cartToken,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: res.data,
            summary: cartSummaryFromDetail(res.data),
          },
          { headers },
        );
      }

      case "remove": {
        if (!payload.itemId) {
          const headers = await finalizeHeaders({
            auth,
            clearGuestCookie: guestCookie.invalid,
          });
          return data<CartActionResponse>(
            { ok: false, status: 400, error: "Thiếu mã sản phẩm cần xóa." },
            { status: 400, headers },
          );
        }
        const res = await cartApi.removeCartItem(
          client,
          payload.itemId,
          request.signal,
        );
        const headers = await finalizeHeaders({
          auth,
          guestTokenFromResponse: res.cartToken,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: res.data,
            summary: cartSummaryFromDetail(res.data),
          },
          { headers },
        );
      }

      case "clear": {
        const res = await cartApi.clearCart(client, request.signal);
        const headers = await finalizeHeaders({
          auth,
          guestTokenFromResponse: res.cartToken,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: res.data,
            summary: cartSummaryFromDetail(res.data),
          },
          { headers },
        );
      }

      case "apply-promotion": {
        if (!payload.code) {
          const headers = await finalizeHeaders({
            auth,
            clearGuestCookie: guestCookie.invalid,
          });
          return data<CartActionResponse>(
            { ok: false, status: 400, error: "Vui lòng nhập mã giảm giá." },
            { status: 400, headers },
          );
        }
        const res = await cartApi.applyCartPromotion(
          client,
          { code: payload.code },
          request.signal,
        );
        const headers = await finalizeHeaders({
          auth,
          guestTokenFromResponse: res.cartToken,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: res.data,
            summary: cartSummaryFromDetail(res.data),
          },
          { headers },
        );
      }

      case "remove-promotion": {
        const res = await cartApi.removeCartPromotion(client, request.signal);
        const headers = await finalizeHeaders({
          auth,
          guestTokenFromResponse: res.cartToken,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: res.data,
            summary: cartSummaryFromDetail(res.data),
          },
          { headers },
        );
      }

      case "save-product": {
        if (!auth.isAuthenticated) {
          const headers = await finalizeHeaders({
            auth,
            clearGuestCookie: guestCookie.invalid,
          });
          const safeTarget = sanitizeRedirectTarget(payload.redirectTo);
          return data<CartActionResponse>(
            {
              ok: false,
              status: 401,
              error: "Bạn cần đăng nhập để lưu sản phẩm yêu thích.",
              requiresAuth: true,
              redirectTo: `/login?redirectTo=${encodeURIComponent(safeTarget)}`,
            },
            { status: 401, headers },
          );
        }
        if (!payload.productId) {
          const headers = await finalizeHeaders({ auth });
          return data<CartActionResponse>(
            { ok: false, status: 400, error: "Thiếu mã sản phẩm cần lưu." },
            { status: 400, headers },
          );
        }
        const savedItem = await cartApi.saveProduct(
          auth.client,
          {
            product_id: payload.productId,
            variant_id: payload.variantId || undefined,
          },
          request.signal,
        );
        const headers = await finalizeHeaders({ auth });
        return data<CartActionResponse>(
          { ok: true, savedItem },
          { headers },
        );
      }

      case "save-for-later": {
        if (!auth.isAuthenticated) {
          const headers = await finalizeHeaders({
            auth,
            clearGuestCookie: guestCookie.invalid,
          });
          return data<CartActionResponse>(
            {
              ok: false,
              status: 401,
              error: "Bạn cần đăng nhập để lưu sản phẩm mua sau.",
              requiresAuth: true,
              redirectTo: "/login?redirectTo=%2Fcart",
            },
            { status: 401, headers },
          );
        }
        if (!payload.itemId) {
          const headers = await finalizeHeaders({ auth });
          return data<CartActionResponse>(
            { ok: false, status: 400, error: "Thiếu mã sản phẩm cần lưu." },
            { status: 400, headers },
          );
        }
        const result = await cartApi.saveCartItemForLater(
          auth.client,
          payload.itemId,
          request.signal,
        );
        const headers = await finalizeHeaders({ auth });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: result.cart,
            summary: cartSummaryFromDetail(result.cart),
            savedItem: result.saved_item,
          },
          { headers },
        );
      }

      case "move-to-cart": {
        if (!auth.isAuthenticated) {
          const headers = await finalizeHeaders({ auth });
          return data<CartActionResponse>(
            {
              ok: false,
              status: 401,
              error: "Bạn cần đăng nhập để thực hiện thao tác này.",
              requiresAuth: true,
              redirectTo: "/login?redirectTo=%2Fcart",
            },
            { status: 401, headers },
          );
        }
        if (!payload.productId) {
          const headers = await finalizeHeaders({ auth });
          return data<CartActionResponse>(
            { ok: false, status: 400, error: "Thiếu mã sản phẩm đã lưu." },
            { status: 400, headers },
          );
        }
        const result = await cartApi.moveSavedToCart(
          auth.client,
          payload.productId,
          {
            variant_id: payload.variantId || undefined,
            quantity: payload.quantity ?? undefined,
          },
          request.signal,
        );
        const headers = await finalizeHeaders({ auth });
        return data<CartActionResponse>(
          {
            ok: true,
            cart: result.cart,
            summary: cartSummaryFromDetail(result.cart),
            savedItems: result.saved_items,
          },
          { headers },
        );
      }

      case "remove-saved": {
        if (!auth.isAuthenticated) {
          const headers = await finalizeHeaders({ auth });
          return data<CartActionResponse>(
            {
              ok: false,
              status: 401,
              error: "Bạn cần đăng nhập để thực hiện thao tác này.",
              requiresAuth: true,
              redirectTo: "/login?redirectTo=%2Fcart",
            },
            { status: 401, headers },
          );
        }
        if (!payload.productId) {
          const headers = await finalizeHeaders({ auth });
          return data<CartActionResponse>(
            { ok: false, status: 400, error: "Thiếu mã sản phẩm đã lưu." },
            { status: 400, headers },
          );
        }
        await cartApi.removeSavedItem(
          auth.client,
          payload.productId,
          request.signal,
        );
        const headers = await finalizeHeaders({ auth });
        return data<CartActionResponse>({ ok: true }, { headers });
      }

      default: {
        const headers = await finalizeHeaders({
          auth,
          clearGuestCookie: guestCookie.invalid,
        });
        return data<CartActionResponse>(
          { ok: false, status: 400, error: "Thao tác giỏ hàng không hợp lệ." },
          { status: 400, headers },
        );
      }
    }
  } catch (error) {
    return toErrorResponse(error, auth, guestCookie.invalid);
  }
}
