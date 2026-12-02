import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link, useNavigate, useRevalidator } from "react-router";
import type { Page } from "~/core/api";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import { formatVnd } from "~/lib/format";
import {
  buildStorefrontBrandsHref,
  DEFAULT_BRAND_CATEGORY_PILLS,
  STOREFRONT_BRAND_SORT_OPTIONS,
  type StorefrontBrandQuery,
  type StorefrontBrandSort,
} from "../lib/storefront-brand-query";
import { BrandLogo } from "./BrandLogo";
import "../styles/storefront-brands.css";

interface StorefrontBrandDirectoryProps {
  readonly pageData: Page<BrandItem>;
  readonly query: StorefrontBrandQuery;
  readonly categories?: ReadonlyArray<BrandCategoryLine>;
  readonly loadError?: string | null;
}

export function StorefrontBrandDirectory({
  pageData,
  query,
  categories,
  loadError = null,
}: StorefrontBrandDirectoryProps) {
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [searchValue, setSearchValue] = useState(query.q);
  const [prevQueryQ, setPrevQueryQ] = useState(query.q);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (query.q !== prevQueryQ) {
    setPrevQueryQ(query.q);
    setSearchValue(query.q);
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const pillCategories =
    categories && categories.length > 0
      ? categories
      : DEFAULT_BRAND_CATEGORY_PILLS;
  const hasFilters =
    Boolean(query.q) || Boolean(query.category) || query.sort !== "name,asc";
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;
  const isOddCount = pageData.content.length % 2 === 1;

  const clearPendingSearch = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  };

  const navigateWithFilters = (
    overrides: Partial<{
      q: string;
      category: string;
      sort: StorefrontBrandSort;
    }>,
  ) => {
    const nextQ =
      overrides.q !== undefined
        ? overrides.q
        : searchValue.trim().slice(0, 120);
    const nextCategory =
      overrides.category !== undefined ? overrides.category : query.category;
    const nextSort = overrides.sort !== undefined ? overrides.sort : query.sort;
    navigate(
      buildStorefrontBrandsHref(
        {
          q: nextQ,
          category: nextCategory,
          sort: nextSort,
          size: query.size,
        },
        1,
      ),
    );
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;
    setSearchValue(rawValue);
    clearPendingSearch();
    const normalized = rawValue.trim().slice(0, 120);
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      navigateWithFilters({ q: normalized });
    }, 300);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearPendingSearch();
    navigateWithFilters({ q: searchValue.trim().slice(0, 120) });
  };

  const handleClearSearch = () => {
    clearPendingSearch();
    setSearchValue("");
    navigateWithFilters({ q: "" });
  };

  const handleCategoryClick = (slug: string) => {
    clearPendingSearch();
    const nextCategory = query.category === slug ? "" : slug;
    navigateWithFilters({ category: nextCategory });
  };

  const handleSortChange = (event: ChangeEvent<HTMLSelectElement>) => {
    clearPendingSearch();
    navigateWithFilters({ sort: event.target.value as StorefrontBrandSort });
  };

  return (
    <section
      className="sf-brands"
      aria-labelledby="storefront-brands-heading"
    >
      <div className="sf-brands__container">
        <nav aria-label="Breadcrumb">
          <ol className="sf-brand-breadcrumb">
            <li>
              <Link to="/">Trang chủ</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">Thương hiệu</li>
          </ol>
        </nav>

        <header className="sf-brands__header">
          <div className="sf-brands__header-copy">
            <h1 id="storefront-brands-heading">
              Thương hiệu mắt kính chính hãng
            </h1>
            <p className="sf-brands__lead">
              Tuyển chọn các nhà chế tác và thương hiệu mắt kính chính hãng tại
              ProjectSale với thiết kế tinh tế và nguồn gốc minh bạch.
            </p>
          </div>
          <div className="sf-brands__count" aria-label="Tổng số thương hiệu">
            {`${pageData.totalElements.toLocaleString("vi-VN")} thương hiệu`}
          </div>
        </header>

        <div className="sf-brands__toolbar">
          <form
            className="sf-brands__search-form"
            role="search"
            aria-label="Tìm kiếm thương hiệu"
            onSubmit={handleSearchSubmit}
          >
            <label className="sr-only" htmlFor="sf-brand-search">
              Tìm theo tên thương hiệu
            </label>
            <input
              id="sf-brand-search"
              data-testid="brand-search-input"
              className="sf-brands__search-input"
              name="q"
              type="search"
              maxLength={120}
              value={searchValue}
              onChange={handleSearchChange}
              placeholder="Tìm theo tên thương hiệu..."
            />
            {searchValue.length > 0 ? (
              <button
                type="button"
                className="sf-brands__search-clear"
                data-testid="brand-search-clear"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={handleClearSearch}
              >
                ×
              </button>
            ) : null}
          </form>

          <div
            className="sf-brands__pills"
            data-testid="brand-category-pills"
            role="group"
            aria-label="Lọc theo dòng sản phẩm"
          >
            <button
              type="button"
              className="sf-brands__pill"
              data-testid="brand-category-pill-all"
              aria-pressed={!query.category}
              onClick={() => {
                clearPendingSearch();
                navigateWithFilters({ category: "" });
              }}
            >
              Tất cả
            </button>
            {pillCategories.map((category) => (
              <button
                key={category.slug}
                type="button"
                className="sf-brands__pill"
                data-testid={`brand-category-pill-${category.slug}`}
                aria-pressed={query.category === category.slug}
                onClick={() => handleCategoryClick(category.slug)}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="sf-brands__sort">
            <label className="sr-only" htmlFor="sf-brand-sort">
              Sắp xếp thương hiệu
            </label>
            <select
              id="sf-brand-sort"
              data-testid="brand-sort-select"
              className="sf-brands__sort-select"
              aria-label="Sắp xếp thương hiệu"
              value={query.sort}
              onChange={handleSortChange}
            >
              {STOREFRONT_BRAND_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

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
                ? "Không có thương hiệu nào khớp với điều kiện tìm kiếm hoặc dòng sản phẩm đã chọn."
                : "Danh sách thương hiệu đang được cập nhật. Vui lòng quay lại sau."}
            </p>
            {hasFilters ? (
              <Link
                className="sf-brands__btn"
                data-testid="brands-clear-filters"
                to="/brands"
              >
                Xóa bộ lọc
              </Link>
            ) : null}
          </div>
        ) : (
          <div
            className="sf-brands__grid"
            data-testid="brands-showcase-grid"
            data-layout={isOddCount ? "odd-featured" : "even-grid"}
          >
            {pageData.content.map((brand, index) => {
              const isFeatured = isOddCount && index === 0;
              const previewProducts = (brand.preview_products ?? []).slice(
                0,
                3,
              );
              const categoryLines = brand.category_lines ?? [];

              return (
                <article
                  key={brand.id}
                  className={
                    isFeatured
                      ? "sf-brand-card sf-brand-card--featured"
                      : "sf-brand-card"
                  }
                  data-testid={`brand-card-${brand.slug}`}
                  data-featured={isFeatured ? "true" : undefined}
                >
                  <Link
                    className="sf-brand-card__media"
                    to={`/brands/${encodeURIComponent(brand.slug)}`}
                    aria-label={`Khám phá thương hiệu ${brand.name}`}
                  >
                    <BrandLogo
                      name={brand.name}
                      logoUrl={brand.logo_url}
                      variant="card"
                      eager={index < 2}
                    />
                  </Link>

                  <div className="sf-brand-card__content">
                    <div className="sf-brand-card__meta">
                      <span className="sf-brand-card__count">
                        {brand.product_count.toLocaleString("vi-VN")} sản phẩm
                      </span>
                      {categoryLines.map((line) => (
                        <span
                          key={line.slug}
                          className="sf-brand-card__line-pill"
                        >
                          {line.name}
                        </span>
                      ))}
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

                    {previewProducts.length > 0 ? (
                      <div className="sf-brand-card__previews">
                        {previewProducts.map((product) => (
                          <Link
                            key={product.id}
                            className="sf-brand-preview"
                            data-testid={`brand-preview-product-${product.slug}`}
                            to={`/products/${encodeURIComponent(product.slug)}`}
                          >
                            <BrandLogo
                              name={product.name}
                              logoUrl={product.primary_image_url}
                              variant="mini"
                            />
                            <span className="sf-brand-preview__meta">
                              <span className="sf-brand-preview__name">
                                {product.name}
                              </span>
                              <span className="sf-brand-preview__price">
                                {formatVnd(product.min_price)}
                              </span>
                              {!product.in_stock ? (
                                <span className="sf-brand-preview__stock">
                                  Tạm hết hàng
                                </span>
                              ) : null}
                            </span>
                          </Link>
                        ))}
                      </div>
                    ) : null}

                    <div className="sf-brand-card__foot">
                      <Link
                        className="sf-brand-card__link"
                        to={`/brands/${encodeURIComponent(brand.slug)}`}
                      >
                        Khám phá bộ sưu tập →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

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
      </div>
    </section>
  );
}
