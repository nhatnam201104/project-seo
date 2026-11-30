import { URLSearchParams as NodeURLSearchParams } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const brandApi = vi.hoisted(() => ({
  listBrands: vi.fn(),
  createBrand: vi.fn(),
  updateBrand: vi.fn(),
  deleteBrand: vi.fn(),
}));

const requireAdminMock = vi.hoisted(() => vi.fn());

vi.mock("~/lib/auth.server", () => ({
  requireAdmin: requireAdminMock,
}));
vi.mock("~/features/admin-brands/api/brand.api", () => brandApi);

import {
  handleBrandAction,
  type BrandActionData,
} from "~/features/admin-brands/services/brand-action.server";
import {
  action as adminBrandsAction,
  loader as adminBrandsLoader,
  meta as adminBrandsMeta,
} from "~/routes/admin.brands";
import {
  loader as adminCatalogLoader,
  meta as adminCatalogMeta,
} from "~/routes/admin.catalog";

const BRAND_ID = "550e8400-e29b-41d4-a716-446655440000";

function post(
  fields: Record<string, string>,
  url = "http://localhost/admin/brands",
) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new NodeURLSearchParams(fields).toString(),
  });
}

function mockAuth(cookie: string | null = null) {
  return {
    client: {},
    user: { id: "admin-1", email: "admin@test.local", role: "ADMIN" },
    commit: vi.fn(async () => cookie),
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminMock.mockResolvedValue(mockAuth());
});

