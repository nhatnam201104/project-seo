import { useMemo, useState } from "react";
import { Form } from "react-router";
import { AdminDrawer } from "~/features/admin-shared/components/AdminDrawer";
import { useAuthForm } from "~/features/auth/hooks/useAuthForm";
import type { BrandItem } from "../api/brand.types";
import {
  BRAND_STATUS_OPTIONS,
  brandInitials,
  isValidBrandLogoUrl,
} from "../lib/brand-meta";
import type { BrandActionData } from "../services/brand-action.server";
import {
  brandFormSchema,
  type BrandFormValues,
} from "../validation/brand.schema";

interface BrandFormDrawerProps {
  readonly open: boolean;
  readonly mode: "create" | "edit";
  readonly brand: BrandItem | null;
  readonly actionData?: BrandActionData;
  readonly onClose: () => void;
}

interface InnerFormProps {
  readonly mode: "create" | "edit";
  readonly brand: BrandItem | null;
  readonly actionData?: BrandActionData;
  readonly onClose: () => void;
}

function BrandFormBody({ mode, brand, actionData, onClose }: InnerFormProps) {
  const defaultValues: BrandFormValues = useMemo(
    () => ({
      name: brand?.name ?? "",
      logo_url: brand?.logo_url ?? "",
      info: brand?.info ?? "",
      meta_title: brand?.meta_title ?? "",
      meta_description: brand?.meta_description ?? "",
      status: brand?.status ?? "ACTIVE",
    }),
    [brand],
  );

  const form = useAuthForm(brandFormSchema, defaultValues);
  const clientErrors = form.formState.errors;
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

  const watchedName = form.watch("name");
  const watchedLogoUrl = form.watch("logo_url").trim();
  const hasValidPreview =
    isValidBrandLogoUrl(watchedLogoUrl) && failedLogoUrl !== watchedLogoUrl;
  const previewFailed =
    isValidBrandLogoUrl(watchedLogoUrl) && failedLogoUrl === watchedLogoUrl;

  const expectedIntent = mode === "create" ? "create" : "update";
  const matchesAction =
    actionData?.intent === expectedIntent &&
    (mode === "create" ||
      !actionData.targetId ||
      actionData.targetId === brand?.id);

  const serverError = matchesAction ? actionData?.error : undefined;
  const serverFieldErrors = matchesAction
    ? (actionData?.fieldErrors ?? {})
    : {};

  const fieldError = (field: keyof BrandFormValues) =>
    clientErrors[field]?.message ?? serverFieldErrors[field];

  return (
    <Form
      method="post"
      className="adm-resource-form"
      noValidate
      onSubmit={form.onSubmit}
      aria-busy={form.busy}
    >
      <input type="hidden" name="intent" value={expectedIntent} />
      {mode === "edit" && brand ? (
        <input type="hidden" name="id" value={brand.id} />
      ) : null}

      <div className="adm-brand-field">
        <label htmlFor="brand-name">Tên thương hiệu</label>
        <input
          id="brand-name"
          type="text"
          maxLength={120}
          placeholder="Ví dụ: Ray-Ban"
          aria-invalid={Boolean(fieldError("name"))}
          aria-describedby={fieldError("name") ? "brand-name-error" : undefined}
          {...form.register("name")}
        />
        {fieldError("name") ? (
          <p
            id="brand-name-error"
            className="adm-brand-field-error"
            role="alert"
          >
            {fieldError("name")}
          </p>
        ) : null}
      </div>

      {mode === "edit" && brand ? (
        <div className="adm-brand-slug-readonly">
          <span>Slug cố định (không đổi khi sửa tên)</span>
          <code className="adm-brand-slug">{brand.slug}</code>
        </div>
      ) : (
        <p className="adm-brand-slug-note">
          Slug sẽ được tự động sinh từ tên thương hiệu và cố định sau khi tạo.
        </p>
      )}

      <div className="adm-brand-field">
        <label htmlFor="brand-status">Trạng thái</label>
        <select
          id="brand-status"
          aria-invalid={Boolean(fieldError("status"))}
          aria-describedby={
            fieldError("status") ? "brand-status-error" : undefined
          }
          {...form.register("status")}
        >
          {BRAND_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {fieldError("status") ? (
          <p
            id="brand-status-error"
            className="adm-brand-field-error"
            role="alert"
          >
            {fieldError("status")}
          </p>
        ) : null}
      </div>

      <div className="adm-brand-field">
        <label htmlFor="brand-logo-url">URL logo</label>
        <input
          id="brand-logo-url"
          type="text"
          maxLength={255}
          placeholder="https://... hoặc /images/brands/..."
          aria-invalid={Boolean(fieldError("logo_url"))}
          aria-describedby={
            fieldError("logo_url") ? "brand-logo-url-error" : undefined
          }
          {...form.register("logo_url")}
        />
        <small>
          Chấp nhận đường dẫn bắt đầu bằng http://, https:// hoặc /.
        </small>
        {fieldError("logo_url") ? (
          <p
            id="brand-logo-url-error"
            className="adm-brand-field-error"
            role="alert"
          >
            {fieldError("logo_url")}
          </p>
        ) : null}

        <div className="adm-brand-preview" aria-label="Xem trước logo thương hiệu">
          <div className="adm-brand-preview__box">
            {hasValidPreview ? (
              <img
                src={watchedLogoUrl}
                alt={`Xem trước logo ${watchedName.trim() || "thương hiệu"}`}
                onError={() => setFailedLogoUrl(watchedLogoUrl)}
              />
            ) : (
              <span aria-hidden="true">
                {brandInitials(watchedName || brand?.name || "")}
              </span>
            )}
          </div>
          <div className="adm-brand-preview__copy">
            <strong>Xem trước logo</strong>
            <span>
              {hasValidPreview
                ? "Ảnh đang hiển thị từ URL đã nhập."
                : previewFailed
                  ? "Không tải được ảnh từ URL này, đang dùng chữ viết tắt thay thế."
                  : "Nhập URL hợp lệ để xem trước logo hoặc dùng chữ viết tắt mặc định."}
            </span>
          </div>
        </div>
      </div>

      <div className="adm-brand-field">
        <label htmlFor="brand-info">Giới thiệu thương hiệu</label>
        <textarea
          id="brand-info"
          rows={4}
          maxLength={5000}
          placeholder="Thông tin giới thiệu ngắn về thương hiệu (tối đa 5000 ký tự)"
          aria-invalid={Boolean(fieldError("info"))}
          aria-describedby={fieldError("info") ? "brand-info-error" : undefined}
          {...form.register("info")}
        />
        {fieldError("info") ? (
          <p
            id="brand-info-error"
            className="adm-brand-field-error"
            role="alert"
          >
            {fieldError("info")}
          </p>
        ) : null}
      </div>

      <div className="adm-brand-field">
        <label htmlFor="brand-meta-title">Meta title</label>
        <input
          id="brand-meta-title"
          type="text"
          maxLength={160}
          placeholder="Tiêu đề SEO (tối đa 160 ký tự)"
          aria-invalid={Boolean(fieldError("meta_title"))}
          aria-describedby={
            fieldError("meta_title") ? "brand-meta-title-error" : undefined
          }
          {...form.register("meta_title")}
        />
        {fieldError("meta_title") ? (
          <p
            id="brand-meta-title-error"
            className="adm-brand-field-error"
            role="alert"
          >
            {fieldError("meta_title")}
          </p>
        ) : null}
      </div>

      <div className="adm-brand-field">
        <label htmlFor="brand-meta-description">Meta description</label>
        <textarea
          id="brand-meta-description"
          rows={3}
          maxLength={255}
          placeholder="Mô tả SEO (tối đa 255 ký tự)"
          aria-invalid={Boolean(fieldError("meta_description"))}
          aria-describedby={
            fieldError("meta_description")
              ? "brand-meta-description-error"
              : undefined
          }
          {...form.register("meta_description")}
        />
        {fieldError("meta_description") ? (
          <p
            id="brand-meta-description-error"
            className="adm-brand-field-error"
            role="alert"
          >
            {fieldError("meta_description")}
          </p>
        ) : null}
      </div>

      {serverError ? (
        <p className="adm-resource-form__error" role="alert">
          {serverError}
        </p>
      ) : null}

      <div className="adm-resource-form__actions">
        <button type="button" onClick={onClose}>
          Hủy
        </button>
        <button
          className="adm-primary-action"
          type="submit"
          disabled={form.busy}
        >
          {form.busy
            ? "Đang lưu…"
            : mode === "create"
              ? "Tạo thương hiệu"
              : "Lưu thay đổi"}
        </button>
      </div>
    </Form>
  );
}

export function BrandFormDrawer({
  open,
  mode,
  brand,
  actionData,
  onClose,
}: BrandFormDrawerProps) {
  return (
    <AdminDrawer
      open={open}
      title={
        mode === "create"
          ? "Thêm thương hiệu"
          : (brand?.name ?? "Cập nhật thương hiệu")
      }
      description={
        mode === "create"
          ? "Slug được tự động sinh từ tên và cố định sau khi tạo."
          : "Cập nhật thông tin thương hiệu, logo, nội dung SEO và trạng thái hiển thị."
      }
      onClose={onClose}
    >
      <BrandFormBody
        key={mode === "edit" && brand ? brand.id : "create"}
        mode={mode}
        brand={brand}
        actionData={actionData}
        onClose={onClose}
      />
    </AdminDrawer>
  );
}
