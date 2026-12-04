import { useCallback, useRef, useState } from "react";
import { Link, useNavigate, useNavigation, useRevalidator } from "react-router";
import type { Page } from "~/core/api";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductGender,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { buildPlpQuickChips } from "../lib/plp-quick-chips";
import {
  buildStorefrontProductsHref,
  countActiveStorefrontFilters,
  hasActiveStorefrontProductFilters,
  type StorefrontProductQuery,
  type StorefrontProductSort,
} from "../lib/storefront-product-query";
import { PlpActiveChips } from "./PlpActiveChips";
import { PlpFilterDrawer } from "./PlpFilterDrawer";
import { PlpStickyToolbar } from "./PlpStickyToolbar";
import { ProductCard } from "./ProductCard";
import "../styles/storefront-products.css";

interface StorefrontProductCatalogProps {
  readonly pageData: Page<ProductListItem>;
  readonly query: StorefrontProductQuery;
  readonly facets?: ProductFacets;
  readonly savedProductIds?: ReadonlySet<string>;
  readonly categoryName?: string | null;
  readonly brandName?: string | null;
  readonly loadError?: string | null;
}

const CATALOG_BRANCH_TABS: ReadonlyArray<{
  readonly slug: string | null;
  readonly label: string;
}> = [
  { slug: null, label: "Tất cả" },
  { slug: "gong-kinh", label: "Gọng kính" },
  { slug: "kinh-mat", label: "Kính mát" },
  { slug: "trong-kinh", label: "Tròng kính" },
  { slug: "phu-kien-mat-kinh", label: "Phụ kiện" },
];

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
  facets = EMPTY_PRODUCT_FACETS,
  savedProductIds,
  categoryName = null,
  brandName = null,
  loadError = null,
}: StorefrontProductCatalogProps) {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);

  const hasFilters = hasActiveStorefrontProductFilters(query);
  const activeFilterCount = countActiveStorefrontFilters(query);
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = query.page;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < pageData.totalPages;
  const outOfRangePage =
    pageData.totalElements > 0 &&
    pageData.content.length === 0 &&
    currentPage > pageData.totalPages;
  const isLoading = navigation.state === "loading";

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    filterButtonRef.current?.focus();
  }, []);

  const updateQuery = useCallback(
    (
      overrides: Partial<{
        q: string;
        category: string;
        brands: string[];
        genders: ProductGender[];
        colors: string[];
        materials: string[];
        faceTags: string[];
        lensOptions: string[];
        minPrice: number | null;
        maxPrice: number | null;
        inStock: boolean | null;
        sort: StorefrontProductSort;
        page: number;
      }>,
    ) => {
      const nextHref = buildStorefrontProductsHref(query, overrides);
      void navigate(nextHref, { preventScrollReset: true });
    },
    [navigate, query],
  );

  const resetAllFilters = useCallback(() => {
    void navigate("/products", { preventScrollReset: true });
  }, [navigate]);

  const heading =
    categoryName && brandName
      ? `${categoryName} — ${brandName}`
      : categoryName
        ? categoryName
        : brandName
          ? `Sản phẩm ${brandName}`
          : "Tất cả sản phẩm";

  const quickChips = buildPlpQuickChips(query, facets, (overrides) =>
    buildStorefrontProductsHref(query, overrides),
  );

  return (
    <section
      className="sf-prods plp-page"
      aria-labelledby="storefront-products-heading"
    >
      <div className="wl-container">
        <nav className="wl-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link to="/">Trang chủ</Link>
            </li>
            {categoryName && query.category ? (
              <>
                <li>
                  <Link to="/products">Sản phẩm</Link>
                </li>
                <li>
                  <span aria-current="page">{categoryName}</span>
                </li>
              </>
            ) : (
              <li>
                <span aria-current="page">Sản phẩm</span>
              </li>
            )}
          </ol>
        </nav>

        <header className="plp-hero plp-open-head">
          <div className="plp-open-head__title">
            <h1 className="plp-hero__title" id="storefront-products-heading">
              {heading}
            </h1>
            <span className="plp-open-head__count">
              {pageData.totalElements.toLocaleString("vi-VN")} mẫu
            </span>
          </div>
          <nav
            className="plp-branch-tabs"
            aria-label="Nhóm sản phẩm"
            data-testid="plp-branch-tabs"
          >
            {CATALOG_BRANCH_TABS.map((tab) => {
              const isActive =
                tab.slug === null ? !query.category : query.category === tab.slug;
              return (
                <Link
                  key={tab.slug ?? "all"}
                  className={isActive ? "plp-branch-tab is-active" : "plp-branch-tab"}
                  to={
                    tab.slug
                      ? `/products?category=${encodeURIComponent(tab.slug)}`
                      : "/products"
                  }
                  aria-current={isActive ? "page" : undefined}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </header>
      </div>

      <PlpStickyToolbar
        query={query}
        totalElements={pageData.totalElements}
        activeFilterCount={activeFilterCount}
        drawerOpen={drawerOpen}
        filterButtonRef={filterButtonRef}
        onOpenDrawer={() => setDrawerOpen(true)}
        onSearchChange={(nextQ) => updateQuery({ q: nextQ, page: 1 })}
        onSortChange={(nextSort) => updateQuery({ sort: nextSort, page: 1 })}
        quickChips={quickChips}
      />

      {query.priceRangeSwapped ? (
        <div className="wl-container">
          <p className="plp-notice" role="status">
            Khoảng giá đã được tự động điều chỉnh từ thấp đến cao để đảm bảo kết
            quả chính xác.
          </p>
        </div>
      ) : null}

      <PlpActiveChips
        query={query}
        facets={facets}
        categoryName={categoryName}
      />

      <div
        className={
          isLoading
            ? "wl-container plp-catalog plp-catalog--loading"
            : "wl-container plp-catalog"
        }
      >
        {loadError ? (
          <div className="plp-empty" role="alert">
            <h2>Tạm thời chưa thể tải danh sách sản phẩm</h2>
            <p>{loadError}</p>
            <button
              className="wl-btn-primary"
              type="button"
              onClick={() => void revalidator.revalidate()}
            >
              Thử lại
            </button>
          </div>
        ) : pageData.content.length === 0 ? (
          <div className="plp-empty">
            <h2>
              {outOfRangePage
                ? "Trang bạn yêu cầu vượt quá danh sách hiện có"
                : hasFilters
                  ? "Không tìm thấy mẫu kính phù hợp"
                  : "Chưa có sản phẩm nào đang hiển thị"}
            </h2>
            <p>
              {outOfRangePage
                ? "Bạn có thể quay về trang đầu tiên hoặc điều chỉnh lại bộ lọc hiện tại."
                : hasFilters
                  ? "Thử nới lỏng khoảng giá hoặc bỏ bớt tiêu chí dáng mặt, màu sắc để khám phá thêm nhiều mẫu gọng mới."
                  : "Bộ sưu tập sản phẩm đang được cập nhật. Vui lòng quay lại sau."}
            </p>
            <div className="plp-empty__actions">
              {outOfRangePage ? (
                <Link
                  className="wl-btn-primary"
                  to={buildStorefrontProductsHref(query, { page: 1 })}
                >
                  Quay về trang 1
                </Link>
              ) : null}
              {hasFilters ? (
                <Link
                  className={outOfRangePage ? "wl-btn-ghost" : "wl-btn-primary"}
                  to="/products"
                >
                  Xóa toàn bộ bộ lọc
                </Link>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <div className="plp-grid">
              {pageData.content.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  eagerImage={index < 4}
                  highPriorityImage={index === 0}
                  initialSaved={savedProductIds?.has(product.id) ?? false}
                />
              ))}
            </div>

            {pageData.totalPages > 1 ? (
              <nav
                className="plp-pagination"
                aria-label="Phân trang sản phẩm"
              >
                {hasPrevPage ? (
                  <Link
                    className="plp-page-link"
                    to={buildStorefrontProductsHref(query, {
                      page: currentPage - 1,
                    })}
                  >
                    ← Trang trước
                  </Link>
                ) : (
                  <span
                    className="plp-page-link plp-page-link--disabled"
                    aria-disabled="true"
                  >
                    ← Trang trước
                  </span>
                )}

                {visiblePages(currentPage, totalPages).map((pageNum) =>
                  pageNum === currentPage ? (
                    <span
                      key={pageNum}
                      className="plp-page-link"
                      aria-current="page"
                    >
                      {pageNum}
                    </span>
                  ) : (
                    <Link
                      key={pageNum}
                      className="plp-page-link"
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
                    className="plp-page-link"
                    to={buildStorefrontProductsHref(query, {
                      page: currentPage + 1,
                    })}
                  >
                    Trang sau →
                  </Link>
                ) : (
                  <span
                    className="plp-page-link plp-page-link--disabled"
                    aria-disabled="true"
                  >
                    Trang sau →
                  </span>
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>

      <PlpFilterDrawer
        open={drawerOpen}
        query={query}
        facets={facets}
        totalElements={pageData.totalElements}
        onClose={closeDrawer}
        onUpdateQuery={updateQuery}
        onResetAll={resetAllFilters}
      />
    </section>
  );
}
