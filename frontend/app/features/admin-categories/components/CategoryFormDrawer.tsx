import { useMemo } from "react";
import { Form } from "react-router";
import { AdminDrawer } from "~/features/admin-shared/components/AdminDrawer";
import { useAuthForm } from "~/features/auth/hooks/useAuthForm";
import type { AdminCategoryNode } from "../api/category.types";
import { CATEGORY_STATUS_OPTIONS } from "../lib/category-meta";
import {
  formatParentOptionLabel,
  getAvailableParentOptions,
} from "../lib/flatten-tree";
import type { CategoryActionData } from "../services/category-action.server";
import {
  categoryFormSchema,
  type CategoryFormValues,
} from "../validation/category.schema";

interface CategoryFormDrawerProps {
  readonly open: boolean;
  readonly mode: "create" | "edit";
  readonly category: AdminCategoryNode | null;
  readonly tree: ReadonlyArray<AdminCategoryNode>;
  readonly actionData?: CategoryActionData;
  readonly onClose: () => void;
}

interface InnerFormProps {
  readonly mode: "create" | "edit";
  readonly category: AdminCategoryNode | null;
  readonly tree: ReadonlyArray<AdminCategoryNode>;
  readonly actionData?: CategoryActionData;
  readonly onClose: () => void;
}

