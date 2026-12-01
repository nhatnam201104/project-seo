import { z } from "zod";
import type { ProductGender, ProductSaveInput } from "../api/product.types";

export const PRODUCT_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export const PRODUCT_GENDERS = ["MALE", "FEMALE", "UNISEX"] as const;

export const PRODUCT_IMAGE_URL_REGEX = /^(https?:\/\/|\/)\S*$/;

export const PRODUCT_SKU_REGEX = /^[A-Za-z0-9._-]+$/;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeOptional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeVariantKeyPart(value: string | null): string {
  return (value ?? "").trim().toLowerCase();
}

const optionalSafeUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(255, `${label} tối đa 255 ký tự.`)
    .refine(
      (value) => value === "" || PRODUCT_IMAGE_URL_REGEX.test(value),
      `${label} phải bắt đầu bằng http://, https:// hoặc / và không chứa khoảng trắng.`,
    );

export const productImageFormSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Đường dẫn ảnh không được để trống.")
    .max(255, "Đường dẫn ảnh tối đa 255 ký tự.")
    .refine(
      (value) => PRODUCT_IMAGE_URL_REGEX.test(value),
      "Đường dẫn ảnh phải bắt đầu bằng http://, https:// hoặc / và không chứa khoảng trắng.",
    ),
  alt: z.string().trim().max(160, "Mô tả ảnh tối đa 160 ký tự."),
  sort_order: z
    .number({ message: "Thứ tự ảnh không hợp lệ." })
    .int("Thứ tự ảnh phải là số nguyên.")
    .min(0, "Thứ tự ảnh phải lớn hơn hoặc bằng 0."),
});

