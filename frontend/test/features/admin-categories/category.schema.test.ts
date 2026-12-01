import { describe, expect, it, vi } from "vitest";
import type { AxiosInstance } from "~/core/api";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import { CATEGORY_ENDPOINTS } from "~/features/admin-categories/api/category.endpoints";
import {
  categoryFormSchema,
  categoryIdSchema,
  categoryInputSchema,
} from "~/features/admin-categories/validation/category.schema";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

const validForm = {
  name: "  Kính cận  ",
  parent_id: "",
  image_url: "",
  meta_title: "",
  meta_description: "",
  status: "ACTIVE" as const,
};

describe("categoryFormSchema & categoryInputSchema", () => {
  it("chấp nhận dữ liệu hợp lệ, chuẩn hóa chuỗi rỗng thành null và không có sort_order", () => {
    const parsed = categoryInputSchema.parse(validForm);
    expect(parsed).toEqual({
      name: "Kính cận",
      parent_id: null,
      image_url: null,
      meta_title: null,
      meta_description: null,
      status: "ACTIVE",
    });
    expect("sort_order" in parsed).toBe(false);
  });

  it("chấp nhận đầy đủ parent_id UUID và image_url http/https/đường dẫn gốc", () => {
    for (const imageUrl of [
      "https://cdn.example.com/cat/glasses.webp",
      "http://localhost:8081/uploads/a.png",
      "/images/categories/kinh-can.jpg",
    ]) {
      const parsed = categoryInputSchema.parse({
        ...validForm,
        parent_id: ` ${VALID_UUID} `,
        image_url: imageUrl,
        meta_title: " Kính cận chính hãng ",
        meta_description: " Bộ sưu tập kính cận nhẹ ",
        status: "INACTIVE",
      });
      expect(parsed.parent_id).toBe(VALID_UUID);
      expect(parsed.image_url).toBe(imageUrl);
      expect(parsed.meta_title).toBe("Kính cận chính hãng");
      expect(parsed.meta_description).toBe("Bộ sưu tập kính cận nhẹ");
      expect(parsed.status).toBe("INACTIVE");
    }
  });

  it("từ chối tên rỗng, chỉ có khoảng trắng hoặc vượt quá 120 ký tự", () => {
    expect(categoryFormSchema.safeParse({ ...validForm, name: "   " }).success).toBe(false);
    expect(
      categoryFormSchema.safeParse({ ...validForm, name: "a".repeat(121) }).success,
    ).toBe(false);
    expect(
      categoryFormSchema.safeParse({ ...validForm, name: "a".repeat(120) }).success,
    ).toBe(true);
  });

  it("từ chối parent_id không phải UUID", () => {
    const res = categoryFormSchema.safeParse({ ...validForm, parent_id: "not-a-uuid" });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.path).toEqual(["parent_id"]);
    }
  });

  it("chặn URL ảnh không hợp lệ (javascript:, data:, có khoảng trắng, quá 255 ký tự)", () => {
    for (const badUrl of [
      "javascript:alert(1)",
      "data:image/png;base64,abc",
      "ftp://example.com/a.png",
      "https://example.com/has space.png",
      `/${"a".repeat(255)}`,
    ]) {
      const res = categoryFormSchema.safeParse({ ...validForm, image_url: badUrl });
      expect(res.success).toBe(false);
    }
  });

  it("kiểm tra giới hạn meta_title (160) và meta_description (255)", () => {
    expect(
      categoryFormSchema.safeParse({ ...validForm, meta_title: "a".repeat(161) }).success,
    ).toBe(false);
    expect(
      categoryFormSchema.safeParse({ ...validForm, meta_description: "a".repeat(256) }).success,
    ).toBe(false);
  });

  it("chỉ chấp nhận status ACTIVE và INACTIVE", () => {
    expect(categoryFormSchema.safeParse({ ...validForm, status: "INACTIVE" }).success).toBe(true);
    expect(categoryFormSchema.safeParse({ ...validForm, status: "UNACTIVE" }).success).toBe(false);
    expect(categoryFormSchema.safeParse({ ...validForm, status: "PENDING" }).success).toBe(false);
  });

  it("categoryIdSchema xác thực UUID", () => {
    expect(categoryIdSchema.safeParse(VALID_UUID).success).toBe(true);
    expect(categoryIdSchema.safeParse("123").success).toBe(false);
  });

  it("chuẩn hóa toàn bộ CATEGORY_ENDPOINTS đồng nhất với Brand (tách byId và bySlug)", () => {
    expect(CATEGORY_ENDPOINTS.collection).toBe("/categories");
    expect(CATEGORY_ENDPOINTS.tree).toBe("/categories/tree");
    expect(CATEGORY_ENDPOINTS.byId(VALID_UUID)).toBe(`/categories/id/${VALID_UUID}`);
    expect(CATEGORY_ENDPOINTS.bySlug("kinh-can")).toBe("/categories/kinh-can");
    expect(CATEGORY_ENDPOINTS.item(VALID_UUID)).toBe(`/categories/${VALID_UUID}`);
  });

  it("category.api gọi đúng endpoint cho GET collection/tree/byId/bySlug và POST/PUT/DELETE", async () => {
    const get = vi.fn(async (url: string) => {
      if (url === "/categories") {
        return {
          data: {
            error: null,
            data: [],
            pagination: { page: 0, size: 20, totalElements: 0, totalPages: 0 },
          },
        };
      }
      if (url === "/categories/tree") {
        return { data: { error: null, data: [], pagination: null } };
      }
      return { data: { error: null, data: { id: VALID_UUID }, pagination: null } };
    });
    const post = vi.fn(async () => ({
      data: { error: null, data: { id: VALID_UUID }, pagination: null },
    }));
    const put = vi.fn(async () => ({
      data: { error: null, data: { id: VALID_UUID }, pagination: null },
    }));
    const del = vi.fn(async () => ({
      data: { error: null, data: null, pagination: null },
    }));
    const client = { get, post, put, delete: del } as unknown as AxiosInstance;

    await categoryApi.listCategories(client, { q: "kinh", page: 0, size: 12 });
    await categoryApi.getCategoryTree(client);
    await categoryApi.getCategoryById(client, VALID_UUID);
    await categoryApi.getCategoryBySlug(client, "kinh-ram");
    await categoryApi.createAdminCategory(client, {
      name: "Kính râm",
      parent_id: null,
      image_url: null,
      meta_title: null,
      meta_description: null,
      status: "ACTIVE",
    });
    await categoryApi.updateAdminCategory(client, VALID_UUID, {
      name: "Kính râm",
      parent_id: null,
      image_url: null,
      meta_title: null,
      meta_description: null,
      status: "INACTIVE",
    });
    await categoryApi.deleteAdminCategory(client, VALID_UUID);

    expect(get).toHaveBeenNthCalledWith(1, "/categories", {
      params: { q: "kinh", page: 0, size: 12 },
      signal: undefined,
    });
    expect(get).toHaveBeenNthCalledWith(2, "/categories/tree", {
      params: undefined,
      signal: undefined,
    });
    expect(get).toHaveBeenNthCalledWith(3, `/categories/id/${VALID_UUID}`, {
      signal: undefined,
    });
    expect(get).toHaveBeenNthCalledWith(4, "/categories/kinh-ram", {
      signal: undefined,
    });
    expect(post).toHaveBeenCalledWith(
      "/categories",
      expect.not.objectContaining({ sort_order: expect.anything() }),
      { signal: undefined },
    );
    expect(put).toHaveBeenCalledWith(
      `/categories/${VALID_UUID}`,
      expect.not.objectContaining({ sort_order: expect.anything() }),
      { signal: undefined },
    );
    expect(del).toHaveBeenCalledWith(`/categories/${VALID_UUID}`, {
      signal: undefined,
    });
  });
});