function CategoryFormBody({
  mode,
  category,
  tree,
  actionData,
  onClose,
}: InnerFormProps) {
  const defaultValues: CategoryFormValues = useMemo(
    () => ({
      name: category?.name ?? "",
      parent_id: category?.parent_id ?? "",
      image_url: category?.image_url ?? "",
      meta_title: category?.meta_title ?? "",
      meta_description: category?.meta_description ?? "",
      sort_order: category ? String(category.sort_order) : "0",
      status: category?.status ?? "ACTIVE",
    }),
    [category],
  );

  const form = useAuthForm(categoryFormSchema, defaultValues);
  const clientErrors = form.formState.errors;

  const expectedIntent = mode === "create" ? "create" : "update";
  const matchesAction =
    actionData?.intent === expectedIntent &&
    (mode === "create" ||
      !actionData.targetId ||
      actionData.targetId === category?.id);

  const serverError = matchesAction ? actionData?.error : undefined;
  const serverFieldErrors = matchesAction
    ? (actionData?.fieldErrors ?? {})
    : {};

  const parentOptions = useMemo(
    () =>
      getAvailableParentOptions(
        tree,
        mode === "edit" ? (category?.id ?? null) : null,
      ),
    [tree, mode, category?.id],
  );

  const fieldError = (field: keyof CategoryFormValues) =>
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
      {mode === "edit" && category ? (
        <input type="hidden" name="id" value={category.id} />
      ) : null}

      <div className="adm-cat-field">
        <label htmlFor="cat-name">Tên danh mục</label>
        <input
          id="cat-name"
          type="text"
          maxLength={120}
          placeholder="Ví dụ: Kính cận"
          aria-invalid={Boolean(fieldError("name"))}
          aria-describedby={fieldError("name") ? "cat-name-error" : undefined}
          {...form.register("name")}
        />
        {fieldError("name") ? (
          <p id="cat-name-error" className="adm-cat-field-error" role="alert">
            {fieldError("name")}
          </p>
        ) : null}
      </div>

      {mode === "edit" && category ? (
        <div className="adm-cat-slug-readonly">
          <span>Slug cố định (không đổi khi sửa tên)</span>
          <code className="adm-cat-slug">{category.slug}</code>
        </div>
      ) : null}

      <div className="adm-cat-field">
        <label htmlFor="cat-parent">Danh mục cha</label>
        <select
          id="cat-parent"
          aria-invalid={Boolean(fieldError("parent_id"))}
          aria-describedby={
            fieldError("parent_id") ? "cat-parent-error" : undefined
          }
          {...form.register("parent_id")}
        >
          <option value="">Không có (danh mục gốc)</option>
          {parentOptions.map((option) => (
            <option key={option.node.id} value={option.node.id}>
              {formatParentOptionLabel(option)}
            </option>
          ))}
        </select>
        <small>Cây danh mục tối đa 3 cấp. Chỉ hiển thị các nút có thể làm cha.</small>
        {fieldError("parent_id") ? (
          <p id="cat-parent-error" className="adm-cat-field-error" role="alert">
            {fieldError("parent_id")}
          </p>
        ) : null}
      </div>

      <div className="adm-cat-grid-2">
        <div className="adm-cat-field">
          <label htmlFor="cat-sort-order">Thứ tự hiển thị</label>
          <input
            id="cat-sort-order"
            type="number"
            min={0}
            max={9999}
            step={1}
            aria-invalid={Boolean(fieldError("sort_order"))}
            aria-describedby={
              fieldError("sort_order") ? "cat-sort-order-error" : undefined
            }
            {...form.register("sort_order")}
          />
          {fieldError("sort_order") ? (
            <p
              id="cat-sort-order-error"
              className="adm-cat-field-error"
              role="alert"
            >
              {fieldError("sort_order")}
            </p>
          ) : null}
        </div>

        <div className="adm-cat-field">
          <label htmlFor="cat-status">Trạng thái</label>
          <select
            id="cat-status"
            aria-invalid={Boolean(fieldError("status"))}
            aria-describedby={
              fieldError("status") ? "cat-status-error" : undefined
            }
            {...form.register("status")}
          >
            {CATEGORY_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldError("status") ? (
            <p id="cat-status-error" className="adm-cat-field-error" role="alert">
              {fieldError("status")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="adm-cat-field">
        <label htmlFor="cat-image-url">URL ảnh</label>
        <input
          id="cat-image-url"
          type="text"
          maxLength={255}
          placeholder="https://... hoặc /images/..."
          aria-invalid={Boolean(fieldError("image_url"))}
          aria-describedby={
            fieldError("image_url") ? "cat-image-url-error" : undefined
          }
          {...form.register("image_url")}
        />
        <small>Chấp nhận đường dẫn bắt đầu bằng http://, https:// hoặc /.</small>
        {fieldError("image_url") ? (
          <p id="cat-image-url-error" className="adm-cat-field-error" role="alert">
            {fieldError("image_url")}
          </p>
        ) : null}
      </div>

      <div className="adm-cat-field">
        <label htmlFor="cat-meta-title">Meta title</label>
        <input
          id="cat-meta-title"
          type="text"
          maxLength={160}
          placeholder="Tiêu đề SEO (tối đa 160 ký tự)"
          aria-invalid={Boolean(fieldError("meta_title"))}
          aria-describedby={
            fieldError("meta_title") ? "cat-meta-title-error" : undefined
          }
          {...form.register("meta_title")}
        />
        {fieldError("meta_title") ? (
          <p
            id="cat-meta-title-error"
            className="adm-cat-field-error"
            role="alert"
          >
            {fieldError("meta_title")}
          </p>
        ) : null}
      </div>

      <div className="adm-cat-field">
        <label htmlFor="cat-meta-description">Meta description</label>
        <textarea
          id="cat-meta-description"
          rows={3}
          maxLength={255}
          placeholder="Mô tả SEO (tối đa 255 ký tự)"
          aria-invalid={Boolean(fieldError("meta_description"))}
          aria-describedby={
            fieldError("meta_description")
              ? "cat-meta-description-error"
              : undefined
          }
          {...form.register("meta_description")}
        />
        {fieldError("meta_description") ? (
          <p
            id="cat-meta-description-error"
            className="adm-cat-field-error"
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
              ? "Tạo danh mục"
              : "Lưu thay đổi"}
        </button>
      </div>
    </Form>
  );
}

export function CategoryFormDrawer({
  open,
  mode,
  category,
  tree,
  actionData,
  onClose,
}: CategoryFormDrawerProps) {
  return (
    <AdminDrawer
      open={open}
      title={
        mode === "create"
          ? "Thêm danh mục"
          : (category?.name ?? "Cập nhật danh mục")
      }
      description={
        mode === "create"
          ? "Slug được tự động sinh từ tên và cố định sau khi tạo."
          : "Cập nhật thông tin, thứ tự, trạng thái hoặc chuyển nhánh danh mục."
      }
      onClose={onClose}
    >
      <CategoryFormBody
        key={mode === "edit" && category ? category.id : "create"}
        mode={mode}
        category={category}
        tree={tree}
        actionData={actionData}
        onClose={onClose}
      />
    </AdminDrawer>
  );
}
