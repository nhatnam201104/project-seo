import { describe, expect, it } from "vitest";
import { promotionFormSchema } from "~/features/admin-promotions/validation/promotion.schema";

const TARGET_UUID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000001";

const VALID_FORM = {
  code: "TITAN15",
  name: "Ưu đãi gọng Titan",
  description: "Giảm 15% tối đa 200k",
  type: "PERCENT" as const,
  value: "15",
  max_discount: "200000",
  min_value: "500000",
  usage_limit: "100",
  per_user_limit: "1",
  start_at: "2026-12-01T00:00",
  end_at: "2026-12-31T23:59",
  status: "ACTIVE" as const,
  visibility: "PUBLIC" as const,
  scope_type: "ALL" as const,
  target_ids: [] as string[],
};

function firstErrorMessage(input: unknown, field: string): string | undefined {
  const parsed = promotionFormSchema.safeParse(input);
  if (parsed.success) return undefined;
  return parsed.error.issues.find((issue) => issue.path[0] === field)?.message;
}

describe("promotionFormSchema validation", () => {
  it("accepts valid PERCENT ALL and scoped forms", () => {
    expect(promotionFormSchema.safeParse(VALID_FORM).success).toBe(true);
    expect(
      promotionFormSchema.safeParse({
        ...VALID_FORM,
        scope_type: "CATEGORY",
        target_ids: [TARGET_UUID],
      }).success,
    ).toBe(true);
    expect(
      promotionFormSchema.safeParse({
        ...VALID_FORM,
        type: "AMOUNT",
        value: "100000",
        max_discount: "",
        min_value: "0",
        usage_limit: "",
        per_user_limit: "",
      }).success,
    ).toBe(true);
  });

  it("enforces exact frozen Zod error messages for all fields", () => {
    expect(firstErrorMessage({ ...VALID_FORM, code: "ab" }, "code")).toBe(
      "Mã voucher gồm 3–40 ký tự A–Z, 0–9, '-' hoặc '_'",
    );
    expect(firstErrorMessage({ ...VALID_FORM, code: "BAD CODE!" }, "code")).toBe(
      "Mã voucher gồm 3–40 ký tự A–Z, 0–9, '-' hoặc '_'",
    );
    expect(firstErrorMessage({ ...VALID_FORM, name: "   " }, "name")).toBe(
      "Vui lòng nhập tên chiến dịch",
    );
    expect(firstErrorMessage({ ...VALID_FORM, value: "0" }, "value")).toBe(
      "Giá trị giảm phải lớn hơn 0",
    );
    expect(firstErrorMessage({ ...VALID_FORM, type: "PERCENT", value: "101" }, "value")).toBe(
      "Giảm theo % không vượt quá 100",
    );
    expect(
      firstErrorMessage({ ...VALID_FORM, type: "PERCENT", max_discount: "0" }, "max_discount"),
    ).toBe("Giảm tối đa phải lớn hơn 0");
    expect(firstErrorMessage({ ...VALID_FORM, start_at: "" }, "start_at")).toBe(
      "Vui lòng chọn thời gian bắt đầu",
    );
    expect(
      firstErrorMessage(
        { ...VALID_FORM, start_at: "2026-12-10T10:00", end_at: "2026-12-10T10:00" },
        "end_at",
      ),
    ).toBe("Thời gian kết thúc phải sau thời gian bắt đầu");
    expect(
      firstErrorMessage({ ...VALID_FORM, scope_type: "CATEGORY", target_ids: [] }, "target_ids"),
    ).toBe("Vui lòng chọn ít nhất 1 đối tượng áp dụng");
    expect(
      firstErrorMessage(
        { ...VALID_FORM, usage_limit: "5", per_user_limit: "6" },
        "per_user_limit",
      ),
    ).toBe("Lượt mỗi khách không được vượt tổng lượt dùng");
  });
});
