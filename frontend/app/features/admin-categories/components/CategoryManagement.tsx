import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Form,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { AdminStatusBadge } from "~/features/admin-shared/components/AdminStatusBadge";
import { formatDateTime } from "~/lib/format";
import type { AdminCategoryNode } from "../api/category.types";
import {
  CATEGORY_NOTICES,
  CATEGORY_STATUS_MAP,
  isCategoryNotice,
} from "../lib/category-meta";
import { flattenCategoryTree } from "../lib/flatten-tree";
import type { CategoryActionData } from "../services/category-action.server";
import { CategoryFormDrawer } from "./CategoryFormDrawer";
import "~/features/admin-shared/styles/admin-management.css";
import "../styles/admin-categories.css";

type DrawerState =
  | { readonly mode: "create"; readonly category: null }
  | { readonly mode: "edit"; readonly category: AdminCategoryNode }
  | null;

interface CategoryManagementProps {
  readonly tree: ReadonlyArray<AdminCategoryNode>;
  readonly loadError?: string | null;
  readonly actionData?: CategoryActionData;
}

export function CategoryManagement({
  tree,
  loadError = null,
  actionData,
}: CategoryManagementProps) {
  const flatRows = useMemo(() => flattenCategoryTree(tree), [tree]);
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [deleting, setDeleting] = useState<AdminCategoryNode | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [dismissedAction, setDismissedAction] = useState<
    CategoryActionData | undefined
  >(undefined);

  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const pendingIntentRef = useRef<string | null>(null);

  const noticeParam = searchParams.get("notice");

  useEffect(() => {
    if (noticeParam === null) return;
    if (isCategoryNotice(noticeParam)) {
      setNoticeMessage(CATEGORY_NOTICES[noticeParam]);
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

  const stats = useMemo(() => {
    let active = 0;
    let hidden = 0;
    let pending = 0;
    for (const row of flatRows) {
      if (row.node.status === "ACTIVE") active += 1;
      else if (row.node.status === "UNACTIVE") hidden += 1;
      else pending += 1;
    }
    return { active, hidden, pending };
  }, [flatRows]);

  const closeDrawer = useCallback(() => {
    setDrawer(null);
  }, []);

  const openCreate = () => {
    setDeleting(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDrawer({ mode: "create", category: null });
  };

  const openEdit = (category: AdminCategoryNode) => {
    setDeleting(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDrawer({ mode: "edit", category });
  };

  const openDelete = (category: AdminCategoryNode) => {
    setDrawer(null);
    setNoticeMessage(null);
    setDismissedAction(actionData);
    setDeleting(category);
  };

  return (
    <section
      className="adm-management"
      aria-labelledby="admin-categories-heading"
    >
      <header className="adm-management__header">
        <div>
          <p className="adm-eyebrow">Taxonomy / Danh mục</p>
          <h1 id="admin-categories-heading">Quản lý danh mục</h1>
          <p>
            Tổ chức cây danh mục sản phẩm tối đa 3 cấp, thứ tự hiển thị và
            trạng thái công khai trên cửa hàng.
          </p>
        </div>
        <div className="adm-management__summary" aria-label="Tổng số danh mục">
          <strong>{flatRows.length.toLocaleString("vi-VN")}</strong>
          <span>danh mục</span>
        </div>
      </header>

      <div className="adm-cat-bar">
        <div className="adm-cat-stats" aria-label="Tóm tắt trạng thái danh mục">
          <span className="adm-cat-stat">
            Đang hiển thị <strong>{stats.active}</strong>
          </span>
          <span className="adm-cat-stat">
            Đã ẩn <strong>{stats.hidden}</strong>
          </span>
          <span className="adm-cat-stat">
            Chờ duyệt <strong>{stats.pending}</strong>
          </span>
        </div>
        <button
          className="adm-primary-action"
          type="button"
          onClick={openCreate}
        >
          ＋ Thêm danh mục
        </button>
      </div>

      {noticeMessage ? (
        <div
          className="adm-cat-banner adm-cat-banner--success"
          role="status"
        >
          <p>{noticeMessage}</p>
          <button
            className="adm-cat-banner__close"
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setNoticeMessage(null)}
          >
            ×
          </button>
        </div>
      ) : null}

      {pageLevelError ? (
        <div className="adm-cat-banner adm-cat-banner--error" role="alert">
          <p>{pageLevelError}</p>
          <button
            className="adm-cat-banner__close"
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
          className="adm-cat-confirm"
          role="region"
          aria-label="Xác nhận xóa danh mục"
        >
          <div className="adm-cat-confirm__copy">
            <strong>Xác nhận xóa danh mục &ldquo;{deleting.name}&rdquo;</strong>
            <p>
              Danh mục sẽ bị xóa mềm khỏi hệ thống. Thao tác sẽ bị chặn nếu còn
              danh mục con hoặc sản phẩm.
            </p>
          </div>
          <div className="adm-cat-confirm__actions">
            <button
              className="adm-cat-confirm__cancel"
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
                className="adm-cat-confirm__submit"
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
          <strong>Không thể tải cây danh mục</strong>
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => void revalidator.revalidate()}
          >
            Thử lại
          </button>
        </div>
      ) : flatRows.length === 0 ? (
        <div className="adm-resource-state">
          <strong>Chưa có danh mục nào</strong>
          <p>Bắt đầu bằng cách tạo danh mục gốc đầu tiên cho cửa hàng.</p>
          <button type="button" onClick={openCreate}>
            Tạo danh mục đầu tiên
          </button>
        </div>
      ) : (
        <div className="adm-resource-table-wrap">
          <table className="adm-resource-table adm-cat-table">
            <caption className="adm-visually-hidden">
              Cây danh mục quản trị
            </caption>
            <thead>
              <tr>
                <th>Tên danh mục</th>
                <th>Slug</th>
                <th>Trạng thái</th>
                <th>Thứ tự</th>
                <th>Cập nhật</th>
                <th>
                  <span className="adm-visually-hidden">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {flatRows.map((row) => (
                <tr key={row.node.id}>
                  <th scope="row">
                    <div
                      className="adm-cat-tree-cell"
                      data-depth={row.depth}
                    >
                      {row.depth > 1 ? (
                        <span className="adm-cat-branch" aria-hidden="true">
                          └
                        </span>
                      ) : null}
                      <div className="adm-cat-tree-meta">
                        <strong>{row.node.name}</strong>
                        <span>
                          Cấp {row.depth} ·{" "}
                          {row.depth === 1
                            ? "Danh mục gốc"
                            : row.depth === 2
                              ? "Danh mục con"
                              : "Danh mục cháu"}
                        </span>
                      </div>
                    </div>
                  </th>
                  <td data-label="Slug">
                    <code className="adm-cat-slug">{row.node.slug}</code>
                  </td>
                  <td data-label="Trạng thái">
                    <AdminStatusBadge
                      status={CATEGORY_STATUS_MAP[row.node.status]}
                    />
                  </td>
                  <td data-label="Thứ tự" className="adm-cat-order">
                    {row.node.sort_order}
                  </td>
                  <td data-label="Cập nhật">
                    {formatDateTime(row.node.updated_at ?? row.node.created_at)}
                  </td>
                  <td>
                    <div className="adm-cat-row-actions">
                      <button
                        className="adm-row-action"
                        type="button"
                        onClick={() => openEdit(row.node)}
                      >
                        Sửa
                      </button>
                      <button
                        className="adm-row-action adm-row-action--danger"
                        type="button"
                        onClick={() => openDelete(row.node)}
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
      )}

      <CategoryFormDrawer
        open={drawer !== null}
        mode={drawer?.mode ?? "create"}
        category={drawer?.category ?? null}
        tree={tree}
        actionData={activeActionData}
        onClose={closeDrawer}
      />
    </section>
  );
}
