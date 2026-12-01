import { describe, expect, it } from "vitest";
import {
  parseFaceTagsText,
  productFormSchema,
  productIdSchema,
  productInputSchema,
  type ProductFormValues,
} from "./product.schema";

const CATEGORY_ID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000011";
const BRAND_ID = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";

function validForm(overrides: Partial<ProductFormValues> = {}): ProductFormValues {
  return {
    name: "Gọng kính tròn Acetate",
    category_id: CATEGORY_ID,
    brand_id: BRAND_ID,
    description: "Mô tả ngắn",
    thumbnail_url: "/landing/panel-shell-800.webp",
    warranty_months: 12,
    gender: "UNISEX",
    has_lens: false,
    face_tags: ["Mặt tròn", "Mặt vuông"],
    meta_title: "SEO Title",
    meta_description: "SEO Description",
    og_image: "/landing/panel-shell-800.webp",
    status: "ACTIVE",
    images: [
      {
        url: "/landing/panel-shell-800.webp",
        alt: "Ảnh chính",
        sort_order: 0,
      },
    ],
    variants: [
      {
        id: "",
        sku: "PS-TEST-001",
        color: "Đen",
        size: "48□20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        price: 1_290_000,
        stock_qty: 10,
      },
    ],
    ...overrides,
  };
}

describe("productInputSchema", () => {
  it("transforms valid form values into snake_case API payload", () => {
    const parsed = productInputSchema.parse(
      validForm({
        description: "   ",
        thumbnail_url: "",
        gender: "",
        face_tags: ["Mặt tròn", "mặt tròn", "Mặt vuông"],
      }),
    );

    expect(parsed.description).toBeNull();
    expect(parsed.thumbnail_url).toBeNull();
    expect(parsed.gender).toBeNull();
    expect(parsed.face_tags).toEqual(["Mặt tròn", "Mặt vuông"]);
    expect(parsed.variants[0]?.id).toBeNull();
  });

  it("rejects unsafe URLs, invalid SKUs and missing variants", () => {
    expect(
      productFormSchema.safeParse(
        validForm({ thumbnail_url: "javascript:alert(1)" }),
      ).success,
    ).toBe(false);

    expect(
      productFormSchema.safeParse(
        validForm({ og_image: "https://example.com/a b.jpg" }),
      ).success,
    ).toBe(false);

    expect(
      productFormSchema.safeParse(validForm({ variants: [] })).success,
    ).toBe(false);

    expect(
      productFormSchema.safeParse(
        validForm({
          variants: [
            {
              ...validForm().variants[0]!,
              sku: "SKU CÓ KHOẢNG TRẮNG",
            },
          ],
        }),
      ).success,
    ).toBe(false);
  });

  it("rejects duplicate SKUs and duplicate variant attribute combinations", () => {
    const baseVariant = validForm().variants[0]!;

    const dupSku = productFormSchema.safeParse(
      validForm({
        variants: [
          baseVariant,
          { ...baseVariant, sku: "ps-test-001", color: "Xám" },
        ],
      }),
    );
    expect(dupSku.success).toBe(false);

    const dupCombo = productFormSchema.safeParse(
      validForm({
        variants: [
          baseVariant,
          { ...baseVariant, sku: "PS-TEST-002", color: "đen" },
        ],
      }),
    );
    expect(dupCombo.success).toBe(false);
  });

  it("deduplicates comma-separated face tags and validates UUID", () => {
    expect(parseFaceTagsText("Mặt tròn, mặt tròn , Mặt vuông, ")).toEqual([
      "Mặt tròn",
      "Mặt vuông",
    ]);
    expect(productIdSchema.safeParse(BRAND_ID).success).toBe(true);
    expect(productIdSchema.safeParse("not-a-uuid").success).toBe(false);
  });
});
