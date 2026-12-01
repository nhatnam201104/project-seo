import type { ApiEnvelope, AxiosInstance } from "~/core/api";
import { unwrapData } from "~/core/api";
import type {
  CartDetail,
  CartSummary,
  MergeCartResult,
  MoveToCartResult,
  SavedItem,
  SaveForLaterResult,
} from "./cart.types";

const CART_BASE = "/cart";

export type CartApiResponse<T> = {
  data: T;
  cartToken: string | null;
};

function readHeaderCartToken(
  headers: Record<string, unknown> | undefined,
): string | null {
  if (!headers) return null;
  const raw = headers["x-cart-token"] ?? headers["X-Cart-Token"];
  return typeof raw === "string" && raw.trim() ? raw.trim() : null;
}

export async function getCartSummary(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<CartApiResponse<CartSummary>> {
  const res = await client.get<ApiEnvelope<CartSummary>>(
    `${CART_BASE}/summary`,
    { signal },
  );
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function getCart(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.get<ApiEnvelope<CartDetail>>(CART_BASE, { signal });
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function clearCart(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.delete<ApiEnvelope<CartDetail>>(CART_BASE, {
    signal,
  });
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function addCartItem(
  client: AxiosInstance,
  body: { variant_id: string; quantity: number },
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.post<ApiEnvelope<CartDetail>>(
    `${CART_BASE}/items`,
    body,
    { signal },
  );
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function updateCartItem(
  client: AxiosInstance,
  itemId: string,
  body: { quantity: number },
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.patch<ApiEnvelope<CartDetail>>(
    `${CART_BASE}/items/${encodeURIComponent(itemId)}`,
    body,
    { signal },
  );
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function removeCartItem(
  client: AxiosInstance,
  itemId: string,
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.delete<ApiEnvelope<CartDetail>>(
    `${CART_BASE}/items/${encodeURIComponent(itemId)}`,
    { signal },
  );
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function applyCartPromotion(
  client: AxiosInstance,
  body: { code: string },
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.post<ApiEnvelope<CartDetail>>(
    `${CART_BASE}/promotion`,
    body,
    { signal },
  );
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function removeCartPromotion(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<CartApiResponse<CartDetail>> {
  const res = await client.delete<ApiEnvelope<CartDetail>>(
    `${CART_BASE}/promotion`,
    { signal },
  );
  const data = unwrapData(res.data);
  return {
    data,
    cartToken: data.cart_token ?? readHeaderCartToken(res.headers),
  };
}

export async function saveCartItemForLater(
  client: AxiosInstance,
  itemId: string,
  signal?: AbortSignal,
): Promise<SaveForLaterResult> {
  const res = await client.post<ApiEnvelope<SaveForLaterResult>>(
    `${CART_BASE}/items/${encodeURIComponent(itemId)}/save-for-later`,
    undefined,
    { signal },
  );
  return unwrapData(res.data);
}

export async function getSavedItems(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<SavedItem[]> {
  const res = await client.get<ApiEnvelope<SavedItem[]>>(
    `${CART_BASE}/saved`,
    { signal },
  );
  return unwrapData(res.data);
}

export async function saveProduct(
  client: AxiosInstance,
  body: { product_id: string; variant_id?: string | null },
  signal?: AbortSignal,
): Promise<SavedItem> {
  const payload: { product_id: string; variant_id?: string } = {
    product_id: body.product_id,
  };
  if (body.variant_id) {
    payload.variant_id = body.variant_id;
  }
  const res = await client.post<ApiEnvelope<SavedItem>>(
    `${CART_BASE}/saved`,
    payload,
    { signal },
  );
  return unwrapData(res.data);
}

export async function moveSavedToCart(
  client: AxiosInstance,
  productId: string,
  body?: { variant_id?: string | null; quantity?: number },
  signal?: AbortSignal,
): Promise<MoveToCartResult> {
  const payload: { variant_id?: string; quantity?: number } = {};
  if (body?.variant_id) payload.variant_id = body.variant_id;
  if (typeof body?.quantity === "number") payload.quantity = body.quantity;
  const res = await client.post<ApiEnvelope<MoveToCartResult>>(
    `${CART_BASE}/saved/${encodeURIComponent(productId)}/move-to-cart`,
    payload,
    { signal },
  );
  return unwrapData(res.data);
}

export async function removeSavedItem(
  client: AxiosInstance,
  productId: string,
  signal?: AbortSignal,
): Promise<void> {
  await client.delete(`${CART_BASE}/saved/${encodeURIComponent(productId)}`, {
    signal,
  });
}

export async function mergeGuestCart(
  client: AxiosInstance,
  cartToken: string,
  signal?: AbortSignal,
): Promise<MergeCartResult> {
  const res = await client.post<ApiEnvelope<MergeCartResult>>(
    `${CART_BASE}/merge`,
    { cart_token: cartToken },
    { signal },
  );
  return unwrapData(res.data);
}
