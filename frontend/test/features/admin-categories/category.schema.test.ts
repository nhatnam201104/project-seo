import { describe, expect, it } from "vitest";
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
  sort_order: "10",
  status: "ACTIVE" as const,
};

describe("categoryFormSchema & categoryInputSchema", () => {
  it("chấp nhận dữ liệu hợp lệ và chuẩn hóa chuỗi rỗng thành null, sort_order sang số", () => {
    const parsed = categoryInputSchema.parse(validForm);
    expect(parsed).toEqual({
      name: "Kính cận",
      parent_id: null,
      image_url: null,
      meta_title: null,
      meta_description: null,
      sort_order: 10,
      status: "ACTIVE",
    });
  });

  it("chấp nhận đầy đủ parent_id UUID, image_url http/https/đường dẫn gốc và sort_order rỗng thành 0", () => {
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
        sort_order: "",
        status: "INACTIVE",
      });
      expect(parsed.parent_id).toBe(VALID_UUID);
      expect(parsed.image_url).toBe(imageUrl);
      expect(parsed.meta_title).toBe("Kính cận chính hãng");
      expect(parsed.meta_description).toBe("Bộ sưu tập kính cận nhẹ");
      expect(parsed.sort_order).toBe(0);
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

  it("chỉ chấp nhận sort_order nguyên từ 0 đến 9999", () => {
    expect(categoryFormSchema.safeParse({ ...validForm, sort_order: "0" }).success).toBe(true);
    expect(categoryFormSchema.safeParse({ ...validForm, sort_order: "9999" }).success).toBe(true);
    for (const badOrder of ["-1", "10000", "1.5", "abc"]) {
      expect(categoryFormSchema.safeParse({ ...validForm, sort_order: badOrder }).success).toBe(
        false,
      );
    }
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

  it("chuẩn hóa toàn bộ CATEGORY_ENDPOINTS về /categories không có prefix /admin", () => {
    expect(CATEGORY_ENDPOINTS.adminCollection).toBe("/categories");
    expect(CATEGORY_ENDPOINTS.adminTree).toBe("/categories/tree");
    expect(CATEGORY_ENDPOINTS.adminItem(VALID_UUID)).toBe(`/categories/${VALID_UUID}`);
  });
});
