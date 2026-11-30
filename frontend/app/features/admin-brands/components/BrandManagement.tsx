import { useCallback, useEffect, useRef, useState } from "react";
import {
  Form,
  Link,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router";
import type { Page } from "~/core/api";
import { AdminStatusBadge } from "~/features/admin-shared/components/AdminStatusBadge";
import { formatDateTime } from "~/lib/format";
import type { BrandItem } from "../api/brand.types";
import {
  ADMIN_BRAND_SORT_OPTIONS,
  BRAND_NOTICES,
  BRAND_STATUS_MAP,
  BRAND_STATUS_OPTIONS,
  brandInitials,
  isBrandNotice,
  isValidBrandLogoUrl,
  type AdminBrandQuery,
} from "../lib/brand-meta";
import type { BrandActionData } from "../services/brand-action.server";
import { BrandFormDrawer } from "./BrandFormDrawer";
import "~/features/admin-shared/styles/admin-management.css";
import "../styles/admin-brands.css";

type DrawerState =
  | { readonly mode: "create"; readonly brand: null }
  | { readonly mode: "edit"; readonly brand: BrandItem }
  | null;

interface BrandManagementProps {
  readonly pageData: Page<BrandItem>;
  readonly query: AdminBrandQuery;
  readonly loadError?: string | null;
  readonly actionData?: BrandActionData;
}

function BrandTableThumb({ brand }: { readonly brand: BrandItem }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const logoUrl = brand.logo_url?.trim() ?? "";
  const canShowImage = isValidBrandLogoUrl(logoUrl) && failedUrl !== logoUrl;

  return (
    <div className="adm-brand-thumb">
      {canShowImage ? (
        <img
          src={logoUrl}
          alt={brand.name}
          loading="lazy"
          onError={() => setFailedUrl(logoUrl)}
        />
      ) : (
        <span aria-hidden="true">{brandInitials(brand.name)}</span>
      )}
    </div>
  );
}

function buildAdminBrandPageHref(
  query: AdminBrandQuery,
  targetPage: number,
): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.sort !== "name,asc") params.set("sort", query.sort);
  if (targetPage > 1) params.set("page", String(targetPage));
  if (query.size !== 20) params.set("size", String(query.size));
  const serialized = params.toString();
  return serialized ? `/admin/brands?${serialized}` : "/admin/brands";
}

