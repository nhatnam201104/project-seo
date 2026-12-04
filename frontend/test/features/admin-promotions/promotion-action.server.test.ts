import { URLSearchParams as NodeURLSearchParams } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const requireAdminMock = vi.hoisted(() => vi.fn());

vi.mock("~/lib/auth.server", () => ({
  requireAdmin: requireAdminMock,
}));

import { handlePromotionAction } from "~/features/admin-promotions/services/promotion-action.server";
import {
  action as adminPromotionsAction,
  loader as adminPromotionsLoader,
  meta as adminPromotionsMeta,
} from "~/routes/admin.promotions";

const PROMO_ID = "eeeeeeee-eeee-4eee-8eee-000000000001";
const CATEGORY_ID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000001";

function createMockClient() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  };
}

function mockAuth(client: ReturnType<typeof createMockClient>, cookie: string | null = null) {
  return {
    client,
    user: { id: "admin-1", email: "admin@projectsale.vn", role: "ADMIN" },
    commit: vi.fn(async () => cookie),
  } as never;
}

function postForm(entries: Array<[string, string]>, url = "http://localhost/admin/promotions") {
  const params = new NodeURLSearchParams();
  for (const [key, value] of entries) {
    params.append(key, value);
  }
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("routes/admin.promotions loader, action & meta", () => {
  it("exports noindex, nofollow meta and expected title", () => {
    expect(adminPromotionsMeta({} as never)).toEqual([
      { title: "Khuyến mãi & Voucher — ProjectSale Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ]);
  });

  it("loads promotions, targetOptions and ?edit= detail via real API client", async () => {
    const client = createMockClient();
    requireAdminMock.mockResolvedValue(mockAuth(client));

    client.get.mockImplementation(async (url: string) => {
      if (url === "/promotions") {
        return {
          data: {
            error: null,
            data: [{ id: PROMO_ID, code: "SALE10" }],
            pagination: { page: 0, size: 20, totalElements: 1, totalPages: 1 },
          },
        };
      }
      if (url === `/promotions/${PROMO_ID}`) {
        return {
          data: {
            error: null,
            data: { id: PROMO_ID, code: "SALE10", targets: [] },
            pagination: null,
          },
        };
      }
      if (url === "/categories/tree") {
        return {
          data: {
            error: null,
            data: [{ id: CATEGORY_ID, name: "Gọng kính", children: [] }],
            pagination: null,
          },
        };
      }
      if (url === "/brands") {
        return {
          data: {
            error: null,
            data: [{ id: "b-1", name: "Atelier Mira" }],
            pagination: { page: 0, size: 100, totalElements: 1, totalPages: 1 },
          },
        };
      }
      if (url === "/products") {
        return {
          data: {
            error: null,
            data: [{ id: "p-1", name: "Gọng kính tròn" }],
            pagination: { page: 0, size: 100, totalElements: 1, totalPages: 1 },
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const res = (await adminPromotionsLoader({
      request: new Request(
        `http://localhost/admin/promotions?q=sale&status=ACTIVE&type=PERCENT&visibility=PUBLIC&edit=${PROMO_ID}`,
      ),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/promotions"),
      pattern: "/admin/promotions",
    })) as unknown as {
      data: {
        items: Array<{ code: string }>;
        pagination: { totalElements: number };
        filters: { q: string; status: string; type: string; visibility: string };
        editing: { id: string } | null;
        targetOptions: {
          categories: Array<{ id: string }>;
          brands: Array<{ id: string }>;
          products: Array<{ id: string; name: string }>;
        };
        loadError: string | null;
      };
    };

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(res.data.items).toHaveLength(1);
    expect(res.data.pagination.totalElements).toBe(1);
    expect(res.data.filters).toMatchObject({
      q: "sale",
      status: "ACTIVE",
      type: "PERCENT",
      visibility: "PUBLIC",
    });
    expect(res.data.editing?.id).toBe(PROMO_ID);
    expect(res.data.targetOptions.categories).toHaveLength(1);
    expect(res.data.targetOptions.brands).toHaveLength(1);
    expect(res.data.targetOptions.products).toHaveLength(1);
    expect(res.data.loadError).toBeNull();
  });

  it("redirects to /login on 401 and returns loadError on non-401 failure", async () => {
    const client401 = createMockClient();
    requireAdminMock.mockResolvedValue(mockAuth(client401, "ps_session=; Max-Age=0; HttpOnly"));
    client401.get.mockRejectedValue({ status: 401, message: "Unauthorized" });

    let thrown: unknown;
    try {
      await adminPromotionsLoader({
        request: new Request("http://localhost/admin/promotions"),
        params: {},
        context: {} as never,
        url: new URL("http://localhost/admin/promotions"),
        pattern: "/admin/promotions",
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Response);
    const redirectRes = thrown as Response;
    expect(redirectRes.status).toBe(302);
    expect(redirectRes.headers.get("Location")).toBe("/login?redirectTo=%2Fadmin%2Fpromotions");

    const client500 = createMockClient();
    requireAdminMock.mockResolvedValue(mockAuth(client500));
    client500.get.mockRejectedValue({ status: 500, message: "Server Error" });

    const errorRes = (await adminPromotionsLoader({
      request: new Request("http://localhost/admin/promotions"),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/promotions"),
      pattern: "/admin/promotions",
    })) as unknown as { data: { items: unknown[]; loadError: string | null } };

    expect(errorRes.data.items).toEqual([]);
    expect(errorRes.data.loadError).toBeTruthy();
  });

  it("handles create, update, toggle-status, delete intents and maps validation and API errors", async () => {
    const client = createMockClient();
    const auth = mockAuth(client);
    requireAdminMock.mockResolvedValue(auth);

    client.post.mockResolvedValue({ data: { error: null, data: { id: PROMO_ID }, pagination: null } });
    client.put.mockResolvedValue({ data: { error: null, data: { id: PROMO_ID }, pagination: null } });
    client.patch.mockResolvedValue({ data: { error: null, data: { id: PROMO_ID }, pagination: null } });
    client.delete.mockResolvedValue({ data: { error: null, data: null, pagination: null } });

    const createRes = (await handlePromotionAction(
      postForm([
        ["intent", "create"],
        ["code", " titan15 "],
        ["name", "Ưu đãi gọng Titan"],
        ["description", ""],
        ["type", "PERCENT"],
        ["value", "15"],
        ["max_discount", "200000"],
        ["min_value", "500000"],
        ["usage_limit", "100"],
        ["per_user_limit", "1"],
        ["start_at", "2026-12-01T00:00:00Z"],
        ["end_at", "2026-12-31T23:59:59Z"],
        ["status", "ACTIVE"],
        ["visibility", "PUBLIC"],
        ["scope_type", "CATEGORY"],
        ["target_ids", CATEGORY_ID],
      ]),
      auth,
    )) as unknown as { data: { ok: boolean; intent: string } };

    expect(createRes.data).toMatchObject({ ok: true, intent: "create" });
    expect(client.post).toHaveBeenCalledWith(
      "/promotions",
      expect.objectContaining({
        code: "TITAN15",
        type: "PERCENT",
        max_discount: 200000,
        scope_type: "CATEGORY",
        target_ids: [CATEGORY_ID],
      }),
      expect.anything(),
    );

    const updateRes = (await handlePromotionAction(
      postForm([
        ["intent", "update"],
        ["id", PROMO_ID],
        ["version", "2"],
        ["code", "SALE10"],
        ["name", "Sale 10 updated"],
        ["description", ""],
        ["type", "PERCENT"],
        ["value", "10"],
        ["max_discount", "200000"],
        ["min_value", "500000"],
        ["usage_limit", "600"],
        ["per_user_limit", "1"],
        ["start_at", "2026-12-01T00:00:00Z"],
        ["end_at", "2026-12-31T23:59:59Z"],
        ["status", "ACTIVE"],
        ["visibility", "PRIVATE"],
        ["scope_type", "ALL"],
      ]),
      auth,
    )) as unknown as { data: { ok: boolean; intent: string } };

    expect(updateRes.data).toMatchObject({ ok: true, intent: "update" });
    expect(client.put).toHaveBeenCalledWith(
      `/promotions/${PROMO_ID}`,
      expect.objectContaining({ version: 2, visibility: "PRIVATE" }),
      expect.anything(),
    );

    const toggleRes = (await handlePromotionAction(
      postForm([
        ["intent", "toggle-status"],
        ["id", PROMO_ID],
        ["status", "INACTIVE"],
      ]),
      auth,
    )) as unknown as { data: { ok: boolean; intent: string } };

    expect(toggleRes.data).toMatchObject({ ok: true, intent: "toggle-status" });
    expect(client.patch).toHaveBeenCalledWith(
      `/promotions/${PROMO_ID}/status`,
      { status: "INACTIVE" },
      expect.anything(),
    );

    const deleteRes = (await adminPromotionsAction({
      request: postForm([
        ["intent", "delete"],
        ["id", PROMO_ID],
      ]),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/promotions"),
      pattern: "/admin/promotions",
    })) as unknown as { data: { ok: boolean; intent: string } };

    expect(deleteRes.data).toMatchObject({ ok: true, intent: "delete" });
    expect(client.delete).toHaveBeenCalledWith(`/promotions/${PROMO_ID}`, expect.anything());

    const invalidRes = (await handlePromotionAction(
      postForm([
        ["intent", "create"],
        ["code", "ab"],
        ["name", ""],
        ["type", "PERCENT"],
        ["value", "0"],
        ["start_at", ""],
        ["end_at", ""],
        ["status", "ACTIVE"],
        ["visibility", "PUBLIC"],
        ["scope_type", "ALL"],
      ]),
      auth,
    )) as unknown as {
      data: { ok: boolean; intent: string; error: string; fieldErrors?: Record<string, string> };
      init: { status: number };
    };

    expect(invalidRes.init.status).toBe(400);
    expect(invalidRes.data.ok).toBe(false);
    expect(invalidRes.data.intent).toBe("create");
    expect(invalidRes.data.fieldErrors?.code).toBeTruthy();

    client.delete.mockRejectedValueOnce({
      status: 409,
      message: "Không thể xóa voucher đang gắn với đơn hàng đang xử lý",
    });

    const conflictDeleteRes = (await handlePromotionAction(
      postForm([
        ["intent", "delete"],
        ["id", PROMO_ID],
      ]),
      auth,
    )) as unknown as {
      data: { ok: boolean; intent: string; error: string };
      init: { status: number };
    };

    expect(conflictDeleteRes.init.status).toBe(409);
    expect(conflictDeleteRes.data).toMatchObject({
      ok: false,
      intent: "delete",
      error: "Không thể xóa voucher đang gắn với đơn hàng đang xử lý",
    });
  });
});