export const productVariantFormSchema = z.object({
  id: z
    .string()
    .trim()
    .refine((value) => value === "" || UUID_REGEX.test(value), "Mã biến thể không hợp lệ."),
  sku: z
    .string()
    .trim()
    .min(1, "Mã SKU không được để trống.")
    .max(64, "Mã SKU tối đa 64 ký tự.")
    .refine(
      (value) => PRODUCT_SKU_REGEX.test(value),
      "Mã SKU chỉ chấp nhận chữ cái, chữ số và ký tự . _ -.",
    ),
  color: z.string().trim().max(60, "Màu sắc tối đa 60 ký tự."),
  size: z.string().trim().max(30, "Kích thước tối đa 30 ký tự."),
  material: z.string().trim().max(60, "Chất liệu tối đa 60 ký tự."),
  lens_option: z.string().trim().max(60, "Tùy chọn tròng tối đa 60 ký tự."),
  price: z
    .number({ message: "Giá biến thể không hợp lệ." })
    .int("Giá biến thể phải là số nguyên VND.")
    .min(0, "Giá biến thể phải lớn hơn hoặc bằng 0.")
    .max(9_999_999_999, "Giá biến thể tối đa 9.999.999.999 ₫."),
  stock_qty: z
    .number({ message: "Số lượng tồn kho không hợp lệ." })
    .int("Số lượng tồn kho phải là số nguyên.")
    .min(0, "Số lượng tồn kho phải lớn hơn hoặc bằng 0.")
    .max(1_000_000, "Số lượng tồn kho tối đa 1.000.000."),
});

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên sản phẩm.")
      .max(200, "Tên sản phẩm tối đa 200 ký tự."),
    category_id: z
      .string()
      .trim()
      .uuid("Vui lòng chọn danh mục hợp lệ."),
    brand_id: z
      .string()
      .trim()
      .uuid("Vui lòng chọn thương hiệu hợp lệ."),
    description: z
      .string()
      .trim()
      .max(10000, "Mô tả sản phẩm tối đa 10000 ký tự."),
    thumbnail_url: optionalSafeUrl("Ảnh đại diện"),
    warranty_months: z
      .number({ message: "Thời gian bảo hành không hợp lệ." })
      .int("Thời gian bảo hành phải là số nguyên.")
      .min(0, "Thời gian bảo hành tối thiểu 0 tháng.")
      .max(120, "Thời gian bảo hành tối đa 120 tháng."),
    gender: z.union([z.literal(""), z.enum(PRODUCT_GENDERS)]),
    has_lens: z.boolean(),
    face_tags: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Thẻ dáng mặt không được để trống.")
          .max(32, "Mỗi thẻ dáng mặt tối đa 32 ký tự."),
      )
      .max(10, "Tối đa 10 thẻ dáng mặt."),
    meta_title: z.string().trim().max(160, "Meta title tối đa 160 ký tự."),
    meta_description: z
      .string()
      .trim()
      .max(255, "Meta description tối đa 255 ký tự."),
    og_image: optionalSafeUrl("OG image"),
    status: z.enum(PRODUCT_STATUSES, {
      message: "Trạng thái sản phẩm không hợp lệ.",
    }),
    images: z
      .array(productImageFormSchema)
      .max(20, "Tối đa 20 ảnh sản phẩm."),
    variants: z
      .array(productVariantFormSchema)
      .min(1, "Sản phẩm phải có ít nhất 1 biến thể.")
      .max(50, "Sản phẩm tối đa 50 biến thể."),
  })
  .superRefine((values, ctx) => {
    const seenSkus = new Set<string>();
    const seenCombos = new Set<string>();

    values.variants.forEach((variant, index) => {
      const normalizedSku = variant.sku.trim().toLowerCase();
      if (seenSkus.has(normalizedSku)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants", index, "sku"],
          message: "Mã SKU bị trùng trong danh sách biến thể.",
        });
      } else {
        seenSkus.add(normalizedSku);
      }

      const comboKey = [
        normalizeVariantKeyPart(variant.color),
        normalizeVariantKeyPart(variant.size),
        normalizeVariantKeyPart(variant.material),
        normalizeVariantKeyPart(variant.lens_option),
      ].join("|");

      if (seenCombos.has(comboKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants", index, "color"],
          message: "Tổ hợp (màu, kích thước, chất liệu, tròng) bị trùng lặp.",
        });
      } else {
        seenCombos.add(comboKey);
      }
    });
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export function deduplicateFaceTags(tags: ReadonlyArray<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase("vi");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export function parseFaceTagsText(raw: string): string[] {
  return deduplicateFaceTags(
    raw
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0),
  );
}

export const productInputSchema: z.ZodType<
  ProductSaveInput,
  z.ZodTypeDef,
  ProductFormValues
> = productFormSchema.transform((values): ProductSaveInput => {
  const gender: ProductGender | null = values.gender === "" ? null : values.gender;
  return {
    name: values.name,
    category_id: values.category_id,
    brand_id: values.brand_id,
    description: normalizeOptional(values.description),
    thumbnail_url: normalizeOptional(values.thumbnail_url),
    warranty_months: values.warranty_months,
    gender,
    has_lens: values.has_lens,
    face_tags: deduplicateFaceTags(values.face_tags),
    meta_title: normalizeOptional(values.meta_title),
    meta_description: normalizeOptional(values.meta_description),
    og_image: normalizeOptional(values.og_image),
    status: values.status,
    images: values.images.map((image, index) => ({
      url: image.url,
      alt: normalizeOptional(image.alt),
      sort_order: Number.isFinite(image.sort_order) ? image.sort_order : index,
    })),
    variants: values.variants.map((variant) => ({
      id: normalizeOptional(variant.id),
      sku: variant.sku,
      color: normalizeOptional(variant.color),
      size: normalizeOptional(variant.size),
      material: normalizeOptional(variant.material),
      lens_option: normalizeOptional(variant.lens_option),
      price: variant.price,
      stock_qty: variant.stock_qty,
    })),
  };
});

export const productIdSchema = z
  .string()
  .trim()
  .uuid("Mã sản phẩm không hợp lệ.");