describe("handleBrandAction", () => {
  it("tạo mới thành công không gửi slug và redirect ?notice=created kèm Set-Cookie", async () => {
    brandApi.createBrand.mockResolvedValue({ id: BRAND_ID });
    const auth = mockAuth("ps_session=fresh; HttpOnly");

    const res = (await handleBrandAction(
      post(
        {
          intent: "create",
          name: "  Ray-Ban  ",
          logo_url: "https://cdn.projectsale.vn/brands/ray-ban.webp",
          info: "  Kính biểu tượng  ",
          meta_title: " Ray-Ban chính hãng ",
          meta_description: "",
          status: "ACTIVE",
        },
        "http://localhost/admin/brands?q=ray&status=ACTIVE",
      ),
      auth,
    )) as Response;

    expect(brandApi.createBrand).toHaveBeenCalledWith(
      expect.anything(),
      {
        name: "Ray-Ban",
        logo_url: "https://cdn.projectsale.vn/brands/ray-ban.webp",
        info: "Kính biểu tượng",
        meta_title: "Ray-Ban chính hãng",
        meta_description: null,
        status: "ACTIVE",
      },
      expect.anything(),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe(
      "/admin/brands?q=ray&status=ACTIVE&notice=created",
    );
    expect(res.headers.get("Set-Cookie")).toBe("ps_session=fresh; HttpOnly");
  });

  it("cập nhật thành công và redirect ?notice=updated", async () => {
    brandApi.updateBrand.mockResolvedValue({ id: BRAND_ID });

    const res = (await handleBrandAction(
      post({
        intent: "update",
        id: BRAND_ID,
        name: "Ray-Ban Official",
        logo_url: "/images/brands/ray-ban.png",
        info: "",
        meta_title: "",
        meta_description: "",
        status: "INACTIVE",
      }),
      mockAuth(),
    )) as Response;

    expect(brandApi.updateBrand).toHaveBeenCalledWith(
      expect.anything(),
      BRAND_ID,
      {
        name: "Ray-Ban Official",
        logo_url: "/images/brands/ray-ban.png",
        info: null,
        meta_title: null,
        meta_description: null,
        status: "INACTIVE",
      },
      expect.anything(),
    );
    expect(res.headers.get("Location")).toBe("/admin/brands?notice=updated");
  });

  it("xóa thành công và redirect ?notice=deleted", async () => {
    brandApi.deleteBrand.mockResolvedValue(undefined);

    const res = (await handleBrandAction(
      post({ intent: "delete", id: BRAND_ID }),
      mockAuth(),
    )) as Response;

    expect(brandApi.deleteBrand).toHaveBeenCalledWith(
      expect.anything(),
      BRAND_ID,
      expect.anything(),
    );
    expect(res.headers.get("Location")).toBe("/admin/brands?notice=deleted");
  });

  it("trả về 400 và fieldErrors khi dữ liệu form không hợp lệ", async () => {
    const res = (await handleBrandAction(
      post({
        intent: "create",
        name: "   ",
        logo_url: "javascript:alert(1)",
        info: "",
        meta_title: "",
        meta_description: "",
        status: "PENDING",
      }),
      mockAuth(),
    )) as unknown as { data: BrandActionData; init: { status: number } };

    expect(res.init.status).toBe(400);
    expect(res.data.intent).toBe("create");
    expect(res.data.fieldErrors.name).toBeTruthy();
    expect(res.data.fieldErrors.logo_url).toBeTruthy();
    expect(res.data.fieldErrors.status).toBeTruthy();
    expect(brandApi.createBrand).not.toHaveBeenCalled();
  });

  it("trả về 409 khi xóa brand đang còn sản phẩm liên kết (BRAND_IN_USE)", async () => {
    brandApi.deleteBrand.mockRejectedValue({
      status: 409,
      message: "Không thể xóa thương hiệu đang còn sản phẩm liên kết",
    });

    const res = (await handleBrandAction(
      post({ intent: "delete", id: BRAND_ID }),
      mockAuth(),
    )) as unknown as { data: BrandActionData; init: { status: number } };

    expect(res.init.status).toBe(409);
    expect(res.data.intent).toBe("delete");
    expect(res.data.targetId).toBe(BRAND_ID);
    expect(res.data.error).toBe(
      "Không thể xóa thương hiệu đang còn sản phẩm liên kết",
    );
  });

  it("xử lý lỗi mạng gọn gàng không crash khi tạo/xóa", async () => {
    brandApi.createBrand.mockRejectedValue(new Error("Network Error"));

    const res = (await handleBrandAction(
      post({
        intent: "create",
        name: "Oakley",
        logo_url: "",
        info: "",
        meta_title: "",
        meta_description: "",
        status: "ACTIVE",
      }),
      mockAuth(),
    )) as unknown as { data: BrandActionData; init: { status: number } };

    expect(res.init.status).toBe(500);
    expect(res.data.error).toBe("Đã xảy ra lỗi. Vui lòng thử lại.");
  });
});

describe("routes/admin.brands & routes/admin.catalog", () => {
  it("xuất meta noindex, nofollow cho /admin/brands và /admin/catalog", () => {
    expect(adminBrandsMeta({} as never)).toEqual([
      { title: "Quản lý thương hiệu — ProjectSale Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ]);
    expect(adminCatalogMeta({} as never)).toEqual([
      { title: "Quản lý thương hiệu — ProjectSale Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ]);
  });

  it("loader /admin/brands gọi requireAdmin và truyền đúng bộ lọc sang listBrands", async () => {
    const pageData = {
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 1,
      size: 10,
    };
    brandApi.listBrands.mockResolvedValue(pageData);

    const res = (await adminBrandsLoader({
      request: new Request(
        "http://localhost/admin/brands?q=ray&status=INACTIVE&sort=createdAt,desc&page=2&size=10",
      ),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/brands"),
      pattern: "/admin/brands",
    })) as unknown as {
      data: { pageData: unknown; loadError: string | null };
    };

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(brandApi.listBrands).toHaveBeenCalledWith(
      expect.anything(),
      {
        q: "ray",
        status: "INACTIVE",
        sort: "createdAt,desc",
        page: 1,
        size: 10,
      },
      expect.anything(),
    );
    expect(res.data.pageData).toEqual(pageData);
    expect(res.data.loadError).toBeNull();
  });

  it("loader /admin/brands chuyển hướng về /login khi API trả 401", async () => {
    requireAdminMock.mockResolvedValue(
      mockAuth("ps_session=; Max-Age=0; HttpOnly"),
    );
    brandApi.listBrands.mockRejectedValue({
      status: 401,
      message: "Unauthorized",
    });

    let thrown: unknown;
    try {
      await adminBrandsLoader({
        request: new Request("http://localhost/admin/brands"),
        params: {},
        context: {} as never,
        url: new URL("http://localhost/admin/brands"),
        pattern: "/admin/brands",
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Response);
    const response = thrown as Response;
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe(
      "/login?redirectTo=%2Fadmin%2Fbrands",
    );
    expect(response.headers.get("Set-Cookie")).toBe(
      "ps_session=; Max-Age=0; HttpOnly",
    );
  });

  it("action /admin/brands gọi requireAdmin trước khi xử lý intent", async () => {
    brandApi.deleteBrand.mockResolvedValue(undefined);

    const res = (await adminBrandsAction({
      request: post({ intent: "delete", id: BRAND_ID }),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/brands"),
      pattern: "/admin/brands",
    })) as Response;

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/admin/brands?notice=deleted");
  });

  it("loader /admin/catalog yêu cầu requireAdmin và trả 302 sang /admin/brands", async () => {
    requireAdminMock.mockResolvedValue(mockAuth("ps_session=ok; HttpOnly"));

    const res = (await adminCatalogLoader({
      request: new Request("http://localhost/admin/catalog"),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/catalog"),
      pattern: "/admin/catalog",
    })) as Response;

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/admin/brands");
    expect(res.headers.get("Set-Cookie")).toBe("ps_session=ok; HttpOnly");
  });
});
