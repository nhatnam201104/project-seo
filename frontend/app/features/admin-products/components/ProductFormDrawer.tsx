import { useState, type FormEvent } from "react";
import { Form, useNavigation, useSubmit } from "react-router";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { FlatCategoryRow } from "~/features/admin-categories/lib/flatten-tree";
import { formatParentOptionLabel } from "~/features/admin-categories/lib/flatten-tree";
import { AdminDrawer } from "~/features/admin-shared/components/AdminDrawer";
import type {
  AdminProductDetail,
  ProductGender,
  ProductStatus,
} from "../api/product.types";
import {
  isValidProductImageUrl,
  PRODUCT_GENDER_OPTIONS,
  PRODUCT_STATUS_OPTIONS,
  productInitials,
} from "../lib/product-meta";
import type { ProductActionData } from "../services/product-action.server";
import {
  parseFaceTagsText,
  productFormSchema,
} from "../validation/product.schema";

type ImageDraft = {
  readonly key: string;
  readonly url: string;
  readonly alt: string;
  readonly sort_order: string;
};

type VariantDraft = {
  readonly key: string;
  readonly id: string;
  readonly sku: string;
  readonly color: string;
  readonly size: string;
  readonly material: string;
  readonly lens_option: string;
  readonly price: string;
  readonly stock_qty: string;
};

interface ProductFormDrawerProps {
  readonly open: boolean;
  readonly mode: "create" | "edit";
  readonly product: AdminProductDetail | null;
  readonly categories: ReadonlyArray<FlatCategoryRow>;
  readonly brands: ReadonlyArray<BrandItem>;
  readonly actionData?: ProductActionData;
  readonly onClose: () => void;
}

interface InnerFormProps {
  readonly mode: "create" | "edit";
  readonly product: AdminProductDetail | null;
  readonly categories: ReadonlyArray<FlatCategoryRow>;
  readonly brands: ReadonlyArray<BrandItem>;
  readonly actionData?: ProductActionData;
  readonly onClose: () => void;
}

function parseIntegerInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return Number.NaN;
  return Number.parseInt(trimmed, 10);
}

function createEmptyVariant(index: number): VariantDraft {
  return {
    key: `variant-new-${index}`,
    id: "",
    sku: "",
    color: "",
    size: "",
    material: "",
    lens_option: "",
    price: "",
    stock_qty: "0",
  };
}

function initialImages(product: AdminProductDetail | null): ImageDraft[] {
  if (!product) return [];
  return product.images.map((image, index) => ({
    key: image.id || `image-${index}`,
    url: image.url,
    alt: image.alt ?? "",
    sort_order: String(image.sort_order),
  }));
}

function initialVariants(product: AdminProductDetail | null): VariantDraft[] {
  if (!product || product.variants.length === 0) {
    return [createEmptyVariant(0)];
  }
  return product.variants.map((variant, index) => ({
    key: variant.id || `variant-${index}`,
    id: variant.id,
    sku: variant.sku,
    color: variant.color ?? "",
    size: variant.size ?? "",
    material: variant.material ?? "",
    lens_option: variant.lens_option ?? "",
    price: String(variant.price),
    stock_qty: String(variant.stock_qty ?? 0),
  }));
}

function normalizeGender(value: string | null | undefined): "" | ProductGender {
  const upper = (value ?? "").trim().toUpperCase();
  if (upper === "MALE" || upper === "FEMALE" || upper === "UNISEX") {
    return upper;
  }
  return "";
}

