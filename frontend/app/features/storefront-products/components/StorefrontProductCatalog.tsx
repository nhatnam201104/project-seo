import { Form, Link, useRevalidator } from "react-router";
import type { Page } from "~/core/api";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { FlatCategoryRow } from "~/features/admin-categories/lib/flatten-tree";
import { formatParentOptionLabel } from "~/features/admin-categories/lib/flatten-tree";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { formatVnd } from "~/lib/format";
import {
  buildStorefrontProductsHref,
  DEFAULT_STOREFRONT_PRODUCT_SORT,
  hasActiveStorefrontProductFilters,
  STOREFRONT_PRODUCT_GENDER_OPTIONS,
  STOREFRONT_PRODUCT_SORT_OPTIONS,
  type StorefrontProductQuery,
} from "../lib/storefront-product-query";
import { ProductCard } from "./ProductCard";
import "../styles/storefront-products.css";

interface StorefrontProductCatalogProps {
  readonly pageData: Page<ProductListItem>;
  readonly query: StorefrontProductQuery;
  readonly categories: ReadonlyArray<FlatCategoryRow>;
  readonly brands: ReadonlyArray<BrandItem>;
  readonly categoryName?: string | null;
  readonly brandName?: string | null;
  readonly loadError?: string | null;
}

function genderLabel(value: string): string {
  const match = STOREFRONT_PRODUCT_GENDER_OPTIONS.find(
    (option) => option.value === value,
  );
  return match ? match.label : value;
}

function sortLabel(value: string): string {
  const match = STOREFRONT_PRODUCT_SORT_OPTIONS.find(
    (option) => option.value === value,
  );
  return match ? match.label : value;
}

function visiblePages(current: number, total: number): number[] {
  const pages: number[] = [];
  const start = Math.max(1, current - 2);
  const end = Math.min(total, current + 2);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  return pages;
}

