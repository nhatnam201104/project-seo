import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import type { ApiError } from "~/core/api";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import * as productApi from "~/features/admin-products/api/product.api";
import * as cartApi from "~/features/cart/api/cart.api";
import {
  EMPTY_CART_DETAIL,
  EMPTY_CART_SUMMARY,
  type CartDetail,
  type CartSummary,
  type SavedItem,
} from "~/features/cart/api/cart.types";
import * as authServer from "~/lib/auth.server";
import {
  CART_COOKIE_MAX_AGE,
  CART_COOKIE_NAME,
  clearCartToken,
  isValidCartToken,
  readCartToken,
  serializeCartToken,
} from "~/lib/cart-cookie.server";
import * as httpServer from "~/lib/http.server";
import { loader as rootLoader } from "~/root";
import { action as apiCartAction, loader as apiCartLoader } from "~/routes/api.cart";
import {
  headers as cartHeaders,
  loader as cartLoader,
  meta as cartMeta,
} from "~/routes/cart";

const VALID_UUID_V4 = "550e8400-e29b-41d4-a716-446655440000";

const SAMPLE_CART: CartDetail = {
  id: null,
  cart_token: VALID_UUID_V4,
  currency: "VND",
  items: [
    {
      item_id: "9f8e7d6c-5b4a-4321-8765-abcdef012345",
      product_id: "11111111-2222-4333-8444-555555555555",
      product_slug: "gong-kinh-tron-acetate-titanium",
      product_name: "Gọng kính tròn Acetate Titanium",
      brand_name: "ProjectSale Studio",
      thumbnail_url: "/landing/panel-shell-800.webp",
      variant_id: "66666666-7777-4888-8999-000000000000",
      sku: "PS-AT-BLK-4820",
      color: "Đen bóng",
      size: "48–20",
      material: "Acetate",
      lens_option: "Tròng lọc ánh sáng xanh",
      variant_label: "Đen bóng / 48–20 / Tròng lọc ánh sáng xanh",
      quantity: 2,
      unit_price: 1290000,
      line_total: 2580000,
      available_stock: 10,
      issue: null,
      issue_message: null,
    },
  ],
  item_count: 1,
  total_quantity: 2,
  subtotal: 2580000,
  discount_amount: 0,
  estimated_total: 2580000,
  applied_promotion: null,
  promotion_notice: null,
  has_issues: false,
  can_checkout: true,
  updated_at: "2026-12-01T10:35:00Z",
};

const SAMPLE_SUMMARY: CartSummary = {
  cart_token: VALID_UUID_V4,
  item_count: 1,
  total_quantity: 2,
  estimated_total: 2580000,
  has_issues: false,
  can_checkout: true,
};

const SAMPLE_SAVED: SavedItem = {
  id: "77777777-8888-4999-8aaa-bbbbbbbbbbbb",
  product_id: "11111111-2222-4333-8444-555555555555",
  product_slug: "gong-kinh-tron-acetate-titanium",
  product_name: "Gọng kính tròn Acetate Titanium",
  brand_name: "ProjectSale Studio",
  thumbnail_url: "/landing/panel-shell-800.webp",
  variant_id: "66666666-7777-4888-8999-000000000000",
  sku: "PS-AT-BLK-4820",
  color: "Đen bóng",
  size: "48–20",
  lens_option: "Tròng lọc ánh sáng xanh",
  variant_label: "Đen bóng / 48–20 / Tròng lọc ánh sáng xanh",
  unit_price: 1290000,
  in_stock: true,
  available_stock: 10,
  status: "AVAILABLE",
  saved_at: "2026-12-01T10:36:00Z",
};

