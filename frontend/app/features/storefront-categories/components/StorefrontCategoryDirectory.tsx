import { Link, useRevalidator } from "react-router";
import type { Page } from "~/core/api";
import type {
  CategoryItem,
  CategoryTreeNode,
} from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
} from "~/features/admin-products/api/product.types";
import {
  buildCategoryCountMap,
  buildStorefrontCategoriesHref,
  type StorefrontCategoryQuery,
} from "../lib/storefront-category-query";
import { CategoryThumbnail } from "./CategoryThumbnail";
import "../styles/storefront-categories.css";

interface StorefrontCategoryDirectoryProps {
  readonly pageData: Page<CategoryItem>;
  readonly tree: ReadonlyArray<CategoryTreeNode>;
  readonly query: StorefrontCategoryQuery;
  readonly facets?: ProductFacets;
  readonly loadError?: string | null;
}

function collectDescendants(
  nodes: ReadonlyArray<CategoryTreeNode>,
): CategoryTreeNode[] {
  const result: CategoryTreeNode[] = [];
  for (const node of nodes) {
    result.push(node);
    if (node.children.length > 0) {
      result.push(...collectDescendants(node.children));
    }
  }
  return result;
}

export function StorefrontCategoryDirectory({
  pageData,
  tree,
  query,
  facets = EMPTY_PRODUCT_FACETS,
  loadError = null,
}: StorefrontCategoryDirectoryProps) {
  const revalidator = useRevalidator();
  const hasFilters = Boolean(query.q) || query.sort !== "name,asc";
  const showGroupedShowcase = !loadError && !hasFilters && tree.length > 0;
  const countMap = buildCategoryCountMap(facets);
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;

  const resolveCount = (id: string, slug: string, fallback: number): number =>
    countMap.get(id) ?? countMap.get(slug) ?? fallback;
  const totalProducts = tree.reduce(
    (sum, root) => sum + resolveCount(root.id, root.slug, root.product_count),
    0,
  );

  return (
    <section
      className="sf-cats"
      aria-labelledby="storefront-categories-heading"
    >
      <div className="sf-cats__container">
        <header className="sf-cats__header">
          <div className="sf-cats__header-main">
            <nav aria-label="Breadcrumb">
              <ol className="sf-cat-breadcrumb">
                <li>
                  <Link to="/">Trang chủ</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">Danh mục</li>
              </ol>
            </nav>
            <h1 id="storefront-categories-heading">Danh mục sản phẩm</h1>
            <p className="sf-cats__lead">
              Bốn nhóm sản phẩm cốt lõi và các nhánh con chuyên biệt — chọn trực
              tiếp theo kiểu gọng, nhu cầu thị lực hoặc phụ kiện bảo quản.
            </p>
          </div>
          <dl className="sf-cats__metrics">
            <div aria-label="Tổng số danh mục">
              <dt>danh mục</dt>
              <dd>{pageData.totalElements.toLocaleString("vi-VN")}</dd>
            </div>
            {totalProducts > 0 ? (
              <div>
                <dt>mẫu đang bán</dt>
                <dd>{totalProducts.toLocaleString("vi-VN")}</dd>
              </div>
            ) : null}
          </dl>
        </header>

        {hasFilters ? (
          <div className="sf-cats__filter-bar">
            <span>
              {query.q ? <>Từ khóa: &ldquo;{query.q}&rdquo; · </> : null}
              {pageData.totalElements.toLocaleString("vi-VN")} danh mục phù hợp
            </span>
            <Link className="sf-cats__btn sf-cats__btn--ghost" to="/categories">
              Đặt lại
            </Link>
          </div>
        ) : null}

        {loadError ? (
          <div className="sf-cats__state" role="alert">
            <h2>Tạm thời chưa thể tải danh sách danh mục</h2>
            <p>{loadError}</p>
            <button
              className="sf-cats__btn"
              type="button"
              onClick={() => void revalidator.revalidate()}
            >
              Thử lại
            </button>
          </div>
        ) : showGroupedShowcase ? (
          <section
            className="sf-cats__showcase sf-cat-lookbook"
            data-testid="category-grouped-showcase"
            aria-label="Nhóm danh mục sản phẩm"
          >
            {tree.map((root) => {
              const rootCount = resolveCount(
                root.id,
                root.slug,
                root.product_count,
              );
              const rootHref = `/categories/${encodeURIComponent(root.slug)}`;
              const descendants = collectDescendants(root.children);
              return (
                <article key={root.id} className="sf-cat-look">
                  <Link
                    className="sf-cat-look__media"
                    to={rootHref}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <CategoryThumbnail
                      name={root.name}
                      imageUrl={root.image_url}
                      variant="card"
                    />
                  </Link>
                  <div className="sf-cat-look__top">
                    <h2>
                      <Link to={rootHref}>{root.name}</Link>
                    </h2>
                    <span>{rootCount.toLocaleString("vi-VN")} mẫu kính</span>
                  </div>
                  <p className="sf-cat-look__desc">
                    {root.meta_description ||
                      `Bộ sưu tập ${root.name} chính hãng tại ProjectSale.`}
                  </p>
                  <ul className="sf-cat-look__links">
                    {descendants.length > 0 ? (
                      descendants.map((node) => {
                        const nodeCount = resolveCount(
                          node.id,
                          node.slug,
                          node.product_count,
                        );
                        return (
                          <li key={node.id}>
                            <Link
                              to={`/categories/${encodeURIComponent(node.slug)}`}
                            >
                              <span>{node.name}</span>
                              <em>
                                {nodeCount.toLocaleString("vi-VN")} mẫu{" "}
                                <span aria-hidden="true">→</span>
                              </em>
                            </Link>
                          </li>
                        );
                      })
                    ) : (
                      <li>
                        <Link to={rootHref}>
                          <span>Khám phá {root.name}</span>
                          <em aria-hidden="true">→</em>
                        </Link>
                      </li>
                    )}
                  </ul>
                </article>
              );
            })}
          </section>
        ) : pageData.content.length === 0 ? (
          <div className="sf-cats__state">
            <h2>
              {hasFilters
                ? "Không tìm thấy danh mục phù hợp"
                : "Chưa có danh mục nào đang hiển thị"}
            </h2>
            <p>
              {hasFilters
                ? "Không có danh mục nào khớp với từ khóa hoặc bộ lọc hiện tại. Bạn có thể đặt lại bộ lọc để xem toàn bộ danh sách."
                : "Hệ thống danh mục đang được cập nhật. Vui lòng quay lại sau."}
            </p>
            {hasFilters ? (
              <Link className="sf-cats__btn" to="/categories">
                Đặt lại bộ lọc
              </Link>
            ) : null}
          </div>
        ) : (
          <>
            <div
              className="sf-cats__flat-grid"
              data-testid="category-flat-grid"
            >
              {pageData.content.map((category) => {
                const count = resolveCount(
                  category.id,
                  category.slug,
                  category.product_count,
                );
                return (
                  <article key={category.id} className="sf-cat-card">
                    <div className="sf-cat-card__head">
                      <CategoryThumbnail
                        name={category.name}
                        imageUrl={category.image_url}
                        variant="card"
                      />
                      <span className="sf-cat-card__count">
                        {count.toLocaleString("vi-VN")} mẫu kính
                      </span>
                    </div>

                    <div className="sf-cat-card__body">
                      <h2>
                        <Link
                          to={`/categories/${encodeURIComponent(category.slug)}`}
                        >
                          {category.name}
                        </Link>
                      </h2>
                      <p>
                        {category.meta_description ||
                          `Khám phá danh mục ${category.name} chính hãng tại ProjectSale.`}
                      </p>
                    </div>

                    <div className="sf-cat-card__foot">
                      <Link
                        className="sf-cat-card__link"
                        to={`/categories/${encodeURIComponent(category.slug)}`}
                      >
                        Khám phá danh mục →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {pageData.totalPages > 1 ? (
              <nav
                className="sf-cats__pagination"
                aria-label="Phân trang danh mục"
              >
                <span className="sf-cats__pagination-info">
                  Trang {currentPage} / {totalPages}
                </span>
                <div className="sf-cats__pagination-links">
                  {hasPrevPage ? (
                    <Link
                      className="sf-cats__page-link"
                      to={buildStorefrontCategoriesHref(query, currentPage - 1)}
                    >
                      ← Trang trước
                    </Link>
                  ) : (
                    <span className="sf-cats__page-link" aria-disabled="true">
                      ← Trang trước
                    </span>
                  )}
                  {hasNextPage ? (
                    <Link
                      className="sf-cats__page-link"
                      to={buildStorefrontCategoriesHref(query, currentPage + 1)}
                    >
                      Trang sau →
                    </Link>
                  ) : (
                    <span className="sf-cats__page-link" aria-disabled="true">
                      Trang sau →
                    </span>
                  )}
                </div>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