export function BrandManagement({
  pageData,
  query,
  loadError = null,
  actionData,
}: BrandManagementProps) {
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [deleting, setDeleting] = useState<BrandItem | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [dismissedAction, setDismissedAction] = useState<
    BrandActionData | undefined
  >(undefined);

  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const pendingIntentRef = useRef<string | null>(null);

  const noticeParam = searchParams.get("notice");

  useEffect(() => {
    if (noticeParam === null) return;
    if (isBrandNotice(noticeParam)) {
      setNoticeMessage(BRAND_NOTICES[noticeParam]);
      if (noticeParam === "created" || noticeParam === "updated") {
        setDrawer(null);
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
        setDrawer(null);
      }
    }
  }, [navigation.state, navigation.formData, actionData]);

  const activeActionData =
    actionData && actionData !== dismissedAction ? actionData : undefined;

  const pageLevelError =
    activeActionData?.error &&
    (activeActionData.intent === "delete" || !drawer)
      ? activeActionData.error
      : null;

  const isDeleting =
    navigation.state !== "idle" &&
    navigation.formData?.get("intent") === "delete";

  const hasActiveFilters =
    Boolean(query.q) || Boolean(query.status) || query.sort !== "name,asc";

  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;

  const closeDrawer = useCallback(() => {
    setDrawer(null);
  }, []);

  const openCreate = () => {
    setDeleting(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDrawer({ mode: "create", brand: null });
  };

  const openEdit = (brand: BrandItem) => {
    setDeleting(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDrawer({ mode: "edit", brand });
  };

  const openDelete = (brand: BrandItem) => {
    setDrawer(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDeleting(brand);
  };

  return (
    <section
      className="adm-management"
      aria-labelledby="admin-brands-heading"
    >
      <header className="adm-management__header">
        <div>
          <p className="adm-eyebrow">Taxonomy / Thương hiệu</p>
          <h1 id="admin-brands-heading">Quản lý thương hiệu</h1>
          <p>
            Quản trị danh sách thương hiệu mắt kính, logo hiển thị, nội dung SEO
            và trạng thái công khai trên Storefront.
          </p>
        </div>
        <div
          className="adm-management__summary"
          aria-label="Tổng số thương hiệu"
        >
          <strong>{pageData.totalElements.toLocaleString("vi-VN")}</strong>
          <span>thương hiệu</span>
        </div>
      </header>

      <Form
        method="get"
        action="/admin/brands"
        className="adm-brand-toolbar"
        key={`${query.q}|${query.status}|${query.sort}`}
      >
        <div className="adm-brand-filter-field">
          <label htmlFor="admin-brand-q">Tìm thương hiệu</label>
          <input
            id="admin-brand-q"
            name="q"
            type="search"
            maxLength={120}
            defaultValue={query.q}
            placeholder="Nhập tên hoặc slug…"
          />
        </div>

        <div className="adm-brand-filter-field">
          <label htmlFor="admin-brand-status">Trạng thái</label>
          <select
            id="admin-brand-status"
            name="status"
            defaultValue={query.status}
          >
            <option value="">Tất cả trạng thái</option>
            {BRAND_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-brand-filter-field">
          <label htmlFor="admin-brand-sort">Sắp xếp</label>
          <select id="admin-brand-sort" name="sort" defaultValue={query.sort}>
            {ADMIN_BRAND_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-brand-toolbar__actions">
          <button className="adm-brand-secondary-action" type="submit">
            Lọc
          </button>
          {hasActiveFilters ? (
            <Link className="adm-brand-secondary-action" to="/admin/brands">
              Đặt lại
            </Link>
          ) : null}
          <button
            className="adm-primary-action"
            type="button"
            onClick={openCreate}
          >
            ＋ Thêm thương hiệu
          </button>
        </div>
      </Form>

      {noticeMessage ? (
        <div
          className="adm-brand-banner adm-brand-banner--success"
          role="status"
        >
          <p>{noticeMessage}</p>
          <button
            className="adm-brand-banner__close"
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setNoticeMessage(null)}
          >
            ×
          </button>
        </div>
      ) : null}

      {pageLevelError ? (
        <div className="adm-brand-banner adm-brand-banner--error" role="alert">
          <p>{pageLevelError}</p>
          <button
            className="adm-brand-banner__close"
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
          className="adm-brand-confirm"
          role="region"
          aria-label="Xác nhận xóa thương hiệu"
        >
          <div className="adm-brand-confirm__copy">
            <strong>
              Xác nhận xóa thương hiệu &ldquo;{deleting.name}&rdquo;
            </strong>
            <p>
              Thương hiệu sẽ bị xóa mềm khỏi hệ thống. Thao tác sẽ bị chặn (409)
              nếu vẫn còn sản phẩm đang liên kết.
            </p>
          </div>
          <div className="adm-brand-confirm__actions">
            <button
              className="adm-brand-confirm__cancel"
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
                className="adm-brand-confirm__submit"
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
          <strong>Không thể tải danh sách thương hiệu</strong>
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
              ? "Không tìm thấy thương hiệu phù hợp"
              : "Chưa có thương hiệu nào"}
          </strong>
          <p>
            {hasActiveFilters
              ? "Thử thay đổi từ khóa hoặc đặt lại bộ lọc để xem toàn bộ thương hiệu."
              : "Bắt đầu bằng cách tạo thương hiệu đầu tiên cho cửa hàng."}
          </p>
          {hasActiveFilters ? (
            <Link className="adm-brand-secondary-action" to="/admin/brands">
              Đặt lại bộ lọc
            </Link>
          ) : (
            <button type="button" onClick={openCreate}>
              Tạo thương hiệu đầu tiên
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="adm-resource-table-wrap">
            <table className="adm-resource-table adm-brand-table">
              <caption className="adm-visually-hidden">
                Danh sách thương hiệu quản trị
              </caption>
              <thead>
                <tr>
                  <th>Thương hiệu</th>
                  <th>Slug</th>
                  <th>Trạng thái</th>
                  <th>Sản phẩm</th>
                  <th>Cập nhật</th>
                  <th>
                    <span className="adm-visually-hidden">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageData.content.map((brand) => (
                  <tr key={brand.id}>
                    <th scope="row">
                      <div className="adm-brand-cell">
                        <BrandTableThumb brand={brand} />
                        <div className="adm-brand-meta">
                          <strong>{brand.name}</strong>
                          <span>{brand.info || "Chưa có mô tả thương hiệu"}</span>
                        </div>
                      </div>
                    </th>
                    <td data-label="Slug">
                      <code className="adm-brand-slug">{brand.slug}</code>
                    </td>
                    <td data-label="Trạng thái">
                      <AdminStatusBadge
                        status={BRAND_STATUS_MAP[brand.status]}
                      />
                    </td>
                    <td data-label="Sản phẩm" className="adm-brand-count">
                      {brand.product_count.toLocaleString("vi-VN")}
                    </td>
                    <td data-label="Cập nhật">
                      {formatDateTime(brand.updated_at ?? brand.created_at)}
                    </td>
                    <td>
                      <div className="adm-brand-row-actions">
                        <button
                          className="adm-row-action"
                          type="button"
                          onClick={() => openEdit(brand)}
                        >
                          Sửa
                        </button>
                        <button
                          className="adm-row-action adm-row-action--danger"
                          type="button"
                          onClick={() => openDelete(brand)}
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
            aria-label="Phân trang thương hiệu quản trị"
          >
            <span>
              Trang {currentPage} / {totalPages} · Tổng{" "}
              {pageData.totalElements.toLocaleString("vi-VN")} thương hiệu
            </span>
            <div>
              {hasPrevPage ? (
                <Link
                  className="adm-brand-pagination-link"
                  to={buildAdminBrandPageHref(query, currentPage - 1)}
                >
                  ← Trang trước
                </Link>
              ) : (
                <span
                  className="adm-brand-pagination-link"
                  aria-disabled="true"
                >
                  ← Trang trước
                </span>
              )}
              {hasNextPage ? (
                <Link
                  className="adm-brand-pagination-link"
                  to={buildAdminBrandPageHref(query, currentPage + 1)}
                >
                  Trang sau →
                </Link>
              ) : (
                <span
                  className="adm-brand-pagination-link"
                  aria-disabled="true"
                >
                  Trang sau →
                </span>
              )}
            </div>
          </nav>
        </>
      )}

      <BrandFormDrawer
        open={drawer !== null}
        mode={drawer?.mode ?? "create"}
        brand={drawer?.brand ?? null}
        actionData={activeActionData}
        onClose={closeDrawer}
      />
    </section>
  );
}
