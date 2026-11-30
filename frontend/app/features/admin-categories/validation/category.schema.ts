import { z } from "zod";
import type { AdminCategoryInput } from "../api/category.types";

/** Trạng thái danh mục khớp `StatusEnum` ở backend. */
export const CATEGORY_STATUSES = ["ACTIVE", "UNACTIVE", "PENDING"] as const;

/**
 * URL tuyệt đối http(s) hoặc đường dẫn gốc "/…"; chặn javascript:, data: và khoảng trắng.
 * Khớp hằng số `CategoryRequest.IMAGE_URL_PATTERN` ở backend.
 */
export const CATEGORY_IMAGE_URL_REGEX = /^(https?:\/\/|\/)\S*$/;

const optionalUuid = z
  .string()
  .trim()
  .pipe(
    z.union([
      z.literal(""),
      z.string().uuid("Danh mục cha không hợp lệ."),
    ]),
  );

const optionalImageUrl = z
  .string()
  .trim()
  .max(255, "URL ảnh tối đa 255 ký tự.")
  .refine(
    (value) => value === "" || CATEGORY_IMAGE_URL_REGEX.test(value),
    "URL ảnh phải bắt đầu bằng http://, https:// hoặc / và không chứa khoảng trắng.",
  );

const sortOrderField = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^\d+$/.test(value),
    "Thứ tự hiển thị phải là số nguyên từ 0 đến 9999.",
  )
  .refine((value) => {
    if (value === "") return true;
    const num = Number(value);
    return Number.isInteger(num) && num >= 0 && num <= 9999;
  }, "Thứ tự hiển thị tối đa 9999.");

/**
 * Schema dùng trực tiếp cho React Hook Form (giá trị các control là string) và làm nguồn validate chung.
 */
export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên danh mục.")
    .max(120, "Tên danh mục tối đa 120 ký tự."),
  parent_id: optionalUuid,
  image_url: optionalImageUrl,
  meta_title: z.string().trim().max(160, "Meta title tối đa 160 ký tự."),
  meta_description: z
    .string()
    .trim()
    .max(255, "Meta description tối đa 255 ký tự."),
  sort_order: sortOrderField,
  status: z.enum(CATEGORY_STATUSES, {
    message: "Trạng thái danh mục không hợp lệ.",
  }),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

/** Chuyển giá trị form đã validate sang body JSON snake_case cho backend (`CategoryRequest.SaveCategory`). */
export const categoryInputSchema: z.ZodType<
  AdminCategoryInput,
  z.ZodTypeDef,
  CategoryFormValues
> = categoryFormSchema.transform((values): AdminCategoryInput => ({
  name: values.name,
  parent_id: values.parent_id || null,
  image_url: values.image_url || null,
  meta_title: values.meta_title || null,
  meta_description: values.meta_description || null,
  sort_order: values.sort_order === "" ? 0 : Number(values.sort_order),
  status: values.status,
}));

export const categoryIdSchema = z
  .string()
  .trim()
  .uuid("Mã danh mục không hợp lệ.");
