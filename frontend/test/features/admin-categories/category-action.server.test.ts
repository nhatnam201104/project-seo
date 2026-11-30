// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const categoryApi = vi.hoisted(() => ({
  getAdminCategoryTree: vi.fn(),
  createAdminCategory: vi.fn(),
  updateAdminCategory: vi.fn(),
  deleteAdminCategory: vi.fn(),
}));

const requireAdminMock = vi.hoisted(() => vi.fn());

vi.mock("~/lib/auth.server", () => ({
  requireAdmin: requireAdminMock,
}));
vi.mock("~/features/admin-categories/api/category.api", () => categoryApi);

import {
  handleCategoryAction,
  type CategoryActionData,
} from "~/features/admin-categories/services/category-action.server";
import {
  action as routeAction,
  loader as routeLoader,
} from "~/routes/admin.categories";

const ROOT_ID = "11111111-1111-4111-8111-111111111111";
const CHILD_ID = "22222222-2222-4222-8222-222222222222";

function post(fields: Record<string, string>) {
  return new Request("http://localhost/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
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

describe("handleCategoryAction", () => {
  it("tạo mới thành công với payload snake_case và redirect ?notice=created kèm Set-Cookie", async () => {
    categoryApi.createAdminCategory.mockResolvedValue({ id: ROOT_ID });
    const auth = mockAuth("ps_session=fresh; HttpOnly");

    const res = (await handleCategoryAction(
      post({
        intent: "create",
        name: "  Kính cận  ",
        parent_id: "",
        image_url: "",
        meta_title: " Kính cận SEO ",
        meta_description: "",
        sort_order: "10",
        status: "ACTIVE",
      }),
      auth,
    )) as Response;

    expect(categoryApi.createAdminCategory).toHaveBeenCalledWith(
      expect.anything(),
      {
        name: "Kính cận",
        parent_id: null,
        image_url: null,
        meta_title: "Kính cận SEO",
        meta_description: null,
        sort_order: 10,
        status: "ACTIVE",
      },
      expect.anything(),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/admin/categories?notice=created");
    expect(res.headers.get("Set-Cookie")).toBe("ps_session=fresh; HttpOnly");
  });

  it("cập nhật thành công và redirect ?notice=updated", async () => {
    categoryApi.updateAdminCategory.mockResolvedValue({ id: CHILD_ID });

    const res = (await handleCategoryAction(
      post({
        intent: "update",
        id: CHILD_ID,
        name: "Gọng titan mới",
        parent_id: ROOT_ID,
        image_url: "/images/titan.jpg",
        meta_title: "",
        meta_description: "",
        sort_order: "5",
        status: "UNACTIVE",
      }),
      mockAuth(),
    )) as Response;

    expect(categoryApi.updateAdminCategory).toHaveBeenCalledWith(
      expect.anything(),
      CHILD_ID,
      {
        name: "Gọng titan mới",
        parent_id: ROOT_ID,
        image_url: "/images/titan.jpg",
        meta_title: null,
        meta_description: null,
        sort_order: 5,
        status: "UNACTIVE",
      },
      expect.anything(),
    );
    expect(res.headers.get("Location")).toBe("/admin/categories?notice=updated");
  });

  it("xóa thành công và redirect ?notice=deleted", async () => {
    categoryApi.deleteAdminCategory.mockResolvedValue(undefined);

    const res = (await handleCategoryAction(
      post({ intent: "delete", id: CHILD_ID }),
      mockAuth(),
    )) as Response;

    expect(categoryApi.deleteAdminCategory).toHaveBeenCalledWith(
      expect.anything(),
      CHILD_ID,
      expect.anything(),
    );
    expect(res.headers.get("Location")).toBe("/admin/categories?notice=deleted");
  });

  it("trả về 400 và fieldErrors khi form sai (không gọi API)", async () => {
    const res = (await handleCategoryAction(
      post({
        intent: "create",
        name: "   ",
        parent_id: "bad-uuid",
        image_url: "javascript:alert(1)",
        meta_title: "",
        meta_description: "",
        sort_order: "10000",
        status: "ACTIVE",
      }),
      mockAuth(),
    )) as unknown as { data: CategoryActionData; init: { status: number } };

    expect(res.init.status).toBe(400);
    expect(res.data.intent).toBe("create");
    expect(res.data.fieldErrors.name).toBeTruthy();
    expect(res.data.fieldErrors.parent_id).toBeTruthy();
    expect(res.data.fieldErrors.image_url).toBeTruthy();
    expect(res.data.fieldErrors.sort_order).toBeTruthy();
    expect(categoryApi.createAdminCategory).not.toHaveBeenCalled();
  });

  it("trả về 409 khi xóa danh mục còn con (CATEGORY_HAS_CHILDREN)", async () => {
    categoryApi.deleteAdminCategory.mockRejectedValue({
      status: 409,
      message: "Danh mục còn danh mục con, hãy xóa hoặc chuyển chúng trước",
    });

    const res = (await handleCategoryAction(
      post({ intent: "delete", id: ROOT_ID }),
      mockAuth(),
    )) as unknown as { data: CategoryActionData; init: { status: number } };

    expect(res.init.status).toBe(409);
    expect(res.data.intent).toBe("delete");
    expect(res.data.targetId).toBe(ROOT_ID);
    expect(res.data.error).toBe(
      "Danh mục còn danh mục con, hãy xóa hoặc chuyển chúng trước",
    );
  });

  it("trả về 422 khi backend từ chối độ sâu vượt 3 cấp", async () => {
    categoryApi.updateAdminCategory.mockRejectedValue({
      status: 422,
      message: "Danh mục chỉ được tối đa 3 cấp",
    });

    const res = (await handleCategoryAction(
      post({
        intent: "update",
        id: CHILD_ID,
        name: "Gọng titan",
        parent_id: ROOT_ID,
        image_url: "",
        meta_title: "",
        meta_description: "",
        sort_order: "0",
        status: "ACTIVE",
      }),
      mockAuth(),
    )) as unknown as { data: CategoryActionData; init: { status: number } };

    expect(res.init.status).toBe(422);
    expect(res.data.error).toBe("Danh mục chỉ được tối đa 3 cấp");
  });

  it("từ chối intent không hợp lệ hoặc thiếu id UUID khi update/delete", async () => {
    const badIntent = (await handleCategoryAction(
      post({ intent: "unknown" }),
      mockAuth(),
    )) as unknown as { data: CategoryActionData; init: { status: number } };
    expect(badIntent.init.status).toBe(400);

    const badDeleteId = (await handleCategoryAction(
      post({ intent: "delete", id: "not-a-uuid" }),
      mockAuth(),
    )) as unknown as { data: CategoryActionData; init: { status: number } };
    expect(badDeleteId.init.status).toBe(400);
    expect(categoryApi.deleteAdminCategory).not.toHaveBeenCalled();
  });
});

describe("routes/admin.categories loader & action", () => {
  it("loader gọi requireAdmin và tải cây danh mục admin", async () => {
    const tree = [{ id: ROOT_ID, name: "Kính cận", children: [] }];
    categoryApi.getAdminCategoryTree.mockResolvedValue(tree);

    const res = (await routeLoader({
      request: new Request("http://localhost/admin/categories"),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/categories"),
      pattern: "/admin/categories",
    })) as unknown as { data: { tree: unknown[]; loadError: string | null } };

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(categoryApi.getAdminCategoryTree).toHaveBeenCalledOnce();
    expect(res.data).toEqual({ tree, loadError: null });
  });

  it("action gọi requireAdmin trước khi xử lý intent", async () => {
    categoryApi.deleteAdminCategory.mockResolvedValue(undefined);

    const res = (await routeAction({
      request: post({ intent: "delete", id: ROOT_ID }),
      params: {},
      context: {} as never,
      url: new URL("http://localhost/admin/categories"),
      pattern: "/admin/categories",
    })) as Response;

    expect(requireAdminMock).toHaveBeenCalledOnce();
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/admin/categories?notice=deleted");
  });
});
