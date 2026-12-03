import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Form, Link, useNavigate, useRevalidator } from "react-router";
import type { Page } from "~/core/api";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import {
  isValidProductImageUrl,
  productInitials,
} from "~/features/admin-products/lib/product-meta";
import { formatVnd } from "~/lib/format";
import {
  buildStorefrontBrandsHref,
  STOREFRONT_BRAND_SORT_OPTIONS,
  type StorefrontBrandQuery,
  type StorefrontBrandSort,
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

function BrandPreviewThumb({
  name,
  imageUrl,
}: {
  readonly name: string;
  readonly imageUrl: string | null;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = imageUrl?.trim() ?? "";
  const canShow = isValidProductImageUrl(trimmed) && failedUrl !== trimmed;

  return (
    <span className="sf-brand-preview__thumb">
      {canShow ? (
        <img
          src={trimmed}
          alt={name}
          width={160}
          height={120}
          loading="lazy"
          onError={() => setFailedUrl(trimmed)}
        />
      ) : (
        <span className="sf-brand-preview__initials" aria-hidden="true">
          {productInitials(name)}
        </span>
      )}
    </span>
  );
}

export function StorefrontBrandDirectory({
  pageData,
  query,
  rootCategories = [],
  loadError = null,
}: StorefrontBrandDirectoryProps) {
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const activeCategory = query.category ?? "";

  const [searchValue, setSearchValue] = useState(query.q);
  const [prevQueryQ, setPrevQueryQ] = useState(query.q);
  if (query.q !== prevQueryQ) {
    setPrevQueryQ(query.q);
    setSearchValue(query.q);
  }

  const [sortValue, setSortValue] = useState<StorefrontBrandSort>(query.sort);
  const [prevQuerySort, setPrevQuerySort] = useState<StorefrontBrandSort>(
    query.sort,
  );
  if (query.sort !== prevQuerySort) {
    setPrevQuerySort(query.sort);
    setSortValue(query.sort);
  }

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const activeQuery = {
    q: query.q,
    category: activeCategory,
    sort: sortValue,
    size: query.size,
  };

  const hasFilters =
    Boolean(query.q) || Boolean(activeCategory) || query.sort !== "name,asc";
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;
  const isOddLayout = pageData.content.length % 2 === 1;

  const clearPendingDebounce = () => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    setSearchValue(nextValue);
    clearPendingDebounce();
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      void navigate(
        buildStorefrontBrandsHref(activeQuery, 1, { q: nextValue.trim() }),
        { preventScrollReset: true },
      );
    }, 300);
  };

  const handleClearSearch = () => {
    clearPendingDebounce();
    setSearchValue("");
    void navigate(buildStorefrontBrandsHref(activeQuery, 1, { q: "" }), {
      preventScrollReset: true,
    });
    searchInputRef.current?.focus();
  };

  const handleSortChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextSort = event.target.value as StorefrontBrandSort;
    setSortValue(nextSort);
    clearPendingDebounce();
    void navigate(
      buildStorefrontBrandsHref(activeQuery, 1, {
        q: searchValue.trim(),
        sort: nextSort,
      }),
      { preventScrollReset: true },
    );
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearPendingDebounce();
    void navigate(
      buildStorefrontBrandsHref(activeQuery, 1, {
        q: searchValue.trim(),
        sort: sortValue,
      }),
      { preventScrollReset: true },
    );
  };

  return (
    <section
      className="sf-brands"
      data-testid="storefront-brands-page"
      aria-labelledby="storefront-brands-heading"
    >
      <div className="sf-brands__container">
        <header className="sf-brands__header">
          <div className="sf-brands__header-main">
            <nav aria-label="Breadcrumb">
              <ol className="sf-brand-breadcrumb">
                <li>
                  <Link to="/">Trang chủ</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">Thương hiệu</li>
              </ol>
            </nav>
            <h1 id="storefront-brands-heading">
              Thương hiệu mắt kính chính hãng
            </h1>
            <p className="sf-brands__lead">
              Tuyển chọn những nhà chế tác gọng kính và tròng kính uy tín tại
              ProjectSale, cân bằng giữa độ bền quang học và cảm giác nhẹ mặt
              mỗi ngày.
            </p>
          </div>
          <div
            className="sf-brands__count"
            data-testid="brand-directory-count"
            aria-label="Tổng số thương hiệu"
          >
            <strong>{pageData.totalElements.toLocaleString("vi-VN")}</strong>
            <span>thương hiệu chính hãng</span>
          </div>
        </header>

        <Form
          method="get"
          action="/brands"
          className="sf-brands__controls"
          role="search"
          aria-label="Lọc và tìm kiếm thương hiệu"
          onSubmit={handleSearchSubmit}
        >
          {activeCategory ? (
            <input type="hidden" name="category" value={activeCategory} />
          ) : null}

          <div className="sf-brands__search-field">
            <label className="sf-brands__sr-only" htmlFor="sf-brand-search">
              Tìm thương hiệu
            </label>
            <div className="sf-brands__search-wrap">
              <input
                ref={searchInputRef}
                id="sf-brand-search"
                name="q"
                type="search"
                maxLength={120}
                data-testid="brand-search-input"
                value={searchValue}
                onChange={handleSearchChange}
                placeholder="Tìm thương hiệu theo tên…"
              />
              {searchValue ? (
                <button
                  type="button"
                  className="sf-brands__clear"
                  data-testid="brand-search-clear"
                  aria-label="Xóa từ khóa tìm kiếm"
                  onClick={handleClearSearch}
                >
                  ×
                </button>
              ) : null}
            </div>
          </div>

          <nav
            className="sf-brands__pills"
            data-testid="brand-category-pills"
            aria-label="Lọc theo dòng sản phẩm"
          >
            <Link
              to={buildStorefrontBrandsHref(activeQuery, 1, { category: "" })}
              className={
                !activeCategory
                  ? "sf-brand-pill sf-brand-pill--active"
                  : "sf-brand-pill"
              }
              data-testid="brand-category-pill-all"
              aria-current={!activeCategory ? "true" : undefined}
            >
              Tất cả
            </Link>
            {rootCategories.map((cat) => {
              const isActive = activeCategory === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  to={buildStorefrontBrandsHref(activeQuery, 1, {
                    category: cat.slug,
                  })}
                  className={
                    isActive
                      ? "sf-brand-pill sf-brand-pill--active"
                      : "sf-brand-pill"
                  }
                  data-testid={`brand-category-pill-${cat.slug}`}
                  aria-current={isActive ? "true" : undefined}
                >
                  {cat.name}
                </Link>
              );
            })}
          </nav>

          <div className="sf-brands__sort-field">
            <label htmlFor="sf-brand-sort">Sắp xếp</label>
            <select
              id="sf-brand-sort"
              name="sort"
              data-testid="brand-sort-select"
              value={sortValue}
              onChange={handleSortChange}
            >
              {STOREFRONT_BRAND_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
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
          <div
            className="sf-brands__state"
            data-testid="brand-error-state"
            role="alert"
          >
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
          <div className="sf-brands__state" data-testid="brand-empty-state">
            <h2>
              {hasFilters
                ? "Không tìm thấy thương hiệu phù hợp"
                : "Chưa có thương hiệu nào đang hiển thị"}
            </h2>
            <p>
              {hasFilters
                ? "Không có thương hiệu nào khớp với bộ lọc hoặc từ khóa tìm kiếm hiện tại. Bạn có thể xóa bộ lọc để xem toàn bộ danh sách."
                : "Danh sách thương hiệu đang được cập nhật. Vui lòng quay lại sau."}
            </p>
            {hasFilters ? (
              <Link
                className="sf-brands__btn"
                to="/brands"
                data-testid="brand-reset-filters"
              >
                Xóa bộ lọc
              </Link>
            ) : null}
          </div>
        ) : (
          <>
            <div
              className="sf-brands__grid"
              data-testid="brand-showcase-grid"
              data-layout={isOddLayout ? "odd-featured" : "even-grid"}
            >
              {pageData.content.map((brand, index) => {
                const isFeatured = isOddLayout && index === 0;
                const brandHref = `/brands/${encodeURIComponent(brand.slug)}`;
                const categoryLines = brand.category_lines ?? [];
                const previewProducts = (brand.preview_products ?? []).slice(
                  0,
                  3,
                );

                return (
                  <article
                    key={brand.id}
                    className={
                      isFeatured
                        ? "sf-brand-card sf-brand-card--featured"
                        : "sf-brand-card"
                    }
                    data-testid="brand-card"
                    data-brand-slug={brand.slug}
                    data-featured={isFeatured ? "true" : "false"}
                  >
                    <Link
                      className="sf-brand-card__media"
                      to={brandHref}
                      aria-label={brand.name}
                    >
                      <BrandLogo
                        name={brand.name}
                        logoUrl={brand.logo_url}
                        variant={isFeatured ? "featured" : "card"}
                        eagerImage={index < 3}
                        highPriorityImage={index === 0}
                      />
                    </Link>

                    <div className="sf-brand-card__content">
                      <div className="sf-brand-card__head">
                        <div
                          className="sf-brand-card__categories"
                          data-testid="brand-card-categories"
                        >
                          {categoryLines.map((line) => (
                            <span
                              key={line.slug}
                              className="sf-brand-card__cat-tag"
                            >
                              {line.name}
                            </span>
                          ))}
                        </div>
                        <span
                          className="sf-brand-card__count"
                          data-testid="brand-card-count"
                        >
                          {brand.product_count.toLocaleString("vi-VN")} sản phẩm
                        </span>
                      </div>

                      <div className="sf-brand-card__body">
                        <h2>
                          <Link to={brandHref}>{brand.name}</Link>
                        </h2>
                        <p>
                          {brand.info ||
                            `Bộ sưu tập mắt kính chính hãng từ ${brand.name} tại ProjectSale.`}
                        </p>
                      </div>

                      {previewProducts.length > 0 ? (
                        <div
                          className="sf-brand-card__previews"
                          data-testid="brand-card-previews"
                        >
                          {previewProducts.map((product) => (
                            <Link
                              key={product.id}
                              className="sf-brand-preview"
                              data-testid="brand-preview-product"
                              to={`/products/${encodeURIComponent(product.slug)}`}
                            >
                              <BrandPreviewThumb
                                name={product.name}
                                imageUrl={product.primary_image_url}
                              />
                              <span className="sf-brand-preview__meta">
                                <span className="sf-brand-preview__name">
                                  {product.name}
                                </span>
                                <span className="sf-brand-preview__price">
                                  {formatVnd(product.min_price)}
                                </span>
                              </span>
                            </Link>
                          ))}
                        </div>
                      ) : null}

                      <div className="sf-brand-card__foot">
                        <Link
                          className="sf-brand-card__link"
                          data-testid="brand-card-cta"
                          to={brandHref}
                        >
                          Khám phá bộ sưu tập →
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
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
                      to={buildStorefrontBrandsHref(
                        activeQuery,
                        currentPage - 1,
                      )}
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
                      to={buildStorefrontBrandsHref(
                        activeQuery,
                        currentPage + 1,
                      )}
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