function makeAuth(authenticated: boolean) {
  return {
    client: {} as never,
    user: authenticated
      ? {
          id: "u-1",
          email: "member@example.com",
          full_name: "Nguyễn An",
          phone: "0901234567",
          role: "USER" as const,
        }
      : null,
    isAuthenticated: authenticated,
    getTokens: () => ({
      accessToken: authenticated ? "access-token" : null,
      refreshToken: authenticated ? "refresh-token" : null,
    }),
    commit: vi.fn().mockResolvedValue(null),
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("cart-cookie.server", () => {
  it("validates UUID v4 strictly and serializes 14-day HttpOnly SameSite=Lax cookie", () => {
    expect(isValidCartToken(VALID_UUID_V4)).toBe(true);
    expect(isValidCartToken("invalid-token")).toBe(false);
    expect(isValidCartToken("550e8400-e29b-11d4-a716-446655440000")).toBe(false);

    const serialized = serializeCartToken(VALID_UUID_V4);
    expect(serialized).toContain(`${CART_COOKIE_NAME}=${VALID_UUID_V4}`);
    expect(serialized).toContain("HttpOnly");
    expect(serialized).toContain("SameSite=Lax");
    expect(serialized).toContain("Path=/");
    expect(serialized).toContain(`Max-Age=${CART_COOKIE_MAX_AGE}`);

    const cleared = clearCartToken();
    expect(cleared).toContain(`${CART_COOKIE_NAME}=`);
    expect(cleared).toContain("Max-Age=0");
  });

  it("reads valid cookie and flags tampered cookie as invalid", () => {
    const validReq = new Request("http://localhost:3000/cart", {
      headers: { Cookie: `foo=bar; ${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
    });
    expect(readCartToken(validReq)).toEqual({
      token: VALID_UUID_V4,
      invalid: false,
    });

    const invalidReq = new Request("http://localhost:3000/cart", {
      headers: { Cookie: `${CART_COOKIE_NAME}=not-a-uuid` },
    });
    expect(readCartToken(invalidReq)).toEqual({
      token: null,
      invalid: true,
    });

    const emptyReq = new Request("http://localhost:3000/cart");
    expect(readCartToken(emptyReq)).toEqual({
      token: null,
      invalid: false,
    });
  });
});

describe("root.tsx SSR cartSummary loader", () => {
  it("loads cartSummary in parallel for guest cookie and refreshes sliding cookie", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    vi.spyOn(categoryApi, "getCategoryTree").mockResolvedValue([]);
    vi.spyOn(cartApi, "getCartSummary").mockResolvedValue({
      data: SAMPLE_SUMMARY,
      cartToken: VALID_UUID_V4,
    });

    const res = await rootLoader({
      request: new Request("http://localhost:3000/products", {
        headers: { Cookie: `${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(res.data.cartSummary.total_quantity).toBe(2);
    const setCookies = new Headers(res.init?.headers).getSetCookie();
    expect(
      setCookies.some((cookie) => cookie.includes(`${CART_COOKIE_NAME}=${VALID_UUID_V4}`)),
    ).toBe(true);
  });

  it("skips cartSummary on /admin routes and fails soft on storefront timeout", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(true));
    const summarySpy = vi
      .spyOn(cartApi, "getCartSummary")
      .mockRejectedValue(new Error("TIMEOUT"));
    vi.spyOn(categoryApi, "getCategoryTree").mockResolvedValue([]);
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);

    const adminRes = await rootLoader({
      request: new Request("http://localhost:3000/admin/products"),
      params: {},
      context: {} as never,
    } as never);
    expect(summarySpy).not.toHaveBeenCalled();
    expect(adminRes.data.cartSummary).toEqual(EMPTY_CART_SUMMARY);

    const homeRes = await rootLoader({
      request: new Request("http://localhost:3000/"),
      params: {},
      context: {} as never,
    } as never);
    expect(summarySpy).toHaveBeenCalledTimes(1);
    expect(homeRes.data.cartSummary).toEqual(EMPTY_CART_SUMMARY);
  });
});

describe("createUserSession guest cart merge", () => {
  it("merges guest cart on login and clears __ps_cart_token cookie", async () => {
    vi.spyOn(httpServer, "createAuthedServerApi").mockReturnValue({} as never);
    const mergeSpy = vi.spyOn(cartApi, "mergeGuestCart").mockResolvedValue({
      cart: SAMPLE_CART,
      merged_items_count: 1,
      adjusted_items_count: 0,
      skipped_items_count: 0,
    });

    const response = await authServer.createUserSession({
      accessToken: "jwt-token",
      refreshToken: "ref-token",
      user: makeAuth(true).user!,
      deviceId: "dev-1",
      redirectTo: "/cart",
      request: new Request("http://localhost:3000/login", {
        headers: { Cookie: `${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
      }),
      context: {} as never,
    });

    expect(mergeSpy).toHaveBeenCalledWith(
      expect.anything(),
      VALID_UUID_V4,
      expect.any(AbortSignal),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/cart");
    const setCookies = response.headers.getSetCookie();
    expect(
      setCookies.some(
        (cookie) =>
          cookie.includes(`${CART_COOKIE_NAME}=`) && cookie.includes("Max-Age=0"),
      ),
    ).toBe(true);
  });

  it("completes login normally when merge service fails (fail-soft)", async () => {
    vi.spyOn(httpServer, "createAuthedServerApi").mockReturnValue({} as never);
    vi.spyOn(cartApi, "mergeGuestCart").mockRejectedValue(
      new Error("Redis temporarily unavailable"),
    );
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await authServer.createUserSession({
      accessToken: "jwt-token",
      refreshToken: "ref-token",
      user: makeAuth(true).user!,
      deviceId: "dev-1",
      redirectTo: "/account",
      request: new Request("http://localhost:3000/login", {
        headers: { Cookie: `${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
      }),
      context: {} as never,
    });

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/account");
    expect(warnSpy).toHaveBeenCalled();
  });
});

describe("Resource Route /api/cart", () => {
  it("loads cart with private no-store header via GET /api/cart", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    vi.spyOn(cartApi, "getCart").mockResolvedValue({
      data: SAMPLE_CART,
      cartToken: VALID_UUID_V4,
    });

    const res = await apiCartLoader({
      request: new Request("http://localhost:3000/api/cart", {
        headers: { Cookie: `${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(res.data.ok).toBe(true);
    if (res.data.ok) {
      expect(res.data.summary?.total_quantity).toBe(2);
    }
    const headers = new Headers(res.init?.headers);
    expect(headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("handles add intent for guest and sets sliding __ps_cart_token cookie", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    vi.spyOn(cartApi, "addCartItem").mockResolvedValue({
      data: SAMPLE_CART,
      cartToken: VALID_UUID_V4,
    });

    const form = new FormData();
    form.set("intent", "add");
    form.set("variantId", "66666666-7777-4888-8999-000000000000");
    form.set("quantity", "2");

    const res = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        body: form,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(res.data.ok).toBe(true);
    const headers = new Headers(res.init?.headers);
    expect(headers.get("Cache-Control")).toBe("private, no-store");
    expect(
      headers
        .getSetCookie()
        .some((c) => c.includes(`${CART_COOKIE_NAME}=${VALID_UUID_V4}`)),
    ).toBe(true);
  });

  it("returns 401 requiresAuth redirectTo on guest save-for-later", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);

    const form = new FormData();
    form.set("intent", "save-for-later");
    form.set("itemId", SAMPLE_CART.items[0]!.item_id);

    const res = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        body: form,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(res.init?.status).toBe(401);
    expect(res.data).toMatchObject({
      ok: false,
      requiresAuth: true,
      redirectTo: "/login?redirectTo=%2Fcart",
    });
  });

  it("preserves 409 INSUFFICIENT_STOCK detailMessage for client rollback", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    const conflictErr: ApiError = {
      status: 409,
      message: "Số lượng vượt quá tồn kho hiện có",
      detailMessage: "available_stock=2",
    };
    vi.spyOn(cartApi, "updateCartItem").mockRejectedValue(conflictErr);

    const form = new FormData();
    form.set("intent", "update");
    form.set("itemId", SAMPLE_CART.items[0]!.item_id);
    form.set("quantity", "5");

    const res = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        body: form,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(res.init?.status).toBe(409);
    expect(res.data).toMatchObject({
      ok: false,
      status: 409,
      detailMessage: "available_stock=2",
    });
  });

  it("preserves guest __ps_cart_token cookie on 400 CART_QUANTITY_INVALID and CART_ITEM_LIMIT_EXCEEDED", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);

    const errors: ApiError[] = [
      { status: 400, message: "Số lượng sản phẩm phải từ 1 đến 99" },
      { status: 400, message: "Giỏ hàng đã đạt giới hạn tối đa 50 sản phẩm" },
    ];

    for (const apiErr of errors) {
      vi.spyOn(cartApi, "addCartItem").mockRejectedValueOnce(apiErr);

      const form = new FormData();
      form.set("intent", "add");
      form.set("variantId", "66666666-7777-4888-8999-000000000000");
      form.set("quantity", "1");

      const res = await apiCartAction({
        request: new Request("http://localhost:3000/api/cart", {
          method: "POST",
          headers: { Cookie: `${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
          body: form,
        }),
        params: {},
        context: {} as never,
      } as never);

      expect(res.init?.status).toBe(400);
      expect(res.data).toMatchObject({ ok: false, status: 400, error: apiErr.message });
      const setCookies = new Headers(res.init?.headers).getSetCookie();
      expect(
        setCookies.some(
          (cookie) =>
            cookie.includes(`${CART_COOKIE_NAME}=`) && cookie.includes("Max-Age=0"),
        ),
      ).toBe(false);
    }
  });

  it("clears guest __ps_cart_token cookie when backend returns 400 INVALID_CART_TOKEN", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    const tokenErr: ApiError = {
      status: 400,
      message: "Mã phiên giỏ hàng không hợp lệ",
    };
    vi.spyOn(cartApi, "addCartItem").mockRejectedValue(tokenErr);

    const form = new FormData();
    form.set("intent", "add");
    form.set("variantId", "66666666-7777-4888-8999-000000000000");
    form.set("quantity", "1");

    const res = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        headers: { Cookie: `${CART_COOKIE_NAME}=${VALID_UUID_V4}` },
        body: form,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(res.init?.status).toBe(400);
    const setCookies = new Headers(res.init?.headers).getSetCookie();
    expect(
      setCookies.some(
        (cookie) =>
          cookie.includes(`${CART_COOKIE_NAME}=`) && cookie.includes("Max-Age=0"),
      ),
    ).toBe(true);
  });
});

describe("/cart SSR route meta, headers, and loader", () => {
  it("exports noindex, nofollow meta and Cache-Control private, no-store header", () => {
    const metaTags = cartMeta({} as never);
    expect(metaTags).toEqual(
      expect.arrayContaining([
        { title: "Giỏ hàng — ProjectSale" },
        {
          name: "description",
          content: "Xem và quản lý giỏ hàng kính mắt của bạn tại ProjectSale.",
        },
        { name: "robots", content: "noindex, nofollow" },
      ]),
    );

    const responseHeaders = cartHeaders({
      loaderHeaders: new Headers({ "Set-Cookie": serializeCartToken(VALID_UUID_V4) }),
      actionHeaders: new Headers(),
      parentHeaders: new Headers(),
      errorHeaders: undefined,
    } as never);
    expect(responseHeaders.get("Cache-Control")).toBe("private, no-store");
    expect(responseHeaders.getSetCookie()).toHaveLength(1);
  });

  it("loads empty guest cart without 401 saved call and fetches recommendations", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    vi.spyOn(httpServer, "createPublicServerApi").mockReturnValue({} as never);
    const savedSpy = vi.spyOn(cartApi, "getSavedItems");
    vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: [],
      number: 0,
      size: 4,
      totalElements: 0,
      totalPages: 0,
    });

    const res = await cartLoader({
      request: new Request("http://localhost:3000/cart"),
      params: {},
      context: {} as never,
    } as never);

    expect(savedSpy).not.toHaveBeenCalled();
    expect(res.data.cart).toEqual(EMPTY_CART_DETAIL);
    expect(res.data.isAuthenticated).toBe(false);
    expect(new Headers(res.init?.headers).get("Cache-Control")).toBe(
      "private, no-store",
    );
  });

  it("loads member cart and savedItems in parallel", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(true));
    vi.spyOn(cartApi, "getCart").mockResolvedValue({
      data: { ...SAMPLE_CART, cart_token: null, id: "cart-uuid-1" },
      cartToken: null,
    });
    vi.spyOn(cartApi, "getSavedItems").mockResolvedValue([SAMPLE_SAVED]);

    const res = await cartLoader({
      request: new Request("http://localhost:3000/cart"),
      params: {},
      context: {} as never,
    } as never);

    expect(res.data.cart.total_quantity).toBe(2);
    expect(res.data.savedItems).toHaveLength(1);
    expect(res.data.isAuthenticated).toBe(true);
  });

  it("handles save-product intent: returns 401 for guest and upserts savedItem for member", async () => {
    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(false));
    const guestForm = new FormData();
    guestForm.set("intent", "save-product");
    guestForm.set("productId", "prod-1");
    guestForm.set("redirectTo", "/products?inStock=true");

    const guestRes = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        body: guestForm,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(guestRes.init?.status).toBe(401);
    expect(guestRes.data).toMatchObject({
      ok: false,
      status: 401,
      requiresAuth: true,
      redirectTo: "/login?redirectTo=%2Fproducts%3FinStock%3Dtrue",
    });

    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(true));
    const saveSpy = vi
      .spyOn(cartApi, "saveProduct")
      .mockResolvedValue(SAMPLE_SAVED);

    const memberForm = new FormData();
    memberForm.set("intent", "save-product");
    memberForm.set("productId", "prod-1");
    memberForm.set("variantId", "var-1");

    const memberRes = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        body: memberForm,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(saveSpy).toHaveBeenCalledWith(
      expect.anything(),
      { product_id: "prod-1", variant_id: "var-1" },
      expect.any(AbortSignal),
    );
    expect(memberRes.data).toMatchObject({
      ok: true,
      savedItem: SAMPLE_SAVED,
    });
  });

  it("preserves extended 9-field applied_promotion in cartLoader and apply-promotion action", async () => {
    const promoCart: CartDetail = {
      ...SAMPLE_CART,
      discount_amount: 200000,
      estimated_total: 2380000,
      applied_promotion: {
        code: "SALE10",
        name: "Giảm 10%",
        type: "PERCENT",
        value: 10,
        min_value: 500000,
        discount_amount: 200000,
        max_discount: 200000,
        scope_type: "ALL",
        eligible_subtotal: 2580000,
      },
    };

    vi.spyOn(authServer, "getAuth").mockResolvedValue(makeAuth(true));
    vi.spyOn(cartApi, "applyCartPromotion").mockResolvedValue({
      data: promoCart,
      cartToken: null,
    });

    const form = new FormData();
    form.set("intent", "apply-promotion");
    form.set("code", "SALE10");

    const actionRes = await apiCartAction({
      request: new Request("http://localhost:3000/api/cart", {
        method: "POST",
        body: form,
      }),
      params: {},
      context: {} as never,
    } as never);

    expect(actionRes.data.ok).toBe(true);
    if (actionRes.data.ok) {
      expect(actionRes.data.cart?.applied_promotion).toMatchObject({
        code: "SALE10",
        max_discount: 200000,
        scope_type: "ALL",
        eligible_subtotal: 2580000,
      });
    }
  });
});
