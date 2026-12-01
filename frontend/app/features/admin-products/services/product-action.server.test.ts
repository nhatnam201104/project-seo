import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import type { ApiError } from "~/core/api";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { AuthUser } from "~/features/auth/api/auth.types";
import * as authServer from "~/lib/auth.server";
import type { ServerApiContext } from "~/lib/http.server";
import {
  action as adminProductsAction,
  loader as adminProductsLoader,
  meta as adminProductsMeta,
} from "~/routes/admin.products";
import * as productApi from "../api/product.api";
import { handleProductAction } from "./product-action.server";

const PRODUCT_ID = "11111111-1111-4111-8111-000000000001";
const CATEGORY_ID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000011";
const BRAND_ID = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";

const VALID_PAYLOAD = {
  name: "Gọng kính tròn mới",
  category_id: CATEGORY_ID,
  brand_id: BRAND_ID,
  description: "Mô tả",
  thumbnail_url: "/landing/panel-shell-800.webp",
  warranty_months: 12,
  gender: "UNISEX",
  has_lens: false,
  face_tags: ["Mặt tròn"],
  meta_title: "",
  meta_description: "",
  og_image: "",
  status: "ACTIVE",
  images: [],
  variants: [
    {
      id: "",
      sku: "PS-NEW-001",
      color: "Đen",
      size: "48□20",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      price: 1290000,
      stock_qty: 5,
    },
  ],
};

function makeAuth(): ServerApiContext & { user: AuthUser } {
  return {
    client: {} as ServerApiContext["client"],
    user: {
      id: "admin-1",
      email: "admin@projectsale.vn",
      full_name: "Admin",
      phone: null,
      role: "ADMIN",
    },
    isAuthenticated: true,
    getTokens: () => ({ accessToken: "tok", refreshToken: "ref" }),
    commit: vi.fn().mockResolvedValue(null),
  };
}

function makeFormRequest(url: string, fields: Record<string, string>): Request {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    form.set(k, v);
  }
  return new Request(url, { method: "POST", body: form });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("handleProductAction", () => {
  it("creates a product and redirects with notice=created keeping filters", async () => {
    const createSpy = vi
      .spyOn(productApi, "createProduct")
      .mockResolvedValue({ id: PRODUCT_ID } as never);
    const auth = makeAuth();

    const response = (await handleProductAction(
      makeFormRequest(
        "http://localhost/admin/products?q=titan&status=ACTIVE&edit=old",
        {
          intent: "create",
          payload: JSON.stringify(VALID_PAYLOAD),
        },
      ),
      auth,
    )) as Response;

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe(
      "/admin/products?q=titan&status=ACTIVE&notice=created",
    );
  });

  it("returns 409 with SKU conflict details on update failure", async () => {
    const conflictError: ApiError = {
      status: 409,
      message: "Mã SKU đã tồn tại trong hệ thống",
      detailMessage: "SKU trùng lặp: PS-NEW-001",
    };
    vi.spyOn(productApi, "updateProduct").mockRejectedValue(conflictError);
    const auth = makeAuth();

    const result = await handleProductAction(
      makeFormRequest("http://localhost/admin/products", {
        intent: "update",
        id: PRODUCT_ID,
        payload: JSON.stringify(VALID_PAYLOAD),
      }),
      auth,
    );

    expect(result).toMatchObject({
      init: { status: 409 },
      data: {
        intent: "update",
        targetId: PRODUCT_ID,
        error: "Mã SKU đã tồn tại trong hệ thống: SKU trùng lặp: PS-NEW-001",
      },
    });
  });

  it("soft-deletes a product and redirects with notice=deleted", async () => {
    const deleteSpy = vi
      .spyOn(productApi, "deleteProduct")
      .mockResolvedValue(undefined);
    const auth = makeAuth();

    const response = (await handleProductAction(
      makeFormRequest("http://localhost/admin/products?page=2", {
        intent: "delete",
        id: PRODUCT_ID,
      }),
      auth,
    )) as Response;

    expect(deleteSpy).toHaveBeenCalledWith(
      auth.client,
      PRODUCT_ID,
      expect.any(AbortSignal),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe(
      "/admin/products?page=2&notice=deleted",
    );
  });

  it("returns 400 with fieldErrors when payload fails validation", async () => {
    const auth = makeAuth();
    const result = await handleProductAction(
      makeFormRequest("http://localhost/admin/products", {
        intent: "create",
        payload: JSON.stringify({ ...VALID_PAYLOAD, name: "", variants: [] }),
      }),
      auth,
    );

    expect(result).toMatchObject({
      init: { status: 400 },
      data: {
        intent: "create",
        fieldErrors: expect.objectContaining({
          name: expect.any(String),
          variants: expect.any(String),
        }),
      },
    });
  });
});

describe("admin.products route guards and meta", () => {
  it("emits noindex, nofollow meta", () => {
    expect(adminProductsMeta({} as never)).toEqual([
      { title: "Quản lý sản phẩm — ProjectSale Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ]);
  });

  it("requires admin in loader and loads product detail when ?edit is present", async () => {
    const auth = makeAuth();
    const requireSpy = vi
      .spyOn(authServer, "requireAdmin")
      .mockResolvedValue(auth);
    vi.spyOn(productApi, "listProducts").mockResolvedValue({
      content: [],
      number: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });
    vi.spyOn(categoryApi, "getAdminCategoryTree").mockResolvedValue([]);
    vi.spyOn(brandApi, "listBrands").mockResolvedValue({
      content: [],
      number: 0,
      size: 100,
      totalElements: 0,
      totalPages: 0,
    });
    const detailSpy = vi
      .spyOn(productApi, "getProductById")
      .mockResolvedValue({ id: PRODUCT_ID, slug: "gong-kinh-tron" } as never);

    const res = await adminProductsLoader({
      request: new Request(
        `http://localhost/admin/products?edit=${PRODUCT_ID}`,
      ),
      context: {},
      params: {},
    } as never);

    expect(requireSpy).toHaveBeenCalledTimes(1);
    expect(detailSpy).toHaveBeenCalledWith(
      auth.client,
      PRODUCT_ID,
      expect.any(AbortSignal),
    );
    expect(res.data.editingProduct).toMatchObject({
      id: PRODUCT_ID,
      slug: "gong-kinh-tron",
    });
  });

  it("enforces requireAdmin in action", async () => {
    const redirectResponse = new Response(null, {
      status: 302,
      headers: { Location: "/login" },
    });
    vi.spyOn(authServer, "requireAdmin").mockRejectedValue(redirectResponse);

    await expect(
      adminProductsAction({
        request: new Request("http://localhost/admin/products", {
          method: "POST",
        }),
        context: {},
        params: {},
      } as never),
    ).rejects.toBe(redirectResponse);
  });
});