function ProductFormBody({
  mode,
  product,
  categories,
  brands,
  actionData,
  onClose,
}: InnerFormProps) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";

  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product?.category.id ?? "");
  const [brandId, setBrandId] = useState(product?.brand.id ?? "");
  const [status, setStatus] = useState<ProductStatus>(
    product?.status ?? "ACTIVE",
  );
  const [gender, setGender] = useState<"" | ProductGender>(
    normalizeGender(product?.gender),
  );
  const [warrantyMonths, setWarrantyMonths] = useState(
    String(product?.warranty_months ?? 12),
  );
  const [hasLens, setHasLens] = useState(Boolean(product?.has_lens));
  const [description, setDescription] = useState(product?.description ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(
    product?.thumbnail_url ?? "",
  );
  const [faceTagsText, setFaceTagsText] = useState(
    (product?.face_tags ?? []).join(", "),
  );
  const [metaTitle, setMetaTitle] = useState(product?.meta_title ?? "");
  const [metaDescription, setMetaDescription] = useState(
    product?.meta_description ?? "",
  );
  const [ogImage, setOgImage] = useState(product?.og_image ?? "");
  const [images, setImages] = useState<ImageDraft[]>(() =>
    initialImages(product),
  );
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    initialVariants(product),
  );
  const [rowCounter, setRowCounter] = useState(100);
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const expectedIntent = mode === "create" ? "create" : "update";
  const matchesAction =
    actionData?.intent === expectedIntent &&
    (mode === "create" ||
      !actionData.targetId ||
      actionData.targetId === product?.id);

  const serverError = matchesAction ? actionData?.error : undefined;
  const serverFieldErrors = matchesAction
    ? (actionData?.fieldErrors ?? {})
    : {};

  const fieldError = (key: string) => clientErrors[key] ?? serverFieldErrors[key];

  const trimmedThumb = thumbnailUrl.trim();
  const fallbackThumb = images[0]?.url.trim() ?? "";
  const activePreviewUrl = trimmedThumb || fallbackThumb;
  const canShowPreview =
    isValidProductImageUrl(activePreviewUrl) &&
    failedPreviewUrl !== activePreviewUrl;

  const parsedFaceTags = parseFaceTagsText(faceTagsText);

  const addImageRow = () => {
    if (images.length >= 20) return;
    setRowCounter((current) => current + 1);
    setImages((prev) => [
      ...prev,
      {
        key: `image-added-${rowCounter}`,
        url: "",
        alt: "",
        sort_order: String(prev.length),
      },
    ]);
  };

  const updateImageRow = (
    key: string,
    field: keyof Omit<ImageDraft, "key">,
    value: string,
  ) => {
    setImages((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  };

  const removeImageRow = (key: string) => {
    setImages((prev) => prev.filter((row) => row.key !== key));
  };

  const addVariantRow = () => {
    if (variants.length >= 50) return;
    setRowCounter((current) => current + 1);
    setVariants((prev) => [
      ...prev,
      {
        ...createEmptyVariant(rowCounter),
        key: `variant-added-${rowCounter}`,
      },
    ]);
  };

  const updateVariantRow = (
    key: string,
    field: keyof Omit<VariantDraft, "key" | "id">,
    value: string,
  ) => {
    setVariants((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  };

  const removeVariantRow = (key: string) => {
    setVariants((prev) =>
      prev.length > 1 ? prev.filter((row) => row.key !== key) : prev,
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const candidate = {
      name,
      category_id: categoryId,
      brand_id: brandId,
      description,
      thumbnail_url: thumbnailUrl,
      warranty_months: parseIntegerInput(warrantyMonths),
      gender,
      has_lens: hasLens,
      face_tags: parsedFaceTags,
      meta_title: metaTitle,
      meta_description: metaDescription,
      og_image: ogImage,
      status,
      images: images.map((row, index) => ({
        url: row.url,
        alt: row.alt,
        sort_order:
          row.sort_order.trim() === ""
            ? index
            : parseIntegerInput(row.sort_order),
      })),
      variants: variants.map((row) => ({
        id: row.id,
        sku: row.sku,
        color: row.color,
        size: row.size,
        material: row.material,
        lens_option: row.lens_option,
        price: parseIntegerInput(row.price),
        stock_qty: parseIntegerInput(row.stock_qty),
      })),
    };

    const parsed = productFormSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setClientErrors(nextErrors);
      return;
    }

    setClientErrors({});
    const formData = new FormData();
    formData.set("intent", expectedIntent);
    if (mode === "edit" && product) {
      formData.set("id", product.id);
    }
    formData.set("payload", JSON.stringify(parsed.data));
    void submit(formData, { method: "post" });
  };

  return (
    <Form
      method="post"
      className="adm-resource-form adm-product-form"
      noValidate
      onSubmit={handleSubmit}
      aria-busy={busy}
    >
      <div className="adm-product-section">
        <h3>Thông tin cơ bản</h3>

        <div className="adm-product-field">
          <label htmlFor="product-name">Tên sản phẩm</label>
          <input
            id="product-name"
            name="name"
            type="text"
            maxLength={200}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ví dụ: Gọng kính tròn Acetate – Titanium"
            aria-invalid={Boolean(fieldError("name"))}
          />
          {fieldError("name") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("name")}
            </p>
          ) : null}
        </div>

        {mode === "edit" && product ? (
          <div className="adm-product-field">
            <label htmlFor="product-slug">
              Slug cố định (chỉ đọc, bảo toàn URL SEO)
            </label>
            <input
              id="product-slug"
              name="slug"
              type="text"
              value={product.slug}
              readOnly
              aria-readonly="true"
              className="adm-product-slug-input"
            />
          </div>
        ) : (
          <p className="adm-product-slug-note">
            Slug sẽ được tự động sinh duy nhất từ tên sản phẩm và khóa cố định
            sau khi tạo.
          </p>
        )}

        <div className="adm-product-grid-2">
          <div className="adm-product-field">
            <label htmlFor="product-category">Danh mục</label>
            <select
              id="product-category"
              name="category_id"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              aria-invalid={Boolean(fieldError("category_id"))}
            >
              <option value="">Chọn danh mục…</option>
              {categories.map((row) => (
                <option key={row.node.id} value={row.node.id}>
                  {formatParentOptionLabel(row)}
                </option>
              ))}
            </select>
            {fieldError("category_id") ? (
              <p className="adm-product-field-error" role="alert">
                {fieldError("category_id")}
              </p>
            ) : null}
          </div>

          <div className="adm-product-field">
            <label htmlFor="product-brand">Thương hiệu</label>
            <select
              id="product-brand"
              name="brand_id"
              value={brandId}
              onChange={(event) => setBrandId(event.target.value)}
              aria-invalid={Boolean(fieldError("brand_id"))}
            >
              <option value="">Chọn thương hiệu…</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
            {fieldError("brand_id") ? (
              <p className="adm-product-field-error" role="alert">
                {fieldError("brand_id")}
              </p>
            ) : null}
          </div>
        </div>

        <div className="adm-product-grid-3">
          <div className="adm-product-field">
            <label htmlFor="product-status">Trạng thái</label>
            <select
              id="product-status"
              name="status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as ProductStatus)
              }
              aria-invalid={Boolean(fieldError("status"))}
            >
              {PRODUCT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldError("status") ? (
              <p className="adm-product-field-error" role="alert">
                {fieldError("status")}
              </p>
            ) : null}
          </div>

          <div className="adm-product-field">
            <label htmlFor="product-gender">Giới tính</label>
            <select
              id="product-gender"
              name="gender"
              value={gender}
              onChange={(event) =>
                setGender(event.target.value as "" | ProductGender)
              }
            >
              <option value="">Chưa chọn</option>
              {PRODUCT_GENDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="adm-product-field">
            <label htmlFor="product-warranty">Bảo hành (tháng)</label>
            <input
              id="product-warranty"
              name="warranty_months"
              type="number"
              min={0}
              max={120}
              value={warrantyMonths}
              onChange={(event) => setWarrantyMonths(event.target.value)}
              aria-invalid={Boolean(fieldError("warranty_months"))}
            />
            {fieldError("warranty_months") ? (
              <p className="adm-product-field-error" role="alert">
                {fieldError("warranty_months")}
              </p>
            ) : null}
          </div>
        </div>

        <label className="adm-product-checkbox">
          <input
            type="checkbox"
            checked={hasLens}
            onChange={(event) => setHasLens(event.target.checked)}
          />
          <span>Sản phẩm đã bao gồm tròng (ví dụ: kính râm / kính mát)</span>
        </label>

        <div className="adm-product-field">
          <label htmlFor="product-face-tags">
            Thẻ dáng khuôn mặt (phân tách bằng dấu phẩy, tối đa 10)
          </label>
          <input
            id="product-face-tags"
            name="face_tags"
            type="text"
            value={faceTagsText}
            onChange={(event) => setFaceTagsText(event.target.value)}
            placeholder="Mặt tròn, Mặt vuông, Mặt trái xoan"
            aria-invalid={Boolean(fieldError("face_tags"))}
          />
          {fieldError("face_tags") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("face_tags")}
            </p>
          ) : null}
          {parsedFaceTags.length > 0 ? (
            <div className="adm-product-tag-list">
              {parsedFaceTags.map((tag) => (
                <span key={tag} className="adm-product-tag">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="adm-product-field">
          <label htmlFor="product-description">Mô tả sản phẩm</label>
          <textarea
            id="product-description"
            name="description"
            rows={4}
            maxLength={10000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Mô tả chất liệu, thiết kế, thông số gọng…"
            aria-invalid={Boolean(fieldError("description"))}
          />
          {fieldError("description") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("description")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="adm-product-section">
        <div className="adm-product-section__head">
          <h3>Biến thể sản phẩm ({variants.length})</h3>
          <button
            className="adm-product-secondary-action"
            type="button"
            onClick={addVariantRow}
            disabled={variants.length >= 50}
          >
            ＋ Thêm biến thể
          </button>
        </div>

        {fieldError("variants") ? (
          <p className="adm-product-field-error" role="alert">
            {fieldError("variants")}
          </p>
        ) : null}

        <div className="adm-product-repeat-list">
          {variants.map((variant, index) => (
            <fieldset key={variant.key} className="adm-product-repeat-card">
              <legend>Biến thể #{index + 1}</legend>
              <div className="adm-product-repeat-card__top">
                <span>
                  {variant.id ? "Biến thể hiện có" : "Biến thể mới"}
                </span>
                <button
                  className="adm-row-action adm-row-action--danger"
                  type="button"
                  onClick={() => removeVariantRow(variant.key)}
                  disabled={variants.length <= 1}
                >
                  Gỡ biến thể
                </button>
              </div>

              <div className="adm-product-grid-3">
                <div className="adm-product-field">
                  <label htmlFor={`variant-sku-${index}`}>SKU *</label>
                  <input
                    id={`variant-sku-${index}`}
                    type="text"
                    maxLength={64}
                    value={variant.sku}
                    onChange={(event) =>
                      updateVariantRow(variant.key, "sku", event.target.value)
                    }
                    placeholder="PS-SKU-001"
                    aria-invalid={Boolean(fieldError(`variants.${index}.sku`))}
                  />
                  {fieldError(`variants.${index}.sku`) ? (
                    <p className="adm-product-field-error" role="alert">
                      {fieldError(`variants.${index}.sku`)}
                    </p>
                  ) : null}
                </div>

                <div className="adm-product-field">
                  <label htmlFor={`variant-price-${index}`}>Giá (VND) *</label>
                  <input
                    id={`variant-price-${index}`}
                    type="number"
                    min={0}
                    max={9999999999}
                    value={variant.price}
                    onChange={(event) =>
                      updateVariantRow(variant.key, "price", event.target.value)
                    }
                    placeholder="1290000"
                    aria-invalid={Boolean(
                      fieldError(`variants.${index}.price`),
                    )}
                  />
                  {fieldError(`variants.${index}.price`) ? (
                    <p className="adm-product-field-error" role="alert">
                      {fieldError(`variants.${index}.price`)}
                    </p>
                  ) : null}
                </div>

                <div className="adm-product-field">
                  <label htmlFor={`variant-stock-${index}`}>Tồn kho *</label>
                  <input
                    id={`variant-stock-${index}`}
                    type="number"
                    min={0}
                    max={1000000}
                    value={variant.stock_qty}
                    onChange={(event) =>
                      updateVariantRow(
                        variant.key,
                        "stock_qty",
                        event.target.value,
                      )
                    }
                    aria-invalid={Boolean(
                      fieldError(`variants.${index}.stock_qty`),
                    )}
                  />
                  {fieldError(`variants.${index}.stock_qty`) ? (
                    <p className="adm-product-field-error" role="alert">
                      {fieldError(`variants.${index}.stock_qty`)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="adm-product-grid-2">
                <div className="adm-product-field">
                  <label htmlFor={`variant-color-${index}`}>Màu sắc</label>
                  <input
                    id={`variant-color-${index}`}
                    type="text"
                    maxLength={60}
                    value={variant.color}
                    onChange={(event) =>
                      updateVariantRow(variant.key, "color", event.target.value)
                    }
                    placeholder="Đen hổ phách"
                    aria-invalid={Boolean(
                      fieldError(`variants.${index}.color`),
                    )}
                  />
                  {fieldError(`variants.${index}.color`) ? (
                    <p className="adm-product-field-error" role="alert">
                      {fieldError(`variants.${index}.color`)}
                    </p>
                  ) : null}
                </div>

                <div className="adm-product-field">
                  <label htmlFor={`variant-size-${index}`}>Kích thước</label>
                  <input
                    id={`variant-size-${index}`}
                    type="text"
                    maxLength={30}
                    value={variant.size}
                    onChange={(event) =>
                      updateVariantRow(variant.key, "size", event.target.value)
                    }
                    placeholder="48□20"
                  />
                </div>

                <div className="adm-product-field">
                  <label htmlFor={`variant-material-${index}`}>Chất liệu</label>
                  <input
                    id={`variant-material-${index}`}
                    type="text"
                    maxLength={60}
                    value={variant.material}
                    onChange={(event) =>
                      updateVariantRow(
                        variant.key,
                        "material",
                        event.target.value,
                      )
                    }
                    placeholder="Acetate"
                  />
                </div>

                <div className="adm-product-field">
                  <label htmlFor={`variant-lens-${index}`}>Tùy chọn tròng</label>
                  <input
                    id={`variant-lens-${index}`}
                    type="text"
                    maxLength={60}
                    value={variant.lens_option}
                    onChange={(event) =>
                      updateVariantRow(
                        variant.key,
                        "lens_option",
                        event.target.value,
                      )
                    }
                    placeholder="Chỉ gọng"
                  />
                </div>
              </div>
            </fieldset>
          ))}
        </div>
      </div>

      <div className="adm-product-section">
        <div className="adm-product-section__head">
          <h3>Hình ảnh sản phẩm ({images.length})</h3>
          <button
            className="adm-product-secondary-action"
            type="button"
            onClick={addImageRow}
            disabled={images.length >= 20}
          >
            ＋ Thêm ảnh
          </button>
        </div>

        <div className="adm-product-field">
          <label htmlFor="product-thumbnail">
            Ảnh đại diện (URL — để trống tự lấy ảnh đầu tiên)
          </label>
          <input
            id="product-thumbnail"
            name="thumbnail_url"
            type="text"
            maxLength={255}
            value={thumbnailUrl}
            onChange={(event) => setThumbnailUrl(event.target.value)}
            placeholder="/landing/panel-shell-800.webp hoặc https://..."
            aria-invalid={Boolean(fieldError("thumbnail_url"))}
          />
          {fieldError("thumbnail_url") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("thumbnail_url")}
            </p>
          ) : null}

          <div className="adm-product-preview">
            <div className="adm-product-preview__box">
              {canShowPreview ? (
                <img
                  src={activePreviewUrl}
                  alt={name.trim() || "Xem trước ảnh đại diện"}
                  onError={() => setFailedPreviewUrl(activePreviewUrl)}
                />
              ) : (
                <span aria-hidden="true">
                  {productInitials(name || product?.name || "")}
                </span>
              )}
            </div>
            <div className="adm-product-preview__copy">
              <strong>Xem trước ảnh đại diện</strong>
              <span>
                {canShowPreview
                  ? activePreviewUrl
                  : "Chấp nhận đường dẫn http://, https:// hoặc /."}
              </span>
            </div>
          </div>
        </div>

        <div className="adm-product-repeat-list">
          {images.map((image, index) => (
            <div key={image.key} className="adm-product-repeat-card">
              <div className="adm-product-repeat-card__top">
                <span>Ảnh #{index + 1}</span>
                <button
                  className="adm-row-action adm-row-action--danger"
                  type="button"
                  onClick={() => removeImageRow(image.key)}
                >
                  Xóa ảnh
                </button>
              </div>
              <div className="adm-product-grid-2">
                <div className="adm-product-field">
                  <label htmlFor={`image-url-${index}`}>URL ảnh *</label>
                  <input
                    id={`image-url-${index}`}
                    type="text"
                    maxLength={255}
                    value={image.url}
                    onChange={(event) =>
                      updateImageRow(image.key, "url", event.target.value)
                    }
                    placeholder="/landing/panel-shell-800.webp"
                    aria-invalid={Boolean(fieldError(`images.${index}.url`))}
                  />
                  {fieldError(`images.${index}.url`) ? (
                    <p className="adm-product-field-error" role="alert">
                      {fieldError(`images.${index}.url`)}
                    </p>
                  ) : null}
                </div>

                <div className="adm-product-field">
                  <label htmlFor={`image-order-${index}`}>Thứ tự</label>
                  <input
                    id={`image-order-${index}`}
                    type="number"
                    min={0}
                    value={image.sort_order}
                    onChange={(event) =>
                      updateImageRow(
                        image.key,
                        "sort_order",
                        event.target.value,
                      )
                    }
                  />
                </div>
              </div>
              <div className="adm-product-field">
                <label htmlFor={`image-alt-${index}`}>Văn bản thay thế (alt)</label>
                <input
                  id={`image-alt-${index}`}
                  type="text"
                  maxLength={160}
                  value={image.alt}
                  onChange={(event) =>
                    updateImageRow(image.key, "alt", event.target.value)
                  }
                  placeholder="Mô tả ngắn nội dung ảnh"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="adm-product-section">
        <h3>Thông tin SEO</h3>
        <div className="adm-product-field">
          <label htmlFor="product-meta-title">Meta title</label>
          <input
            id="product-meta-title"
            name="meta_title"
            type="text"
            maxLength={160}
            value={metaTitle}
            onChange={(event) => setMetaTitle(event.target.value)}
            placeholder="Tiêu đề SEO (tối đa 160 ký tự)"
            aria-invalid={Boolean(fieldError("meta_title"))}
          />
          {fieldError("meta_title") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("meta_title")}
            </p>
          ) : null}
        </div>

        <div className="adm-product-field">
          <label htmlFor="product-meta-description">Meta description</label>
          <textarea
            id="product-meta-description"
            name="meta_description"
            rows={2}
            maxLength={255}
            value={metaDescription}
            onChange={(event) => setMetaDescription(event.target.value)}
            placeholder="Mô tả SEO (tối đa 255 ký tự)"
            aria-invalid={Boolean(fieldError("meta_description"))}
          />
          {fieldError("meta_description") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("meta_description")}
            </p>
          ) : null}
        </div>

        <div className="adm-product-field">
          <label htmlFor="product-og-image">OG image URL</label>
          <input
            id="product-og-image"
            name="og_image"
            type="text"
            maxLength={255}
            value={ogImage}
            onChange={(event) => setOgImage(event.target.value)}
            placeholder="/landing/panel-shell-800.webp hoặc https://..."
            aria-invalid={Boolean(fieldError("og_image"))}
          />
          {fieldError("og_image") ? (
            <p className="adm-product-field-error" role="alert">
              {fieldError("og_image")}
            </p>
          ) : null}
        </div>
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
        <button className="adm-primary-action" type="submit" disabled={busy}>
          {busy
            ? "Đang lưu…"
            : mode === "create"
              ? "Tạo sản phẩm"
              : "Lưu thay đổi"}
        </button>
      </div>
    </Form>
  );
}

export function ProductFormDrawer({
  open,
  mode,
  product,
  categories,
  brands,
  actionData,
  onClose,
}: ProductFormDrawerProps) {
  return (
    <AdminDrawer
      open={open}
      title={
        mode === "create"
          ? "Thêm sản phẩm mới"
          : (product?.name ?? "Cập nhật sản phẩm")
      }
      description={
        mode === "create"
          ? "Nhập thông tin sản phẩm, biến thể giá/tồn kho, ảnh và SEO. Slug sẽ tự sinh duy nhất."
          : "Cập nhật thông tin, biến thể, ảnh và trạng thái hiển thị. Slug cố định không thay đổi."
      }
      onClose={onClose}
    >
      <ProductFormBody
        key={mode === "edit" && product ? product.id : "create"}
        mode={mode}
        product={product}
        categories={categories}
        brands={brands}
        actionData={actionData}
        onClose={onClose}
      />
    </AdminDrawer>
  );
}
