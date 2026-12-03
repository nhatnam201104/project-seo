import { Form, Link, useRevalidator } from "react-router";
import type { Page } from "~/core/api";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import {
  buildStorefrontBrandsHref,
  STOREFRONT_BRAND_SORT_OPTIONS,
  type StorefrontBrandQuery,
} from "../lib/storefront-brand-query";
import { BrandLogo } from "./BrandLogo";
import "../styles/storefront-brands.css";

export interface StorefrontBrandDirectoryProps {
  readonly pageData: Page<BrandItem>;
  readonly query: Omit<StorefrontBrandQuery, "category"> & {
    readonly category?: string;
  };
  readonly rootCategories?: readonly BrandCategoryLine[];
  readonly loadError?: string | null;
}

export function StorefrontBrandDirectory({
  pageData,
  query,
  rootCategories: _rootCategories = [],
  loadError = null,
}: StorefrontBrandDirectoryProps) {
  const revalidator = useRevalidator();
  const hasFilters = Boolean(query.q) || query.sort !== "name,asc";
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;

  return (
    <section
      className="sf-brands"
      aria-labelledby="storefront-brands-heading"
    >
      <div className="sf-brands__container">
        <header className="sf-brands__header">
          <div>
            <p className="sf-brands__eyebrow">BRAND DIRECTORY / PROJECTSALE</p>
            <h1 id="storefront-brands-heading">
              Thương hiệu mắt kính chính hãng
            </h1>
            <p className="sf-brands__lead">
              Khám phá danh mục thương hiệu đang phân phối tại ProjectSale. Tìm
              kiếm theo tên thương hiệu và xem chi tiết từng bộ sưu tập.
            </p>
          </div>
          <div className="sf-brands__count" aria-label="Tổng số thương hiệu">
            <strong>{pageData.totalElements.toLocaleString("vi-VN")}</strong>
            <span>Thương hiệu hiển thị</span>
          </div>
        </header>

        <Form
          method="get"
          action="/brands"
          className="sf-brands__controls"
          role="search"
          aria-label="Lọc và tìm kiếm thương hiệu"
          key={`${query.q}|${query.sort}`}
        >
          <div className="sf-brands__field">
            <label htmlFor="sf-brand-search">Tìm thương hiệu</label>
            <input
              id="sf-brand-search"
              name="q"
              type="search"
              maxLength={120}
              defaultValue={query.q}
              placeholder="Ví dụ: Ray-Ban, Oakley, Gentle Monster…"
            />
          </div>

          <div className="sf-brands__field">
            <label htmlFor="sf-brand-sort">Sắp xếp</label>
            <select id="sf-brand-sort" name="sort" defaultValue={query.sort}>
              {STOREFRONT_BRAND_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sf-brands__control-actions">
            <button className="sf-brands__btn" type="submit">
              Lọc thương hiệu
            </button>
            {hasFilters ? (
              <Link
                className="sf-brands__btn sf-brands__btn--ghost"
                to="/brands"
              >
                Đặt lại
              </Link>
            ) : null}
          </div>
        </Form>

        {query.q ? (
          <div className="sf-brands__meta-bar">
            <span>Từ khóa: &ldquo;{query.q}&rdquo;</span>
            <span>
              {pageData.totalElements.toLocaleString("vi-VN")} kết quả
            </span>
          </div>
        ) : null}

        {loadError ? (
          <div className="sf-brands__state" role="alert">
            <h2>Tạm thời chưa thể tải danh sách thương hiệu</h2>
            <p>{loadError}</p>
            <button
              className="sf-brands__btn"
              type="button"
              onClick={() => void revalidator.revalidate()}
            >
              Thử lại
            </button>
          </div>
        ) : pageData.content.length === 0 ? (
          <div className="sf-brands__state">
            <h2>
              {hasFilters
                ? "Không tìm thấy thương hiệu phù hợp"
                : "Chưa có thương hiệu nào đang hiển thị"}
            </h2>
            <p>
              {hasFilters
                ? "Không có thương hiệu nào khớp với từ khóa tìm kiếm hiện tại. Bạn có thể đặt lại bộ lọc để xem toàn bộ danh sách."
                : "Danh sách thương hiệu đang được cập nhật. Vui lòng quay lại sau."}
            </p>
            {hasFilters ? (
              <Link className="sf-brands__btn" to="/brands">
                Đặt lại bộ lọc
              </Link>
            ) : null}
          </div>
        ) : (
          <>
            <div className="sf-brands__grid">
              {pageData.content.map((brand) => (
                <article key={brand.id} className="sf-brand-card">
                  <div className="sf-brand-card__head">
                    <BrandLogo
                      name={brand.name}
                      logoUrl={brand.logo_url}
                      variant="card"
                    />
                    <span className="sf-brand-card__count">
                      {brand.product_count.toLocaleString("vi-VN")} sản phẩm
                    </span>
                  </div>

                  <div className="sf-brand-card__body">
                    <h2>
                      <Link to={`/brands/${encodeURIComponent(brand.slug)}`}>
                        {brand.name}
                      </Link>
                    </h2>
                    <p>
                      {brand.info ||
                        `Bộ sưu tập mắt kính chính hãng từ ${brand.name} tại ProjectSale.`}
                    </p>
                  </div>

                  <div className="sf-brand-card__foot">
                    <span className="sf-brand-card__slug">/{brand.slug}</span>
                    <Link
                      className="sf-brand-card__link"
                      to={`/brands/${encodeURIComponent(brand.slug)}`}
                    >
                      Xem thương hiệu →
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {pageData.totalPages > 1 ? (
              <nav
                className="sf-brands__pagination"
                aria-label="Phân trang thương hiệu"
              >
                <span className="sf-brands__pagination-info">
                  Trang {currentPage} / {totalPages}
                </span>
                <div className="sf-brands__pagination-links">
                  {hasPrevPage ? (
                    <Link
                      className="sf-brands__page-link"
                      to={buildStorefrontBrandsHref(query, currentPage - 1)}
                    >
                      ← Trang trước
                    </Link>
                  ) : (
                    <span className="sf-brands__page-link" aria-disabled="true">
                      ← Trang trước
                    </span>
                  )}
                  {hasNextPage ? (
                    <Link
                      className="sf-brands__page-link"
                      to={buildStorefrontBrandsHref(query, currentPage + 1)}
                    >
                      Trang sau →
                    </Link>
                  ) : (
                    <span className="sf-brands__page-link" aria-disabled="true">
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
