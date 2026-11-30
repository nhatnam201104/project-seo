import { describe, expect, it } from "vitest";
import { BRAND_ENDPOINTS } from "~/features/admin-brands/api/brand.endpoints";
import {
  brandInitials,
  isValidBrandLogoUrl,
  parseAdminBrandQuery,
} from "~/features/admin-brands/lib/brand-meta";
import {
  brandFormSchema,
  brandIdSchema,
  brandInputSchema,
} from "~/features/admin-brands/validation/brand.schema";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

const validForm = {
  name: "  Ray-Ban  ",
  logo_url: "",
  info: "",
  meta_title: "",
  meta_description: "",
  status: "ACTIVE" as const,
};

describe("brandFormSchema & brandInputSchema", () => {
  it("chấp nhận dữ liệu hợp lệ và chuẩn hóa chuỗi rỗng thành null", () => {
    const parsed = brandInputSchema.parse(validForm);
    expect(parsed).toEqual({
      name: "Ray-Ban",
      logo_url: null,
      info: null,
      meta_title: null,
      meta_description: null,
      status: "ACTIVE",
    });
  });

  it("chấp nhận đầy đủ logo_url http/https/đường dẫn gốc và status INACTIVE", () => {
    for (const logoUrl of [
      "https://cdn.projectsale.vn/brands/ray-ban.webp",
      "http://localhost:8081/uploads/ray-ban.png",
      "/images/brands/ray-ban.svg",
    ]) {
      const parsed = brandInputSchema.parse({
        ...validForm,
        logo_url: logoUrl,
        info: "  Thương hiệu mắt kính biểu tượng  ",
        meta_title: " Mắt kính Ray-Ban chính hãng ",
        meta_description: " Bộ sưu tập kính Ray-Ban ",
        status: "INACTIVE",
      });
      expect(parsed.logo_url).toBe(logoUrl);
      expect(parsed.info).toBe("Thương hiệu mắt kính biểu tượng");
      expect(parsed.meta_title).toBe("Mắt kính Ray-Ban chính hãng");
      expect(parsed.meta_description).toBe("Bộ sưu tập kính Ray-Ban");
      expect(parsed.status).toBe("INACTIVE");
    }
  });

  it("từ chối tên rỗng, chỉ có khoảng trắng hoặc vượt quá 120 ký tự", () => {
    expect(brandFormSchema.safeParse({ ...validForm, name: "   " }).success).toBe(
      false,
    );
    expect(
      brandFormSchema.safeParse({ ...validForm, name: "a".repeat(121) }).success,
    ).toBe(false);
    expect(
      brandFormSchema.safeParse({ ...validForm, name: "a".repeat(120) }).success,
    ).toBe(true);
  });

  it("chặn logo_url không an toàn hoặc vượt quá 255 ký tự", () => {
    for (const badUrl of [
      "javascript:alert(1)",
      "data:image/png;base64,abc",
      "ftp://cdn.projectsale.vn/logo.png",
      "https://cdn.projectsale.vn/has space.png",
      `/${"a".repeat(255)}`,
    ]) {
      expect(
        brandFormSchema.safeParse({ ...validForm, logo_url: badUrl }).success,
      ).toBe(false);
      expect(isValidBrandLogoUrl(badUrl)).toBe(false);
    }
  });

  it("kiểm tra giới hạn info (5000), meta_title (160) và meta_description (255)", () => {
    expect(
      brandFormSchema.safeParse({ ...validForm, info: "a".repeat(5001) }).success,
    ).toBe(false);
    expect(
      brandFormSchema.safeParse({ ...validForm, meta_title: "a".repeat(161) })
        .success,
    ).toBe(false);
    expect(
      brandFormSchema.safeParse({
        ...validForm,
        meta_description: "a".repeat(256),
      }).success,
    ).toBe(false);
  });

  it("chỉ chấp nhận status ACTIVE và INACTIVE", () => {
    expect(
      brandFormSchema.safeParse({ ...validForm, status: "ACTIVE" }).success,
    ).toBe(true);
    expect(
      brandFormSchema.safeParse({ ...validForm, status: "INACTIVE" }).success,
    ).toBe(true);
    expect(
      brandFormSchema.safeParse({ ...validForm, status: "PENDING" }).success,
    ).toBe(false);
    expect(
      brandFormSchema.safeParse({ ...validForm, status: "UNACTIVE" }).success,
    ).toBe(false);
  });

  it("xác thực UUID, endpoints không có prefix /admin và hàm tiện ích query/initials", () => {
    expect(brandIdSchema.safeParse(VALID_UUID).success).toBe(true);
    expect(brandIdSchema.safeParse("not-uuid").success).toBe(false);

    expect(BRAND_ENDPOINTS.collection).toBe("/brands");
    expect(BRAND_ENDPOINTS.byId(VALID_UUID)).toBe(`/brands/id/${VALID_UUID}`);
    expect(BRAND_ENDPOINTS.bySlug("ray-ban")).toBe("/brands/ray-ban");
    expect(BRAND_ENDPOINTS.item(VALID_UUID)).toBe(`/brands/${VALID_UUID}`);

    expect(brandInitials("Gentle Monster")).toBe("GM");
    expect(brandInitials("Oakley")).toBe("OA");
    expect(brandInitials("")).toBe("BR");

    const parsed = parseAdminBrandQuery(
      new URL(
        "http://localhost/admin/brands?q=ray&status=inactive&sort=updatedAt,desc&page=2&size=50",
      ),
    );
    expect(parsed).toEqual({
      q: "ray",
      status: "INACTIVE",
      sort: "updatedAt,desc",
      page: 2,
      apiPage: 1,
      size: 50,
    });

    const fallback = parseAdminBrandQuery(
      new URL(
        "http://localhost/admin/brands?status=PENDING&sort=hack,asc&page=-5&size=999",
      ),
    );
    expect(fallback).toEqual({
      q: "",
      status: "",
      sort: "name,asc",
      page: 1,
      apiPage: 0,
      size: 20,
    });
  });
});