export function StorefrontProductCatalog({
  pageData,
  query,
  categories,
  brands,
  categoryName = null,
  brandName = null,
  loadError = null,
}: StorefrontProductCatalogProps) {
  const revalidator = useRevalidator();
  const hasFilters = hasActiveStorefrontProductFilters(query);
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;
  const outOfRangePage =
    pageData.totalElements > 0 &&
    pageData.content.length === 0 &&
    currentPage > pageData.totalPages;

  const chips: Array<{ key: string; label: string; removeHref: string }> = [];
  if (query.q) {
    chips.push({
      key: "q",
      label: `Từ khóa: "${query.q}"`,
      removeHref: buildStorefrontProductsHref(query, { q: "", page: 1 }),
    });
  }
  if (query.category) {
    chips.push({
      key: "category",
      label: `Danh mục: ${categoryName || query.category}`,
      removeHref: buildStorefrontProductsHref(query, { category: "", page: 1 }),
    });
  }
  if (query.brand) {
    chips.push({
      key: "brand",
      label: `Thương hiệu: ${brandName || query.brand}`,
      removeHref: buildStorefrontProductsHref(query, { brand: "", page: 1 }),
    });
  }
  if (query.gender) {
    chips.push({
      key: "gender",
      label: `Giới tính: ${genderLabel(query.gender)}`,
      removeHref: buildStorefrontProductsHref(query, { gender: "", page: 1 }),
    });
  }
  if (query.minPrice !== null) {
    chips.push({
      key: "minPrice",
      label: `Từ: ${formatVnd(query.minPrice)}`,
      removeHref: buildStorefrontProductsHref(query, {
        minPrice: null,
        page: 1,
      }),
    });
  }
  if (query.maxPrice !== null) {
    chips.push({
      key: "maxPrice",
      label: `Đến: ${formatVnd(query.maxPrice)}`,
      removeHref: buildStorefrontProductsHref(query, {
        maxPrice: null,
        page: 1,
      }),
    });
  }
  if (query.sort !== DEFAULT_STOREFRONT_PRODUCT_SORT) {
    chips.push({
      key: "sort",
      label: `Sắp xếp: ${sortLabel(query.sort)}`,
      removeHref: buildStorefrontProductsHref(query, {
        sort: DEFAULT_STOREFRONT_PRODUCT_SORT,
        page: 1,
      }),
    });
  }

  const heading =
    categoryName && brandName
      ? `${categoryName} — ${brandName}`
      : categoryName
        ? categoryName
        : brandName
          ? `Sản phẩm ${brandName}`
          : "Sản phẩm mắt kính chính hãng";

  return (
    <section
      className="sf-prods"
      aria-labelledby="storefront-products-heading"
    >
      <div className="sf-prods__container">
        <header className="sf-prods__header">
          <div>
            <p className="sf-prods__eyebrow">PRODUCT CATALOG / PROJECTSALE</p>
            <h1 id="storefront-products-heading">{heading}</h1>
            <p className="sf-prods__lead">
              Gọng kính, kính mát và tròng kính chính hãng với giá niêm yết minh
              bạch. Lọc nhanh theo danh mục, thương hiệu, giới tính và khoảng
              giá phù hợp.
            </p>
          </div>
          <div className="sf-prods__count" aria-label="Tổng số sản phẩm">
            <strong>{pageData.totalElements.toLocaleString("vi-VN")}</strong>
            <span>Sản phẩm đang bán</span>
          </div>
        </header>

        <Form
          method="get"
          action="/products"
          className="sf-prods__controls"
          role="search"
          aria-label="Tìm kiếm và lọc sản phẩm"
          key={`${query.q}|${query.category}|${query.brand}|${query.gender}|${query.minPrice ?? ""}|${query.maxPrice ?? ""}|${query.sort}`}
        >
          <div className="sf-prods__field sf-prods__field--wide">
            <label htmlFor="sf-prod-q">Tìm sản phẩm</label>
            <input
              id="sf-prod-q"
              name="q"
              type="search"
              maxLength={120}
              defaultValue={query.q}
              placeholder="Tên gọng, chất liệu, thương hiệu hoặc mã SKU…"
            />
          </div>

          <div className="sf-prods__field">
            <label htmlFor="sf-prod-category">Danh mục</label>
            <select
              id="sf-prod-category"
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

          <div className="sf-prods__field">
            <label htmlFor="sf-prod-brand">Thương hiệu</label>
            <select
              id="sf-prod-brand"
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

          <div className="sf-prods__field">
            <label htmlFor="sf-prod-gender">Giới tính</label>
            <select
              id="sf-prod-gender"
              name="gender"
              defaultValue={query.gender}
            >
              <option value="">Tất cả</option>
              {STOREFRONT_PRODUCT_GENDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sf-prods__field">
            <label htmlFor="sf-prod-min-price">Giá từ (₫)</label>
            <input
              id="sf-prod-min-price"
              name="minPrice"
              type="number"
              min={0}
              step={50000}
              defaultValue={query.minPrice ?? ""}
              placeholder="0"
            />
          </div>

          <div className="sf-prods__field">
            <label htmlFor="sf-prod-max-price">Giá đến (₫)</label>
            <input
              id="sf-prod-max-price"
              name="maxPrice"
              type="number"
              min={0}
              step={50000}
              defaultValue={query.maxPrice ?? ""}
              placeholder="5000000"
            />
          </div>

          <div className="sf-prods__field">
            <label htmlFor="sf-prod-sort">Sắp xếp</label>
            <select id="sf-prod-sort" name="sort" defaultValue={query.sort}>
              {STOREFRONT_PRODUCT_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sf-prods__control-actions">
            <button className="sf-prods__btn" type="submit">
              Áp dụng bộ lọc
            </button>
            {hasFilters ? (
              <Link
                className="sf-prods__btn sf-prods__btn--ghost"
                to="/products"
              >
                Xóa tất cả bộ lọc
              </Link>
            ) : null}
          </div>
        </Form>

        {query.priceRangeSwapped ? (
          <p className="sf-prods__notice" role="status">
            Khoảng giá đã được tự động điều chỉnh từ thấp đến cao để đảm bảo kết
            quả chính xác.
          </p>
        ) : null}

        {chips.length > 0 ? (
          <div className="sf-prods__chips" aria-label="Bộ lọc đang áp dụng">
            {chips.map((chip) => (
              <Link
                key={chip.key}
                className="sf-prods__chip"
                to={chip.removeHref}
                aria-label={`Xóa bộ lọc ${chip.label}`}
              >
                <span>{chip.label}</span>
                <span aria-hidden="true">×</span>
              </Link>
            ))}
            <Link className="sf-prods__chip-clear" to="/products">
              Xóa tất cả bộ lọc
            </Link>
          </div>
        ) : null}

        {loadError ? (
          <div className="sf-prods__state" role="alert">
            <h2>Tạm thời chưa thể tải danh sách sản phẩm</h2>
            <p>{loadError}</p>
            <button
              className="sf-prods__btn"
              type="button"
              onClick={() => void revalidator.revalidate()}
            >
              Thử lại
            </button>
          </div>
        ) : pageData.content.length === 0 ? (
          <div className="sf-prods__state">
            <h2>
              {outOfRangePage
                ? "Trang bạn yêu cầu vượt quá danh sách hiện có"
                : hasFilters
                  ? "Không tìm thấy sản phẩm phù hợp"
                  : "Chưa có sản phẩm nào đang hiển thị"}
            </h2>
            <p>
              {outOfRangePage
                ? "Bạn có thể quay về trang đầu tiên hoặc điều chỉnh lại bộ lọc hiện tại."
                : hasFilters
                  ? "Không có sản phẩm nào khớp với điều kiện tìm kiếm hiện tại. Hãy thử nới lỏng bộ lọc hoặc xóa bộ lọc."
                  : "Bộ sưu tập sản phẩm đang được cập nhật. Vui lòng quay lại sau."}
            </p>
            <div className="sf-prods__state-actions">
              {outOfRangePage ? (
                <Link
                  className="sf-prods__btn"
                  to={buildStorefrontProductsHref(query, { page: 1 })}
                >
                  Quay về trang 1
                </Link>
              ) : null}
              {hasFilters ? (
                <Link
                  className="sf-prods__btn sf-prods__btn--ghost"
                  to="/products"
                >
                  Xóa tất cả bộ lọc
                </Link>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <div className="sf-prods__grid">
              {pageData.content.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {pageData.totalPages > 1 ? (
              <nav
                className="sf-prods__pagination"
                aria-label="Phân trang sản phẩm"
              >
                <span className="sf-prods__pagination-info">
                  Trang {currentPage} / {totalPages} · Tổng{" "}
                  {pageData.totalElements.toLocaleString("vi-VN")} sản phẩm
                </span>
                <div className="sf-prods__pagination-links">
                  {hasPrevPage ? (
                    <Link
                      className="sf-prods__page-link"
                      to={buildStorefrontProductsHref(query, {
                        page: currentPage - 1,
                      })}
                    >
                      ← Trang trước
                    </Link>
                  ) : (
                    <span className="sf-prods__page-link" aria-disabled="true">
                      ← Trang trước
                    </span>
                  )}

                  {visiblePages(currentPage, totalPages).map((pageNum) =>
                    pageNum === currentPage ? (
                      <span
                        key={pageNum}
                        className="sf-prods__page-link sf-prods__page-link--current"
                        aria-current="page"
                      >
                        {pageNum}
                      </span>
                    ) : (
                      <Link
                        key={pageNum}
                        className="sf-prods__page-link"
                        to={buildStorefrontProductsHref(query, {
                          page: pageNum,
                        })}
                      >
                        {pageNum}
                      </Link>
                    ),
                  )}

                  {hasNextPage ? (
                    <Link
                      className="sf-prods__page-link"
                      to={buildStorefrontProductsHref(query, {
                        page: currentPage + 1,
                      })}
                    >
                      Trang sau →
                    </Link>
                  ) : (
                    <span className="sf-prods__page-link" aria-disabled="true">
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
