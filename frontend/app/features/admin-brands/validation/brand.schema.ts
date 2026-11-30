import { z } from "zod";
import type { BrandInput } from "../api/brand.types";

export const BRAND_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export const BRAND_LOGO_URL_REGEX = /^(https?:\/\/|\/)\S*$/;

const optionalLogoUrl = z
  .string()
  .trim()
  .max(255, "URL logo tối đa 255 ký tự.")
  .refine(
    (value) => value === "" || BRAND_LOGO_URL_REGEX.test(value),
    "URL logo phải bắt đầu bằng http://, https:// hoặc / và không chứa khoảng trắng.",
  );

export const brandFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên thương hiệu.")
    .max(120, "Tên thương hiệu tối đa 120 ký tự."),
  logo_url: optionalLogoUrl,
  info: z.string().trim().max(5000, "Thông tin giới thiệu tối đa 5000 ký tự."),
  meta_title: z.string().trim().max(160, "Meta title tối đa 160 ký tự."),
  meta_description: z
    .string()
    .trim()
    .max(255, "Meta description tối đa 255 ký tự."),
  status: z.enum(BRAND_STATUSES, {
    message: "Trạng thái thương hiệu không hợp lệ.",
  }),
});

export type BrandFormValues = z.infer<typeof brandFormSchema>;

export const brandInputSchema: z.ZodType<
  BrandInput,
  z.ZodTypeDef,
  BrandFormValues
> = brandFormSchema.transform((values): BrandInput => ({
  name: values.name,
  logo_url: values.logo_url || null,
  info: values.info || null,
  meta_title: values.meta_title || null,
  meta_description: values.meta_description || null,
  status: values.status,
}));

export const brandIdSchema = z
  .string()
  .trim()
  .uuid("Mã thương hiệu không hợp lệ.");
