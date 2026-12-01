import { useCallback, useEffect, useRef, useState } from "react";
import {
  Form,
  Link,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router";
import type { Page } from "~/core/api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { FlatCategoryRow } from "~/features/admin-categories/lib/flatten-tree";
import { formatParentOptionLabel } from "~/features/admin-categories/lib/flatten-tree";
import { AdminStatusBadge } from "~/features/admin-shared/components/AdminStatusBadge";
import { formatDateTime, formatVnd } from "~/lib/format";
import type { AdminProductDetail, ProductListItem } from "../api/product.types";
import {
  ADMIN_PRODUCT_SORT_OPTIONS,
  buildAdminProductHref,
  isProductNotice,
  isValidProductImageUrl,
  PRODUCT_NOTICES,
  PRODUCT_STATUS_MAP,
  PRODUCT_STATUS_OPTIONS,
  productInitials,
  type AdminProductQuery,
} from "../lib/product-meta";
import type { ProductActionData } from "../services/product-action.server";
import { ProductFormDrawer } from "./ProductFormDrawer";
import "~/features/admin-shared/styles/admin-management.css";
import "../styles/admin-products.css";

interface ProductManagementProps {
  readonly pageData: Page<ProductListItem>;
  readonly query: AdminProductQuery;
  readonly categories: ReadonlyArray<FlatCategoryRow>;
  readonly brands: ReadonlyArray<BrandItem>;
  readonly editingProduct?: AdminProductDetail | null;
  readonly editLoadError?: string | null;
  readonly loadError?: string | null;
  readonly actionData?: ProductActionData;
}

function ProductTableThumb({ product }: { readonly product: ProductListItem }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const thumbUrl = product.thumbnail_url?.trim() ?? "";
  const canShowImage =
    isValidProductImageUrl(thumbUrl) && failedUrl !== thumbUrl;

  return (
    <div className="adm-product-thumb">
      {canShowImage ? (
        <img
          src={thumbUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setFailedUrl(thumbUrl)}
        />
      ) : (
        <span aria-hidden="true">{productInitials(product.name)}</span>
      )}
    </div>
  );
}

export function ProductManagement({
  pageData,
  query,
  categories,
  brands,
  editingProduct = null,
  editLoadError = null,
  loadError = null,
  actionData,
}: ProductManagementProps) {
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<ProductListItem | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [dismissedAction, setDismissedAction] = useState<
    ProductActionData | undefined
  >(undefined);

  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const pendingIntentRef = useRef<string | null>(null);

  const noticeParam = searchParams.get("notice");

  useEffect(() => {
    if (noticeParam === null) return;
    if (isProductNotice(noticeParam)) {
      setNoticeMessage(PRODUCT_NOTICES[noticeParam]);
      if (noticeParam === "created" || noticeParam === "updated") {
        setCreating(false);
      } else if (noticeParam === "deleted") {
        setDeleting(null);
      }
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("notice");
        return next;
      },
      { replace: true },
    );
  }, [noticeParam, setSearchParams]);

  useEffect(() => {
    if (navigation.state !== "idle") {
      const intent = navigation.formData?.get("intent");
      if (typeof intent === "string") {
        pendingIntentRef.current = intent;
      }
      return;
    }

    if (pendingIntentRef.current) {
      const finishedIntent = pendingIntentRef.current;
      pendingIntentRef.current = null;

      const hasError =
        Boolean(actionData?.error) ||
        Object.keys(actionData?.fieldErrors ?? {}).length > 0;

      if (finishedIntent === "delete") {
        setDeleting(null);
      } else if (!hasError) {
        setCreating(false);
      }
    }
  }, [navigation.state, navigation.formData, actionData]);

  const drawerOpen = creating || editingProduct !== null;
  const drawerMode: "create" | "edit" = editingProduct ? "edit" : "create";

  const activeActionData =
    actionData && actionData !== dismissedAction ? actionData : undefined;

  const pageLevelError =
    activeActionData?.error &&
    (activeActionData.intent === "delete" || !drawerOpen)
      ? activeActionData.error
      : editLoadError;

  const isDeleting =
    navigation.state !== "idle" &&
    navigation.formData?.get("intent") === "delete";

  const hasActiveFilters =
    Boolean(query.q) ||
    Boolean(query.status) ||
    Boolean(query.category) ||
    Boolean(query.brand) ||
    query.sort !== "createdAt,desc";

  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;

  const closeDrawer = useCallback(() => {
    setCreating(false);
    if (searchParams.has("edit")) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("edit");
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    }
  }, [searchParams, setSearchParams]);

  const openCreate = () => {
    setDeleting(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    if (searchParams.has("edit")) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("edit");
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    }
    setCreating(true);
  };

  const openDelete = (product: ProductListItem) => {
    setCreating(false);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDeleting(product);
  };

  return (
    <section
      className="adm-management"
      aria-labelledby="admin-products-heading"
    >
      <header className="adm-management__header">
        <div>
          <p className="adm-eyebrow">Catalog / Sản phẩm</p>
          <h1 id="admin-products-heading">Quản lý sản phẩm</h1>
          <p>
            Quản trị danh mục sản phẩm mắt kính, biến thể SKU/giá/tồn kho, hình
            ảnh và nội dung SEO công khai trên Storefront.
          </p>
        </div>
        <div
          className="adm-management__summary"
          aria-label="Tổng số sản phẩm"
        >
          <strong>{pageData.totalElements.toLocaleString("vi-VN")}</strong>
          <span>sản phẩm</span>
        </div>
      </header>

      <Form
        method="get"
        action="/admin/products"
        className="adm-product-toolbar"
        key={`${query.q}|${query.status}|${query.category}|${query.brand}|${query.sort}`}
      >
        <div className="adm-product-filter-field">
          <label htmlFor="admin-product-q">Tìm sản phẩm</label>
          <input
            id="admin-product-q"
            name="q"
            type="search"
            maxLength={120}
            defaultValue={query.q}
            placeholder="Tên, slug, thương hiệu hoặc SKU…"
          />
        </div>

        <div className="adm-product-filter-field">
          <label htmlFor="admin-product-status">Trạng thái</label>
          <select
            id="admin-product-status"
            name="status"
            defaultValue={query.status}
          >
            <option value="">Tất cả trạng thái</option>
            {PRODUCT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-product-filter-field">
          <label htmlFor="admin-product-category">Danh mục</label>
          <select
            id="admin-product-category"
            name="category"
            defaultValue={query.category}
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((row) => (
              <option key={row.node.id} value={row.node.slug}>
                {formatParentOptionLabel(row)}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-product-filter-field">
          <label htmlFor="admin-product-brand">Thương hiệu</label>
          <select
            id="admin-product-brand"
            name="brand"
            defaultValue={query.brand}
          >
            <option value="">Tất cả thương hiệu</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.slug}>
                {brand.name}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-product-filter-field">
          <label htmlFor="admin-product-sort">Sắp xếp</label>
          <select
            id="admin-product-sort"
            name="sort"
            defaultValue={query.sort}
          >
            {ADMIN_PRODUCT_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-product-toolbar__actions">
          <button className="adm-product-secondary-action" type="submit">
            Lọc
          </button>
          {hasActiveFilters ? (
            <Link
              className="adm-product-secondary-action"
              to="/admin/products"
            >
              Đặt lại
            </Link>
          ) : null}
          <button
            className="adm-primary-action"
            type="button"
            onClick={openCreate}
          >
            ＋ Thêm sản phẩm
          </button>
        </div>
      </Form>

      {noticeMessage ? (
        <div
          className="adm-product-banner adm-product-banner--success"
          role="status"
        >
          <p>{noticeMessage}</p>
          <button
            className="adm-product-banner__close"
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setNoticeMessage(null)}
          >
            ×
          </button>
        </div>
      ) : null}

      {pageLevelError ? (
        <div
          className="adm-product-banner adm-product-banner--error"
          role="alert"
        >
          <p>{pageLevelError}</p>
          <button
            className="adm-product-banner__close"
            type="button"
            aria-label="Đóng thông báo lỗi"
            onClick={() => setDismissedAction(actionData)}
          >
            ×
          </button>
        </div>
      ) : null}

      {deleting ? (
        <div
          className="adm-product-confirm"
          role="region"
          aria-label="Xác nhận xóa sản phẩm"
        >
          <div className="adm-product-confirm__copy">
            <strong>
              Xác nhận xóa sản phẩm &ldquo;{deleting.name}&rdquo;
            </strong>
            <p>
              Sản phẩm và toàn bộ biến thể liên kết sẽ bị xóa mềm khỏi danh sách
              quản trị và ngừng hiển thị trên Storefront.
            </p>
          </div>
          <div className="adm-product-confirm__actions">
            <button
              className="adm-product-confirm__cancel"
              type="button"
              onClick={() => setDeleting(null)}
              disabled={isDeleting}
            >
              Hủy
            </button>
            <Form method="post">
              <input type="hidden" name="intent" value="delete" />
              <input type="hidden" name="id" value={deleting.id} />
              <button
                className="adm-product-confirm__submit"
                type="submit"
                disabled={isDeleting}
              >
                {isDeleting ? "Đang xóa…" : "Xác nhận xóa"}
              </button>
            </Form>
          </div>
        </div>
      ) : null}

      {loadError ? (
        <div className="adm-resource-state" role="alert">
          <strong>Không thể tải danh sách sản phẩm</strong>
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => void revalidator.revalidate()}
          >
            Thử lại
          </button>
        </div>
      ) : pageData.content.length === 0 ? (
        <div className="adm-resource-state">
          <strong>
            {hasActiveFilters
              ? "Không tìm thấy sản phẩm phù hợp"
              : "Chưa có sản phẩm nào"}
          </strong>
          <p>
            {hasActiveFilters
              ? "Thử thay đổi từ khóa, bộ lọc hoặc đặt lại để xem toàn bộ sản phẩm."
              : "Bắt đầu bằng cách tạo sản phẩm đầu tiên cho cửa hàng."}
          </p>
          {hasActiveFilters ? (
            <Link
              className="adm-product-secondary-action"
              to="/admin/products"
            >
              Đặt lại bộ lọc
            </Link>
          ) : (
            <button type="button" onClick={openCreate}>
              Tạo sản phẩm đầu tiên
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="adm-resource-table-wrap">
            <table className="adm-resource-table adm-product-table">
              <caption className="adm-visually-hidden">
                Danh sách sản phẩm quản trị
              </caption>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Thương hiệu</th>
                  <th>Danh mục</th>
                  <th>Giá từ</th>
                  <th>Tồn kho / Biến thể</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật</th>
                  <th>
                    <span className="adm-visually-hidden">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageData.content.map((product) => (
                  <tr key={product.id}>
                    <th scope="row">
                      <div className="adm-product-cell">
                        <ProductTableThumb product={product} />
                        <div className="adm-product-meta">
                          <strong>{product.name}</strong>
                          <code className="adm-product-slug">
                            {product.slug}
                          </code>
                        </div>
                      </div>
                    </th>
                    <td data-label="Thương hiệu">{product.brand.name}</td>
                    <td data-label="Danh mục">{product.category.name}</td>
                    <td data-label="Giá từ" className="adm-product-num">
                      {formatVnd(product.min_price)}
                    </td>
                    <td
                      data-label="Tồn kho / Biến thể"
                      className="adm-product-num"
                    >
                      <span>
                        {(product.total_stock ?? 0).toLocaleString("vi-VN")} sp
                      </span>
                      <small className="adm-product-submeta">
                        {product.variant_count.toLocaleString("vi-VN")} biến thể
                      </small>
                    </td>
                    <td data-label="Trạng thái">
                      <AdminStatusBadge
                        status={PRODUCT_STATUS_MAP[product.status]}
                      />
                    </td>
                    <td data-label="Cập nhật">
                      {formatDateTime(product.updated_at ?? product.created_at)}
                    </td>
                    <td>
                      <div className="adm-product-row-actions">
                        <Link
                          className="adm-row-action"
                          to={buildAdminProductHref(query, {
                            edit: product.id,
                          })}
                          preventScrollReset
                        >
                          Sửa
                        </Link>
                        <button
                          className="adm-row-action adm-row-action--danger"
                          type="button"
                          onClick={() => openDelete(product)}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav
            className="adm-pagination"
            aria-label="Phân trang sản phẩm quản trị"
          >
            <span>
              Trang {currentPage} / {totalPages} · Tổng{" "}
              {pageData.totalElements.toLocaleString("vi-VN")} sản phẩm
            </span>
            <div>
              {hasPrevPage ? (
                <Link
                  className="adm-product-pagination-link"
                  to={buildAdminProductHref(query, {
                    page: currentPage - 1,
                    edit: null,
                  })}
                >
                  ← Trang trước
                </Link>
              ) : (
                <span
                  className="adm-product-pagination-link"
                  aria-disabled="true"
                >
                  ← Trang trước
                </span>
              )}
              {hasNextPage ? (
                <Link
                  className="adm-product-pagination-link"
                  to={buildAdminProductHref(query, {
                    page: currentPage + 1,
                    edit: null,
                  })}
                >
                  Trang sau →
                </Link>
              ) : (
                <span
                  className="adm-product-pagination-link"
                  aria-disabled="true"
                >
                  Trang sau →
                </span>
              )}
            </div>
          </nav>
        </>
      )}

      <ProductFormDrawer
        open={drawerOpen}
        mode={drawerMode}
        product={editingProduct}
        categories={categories}
        brands={brands}
        actionData={activeActionData}
        onClose={closeDrawer}
      />
    </section>
  );
}
