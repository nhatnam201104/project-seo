import { Fragment, useCallback, useMemo, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useNavigation,
  useRevalidator,
} from "react-router";
import { emptyPage, type Page } from "~/core/api";
import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductGender,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { PlpActiveChips } from "~/features/storefront-products/components/PlpActiveChips";
import { PlpFilterDrawer } from "~/features/storefront-products/components/PlpFilterDrawer";
import { PlpStickyToolbar } from "~/features/storefront-products/components/PlpStickyToolbar";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import type {
  StorefrontProductQuery,
  StorefrontProductSort,
} from "~/features/storefront-products/lib/storefront-product-query";
import {
  buildCategoryCountMap,
  buildCategoryProductsHref,
  CATEGORY_PRODUCT_SORT_OPTIONS,
  countActiveCategorySubFilters,
  hasActiveCategorySubFilters,
  isValidCategoryImageUrl,
  parseCategoryProductQuery,
  resolveSiblingCategories,
} from "../lib/storefront-category-query";
import { CategoryThumbnail } from "./CategoryThumbnail";
import "~/features/storefront-products/styles/storefront-products.css";
import "../styles/storefront-categories.css";

interface StorefrontCategoryDetailProps {
  readonly category: CategoryDetail;
  readonly pageData?: Page<ProductListItem>;
  readonly query?: StorefrontProductQuery;
  readonly facets?: ProductFacets;
  readonly savedProductIds?: ReadonlySet<string>;
  readonly productsLoadError?: string | null;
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

export function StorefrontCategoryDetail({
  category,
  pageData = emptyPage<ProductListItem>(12),
  query,
  facets = EMPTY_PRODUCT_FACETS,
  savedProductIds,
  productsLoadError = null,
}: StorefrontCategoryDetailProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [failedHeroUrl, setFailedHeroUrl] = useState<string | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);

  const resolvedQuery = useMemo(
    () =>
      query ??
      parseCategoryProductQuery(
        new URL(
          `http://localhost/categories/${encodeURIComponent(category.slug)}${location.search}`,
        ),
        category.slug,
      ),
    [category.slug, location.search, query],
  );

  const crumbs =
    category.breadcrumb.length > 0
      ? category.breadcrumb
      : [{ id: category.id, name: category.name, slug: category.slug }];
  const parentCrumb = crumbs.length > 1 ? crumbs[crumbs.length - 2] : null;
  const hasChildren = category.children.length > 0;
  const isLeafWithParent = !hasChildren && parentCrumb !== null;

  const countMap = useMemo(() => buildCategoryCountMap(facets), [facets]);
  const categoryCount =
    countMap.get(category.id) ??
    countMap.get(category.slug) ??
    category.product_count;

  const siblings = useMemo(
    () => (isLeafWithParent ? resolveSiblingCategories(category, facets) : []),
    [category, facets, isLeafWithParent],
  );

  const rawHeroImage = category.image_url?.trim() ?? "";
  const hasHeroImage =
    isValidCategoryImageUrl(rawHeroImage) && failedHeroUrl !== rawHeroImage;
  const heroLayout = hasHeroImage ? "split" : "compact";

  const baseCategoryHref = `/categories/${encodeURIComponent(category.slug)}`;
  const activeFilterCount = countActiveCategorySubFilters(resolvedQuery);
  const hasSubFilters = hasActiveCategorySubFilters(resolvedQuery);
  const totalPages = Math.max(1, pageData.totalPages);
  const currentPage = resolvedQuery.page;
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
      const nextHref = buildCategoryProductsHref(
        category.slug,
        resolvedQuery,
        overrides,
      );
      void navigate(nextHref, { preventScrollReset: true });
    },
    [category.slug, navigate, resolvedQuery],
  );

  const resetAllFilters = useCallback(() => {
    void navigate(baseCategoryHref, { preventScrollReset: true });
  }, [baseCategoryHref, navigate]);

  return (
    <section
      className="sf-cats sf-prods"
      aria-labelledby="storefront-category-detail-heading"
    >
      <div className="sf-cats__container">
        <header
          className={`sf-cat-hero sf-cat-hero--${heroLayout}`}
          data-testid="category-hero"
          data-hero-layout={heroLayout}
        >
          <div className="sf-cat-hero__content">
            <nav aria-label="Breadcrumb">
              <ol className="sf-cat-breadcrumb">
                <li>
                  <Link to="/">Trang chủ</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link to="/categories">Danh mục</Link>
                </li>
                {crumbs.map((crumb, index) => {
                  const isCurrent = index === crumbs.length - 1;
                  return (
                    <Fragment key={crumb.id || crumb.slug}>
                      <li aria-hidden="true">/</li>
                      {isCurrent ? (
                        <li aria-current="page">{crumb.name}</li>
                      ) : (
                        <li>
                          <Link
                            to={`/categories/${encodeURIComponent(crumb.slug)}`}
                          >
                            {crumb.name}
                          </Link>
                        </li>
                      )}
                    </Fragment>
                  );
                })}
              </ol>
            </nav>

            <h1 id="storefront-category-detail-heading">{category.name}</h1>

            <p className="sf-cat-hero__desc">
              {category.meta_description?.trim() ||
                `Khám phá bộ sưu tập ${category.name} chính hãng tại ProjectSale với chất liệu nhẹ mặt và giá minh bạch.`}
            </p>

            <p className="sf-cat-hero__count">
              <span className="sf-cat-hero__count-num">
                {categoryCount.toLocaleString("vi-VN")}
              </span>{" "}
              mẫu kính
            </p>

            {isLeafWithParent && parentCrumb ? (
              <nav
                className="sf-cat-siblings"
                aria-label="Danh mục cùng cấp"
                data-testid="category-sibling-pills"
              >
                <Link
                  className="sf-cat-pill"
                  to={`/categories/${encodeURIComponent(parentCrumb.slug)}`}
                >
                  Tất cả {parentCrumb.name}
                </Link>
                {siblings.map((sibling) => {
                  const isCurrent = sibling.slug === category.slug;
                  return (
                    <Link
                      key={sibling.id || sibling.slug}
                      className={
                        isCurrent
                          ? "sf-cat-pill sf-cat-pill--active"
                          : "sf-cat-pill"
                      }
                      to={`/categories/${encodeURIComponent(sibling.slug)}`}
                      aria-current={isCurrent ? "page" : undefined}
                    >
                      <span>{sibling.name}</span>
                      {sibling.count > 0 ? (
                        <span className="sf-cat-pill__count">
                          {sibling.count.toLocaleString("vi-VN")}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            ) : null}
          </div>

          {heroLayout === "split" ? (
            <div className="sf-cat-hero__media">
              <img
                src={rawHeroImage}
                alt={category.name}
                width={880}
                height={540}
                fetchPriority="high"
                onError={() => setFailedHeroUrl(rawHeroImage)}
              />
            </div>
          ) : null}
        </header>

        {hasChildren ? (
          <section
            className="sf-cat-children"
            aria-labelledby="sf-cat-children-heading"
            data-testid="category-children-strip"
          >
            <h2 id="sf-cat-children-heading" className="sf-cat-children__title">
              Khám phá theo nhóm {category.name}
            </h2>
            <div className="sf-cat-children__grid">
              {category.children.map((child) => {
                const childCount =
                  countMap.get(child.id) ??
                  countMap.get(child.slug) ??
                  child.product_count;
                return (
                  <Link
                    key={child.id}
                    className="sf-cat-child-card"
                    to={`/categories/${encodeURIComponent(child.slug)}`}
                  >
                    <CategoryThumbnail
                      name={child.name}
                      imageUrl={child.image_url}
                      variant="card"
                    />
                    <div className="sf-cat-child-card__info">
                      <h3>{child.name}</h3>
                      <p>{childCount.toLocaleString("vi-VN")} mẫu kính</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>

      <PlpStickyToolbar
        query={resolvedQuery}
        totalElements={pageData.totalElements}
        activeFilterCount={activeFilterCount}
        drawerOpen={drawerOpen}
        filterButtonRef={filterButtonRef}
        onOpenDrawer={() => setDrawerOpen(true)}
        onSearchChange={(nextQ) => updateQuery({ q: nextQ, page: 1 })}
        onSortChange={(nextSort) => updateQuery({ sort: nextSort, page: 1 })}
        searchPlaceholder={`Tìm trong ${category.name}...`}
        searchAriaLabel={`Tìm sản phẩm trong ${category.name}`}
        sortOptions={CATEGORY_PRODUCT_SORT_OPTIONS}
      />

      {resolvedQuery.priceRangeSwapped ? (
        <div className="wl-container">
          <p className="plp-notice" role="status">
            Khoảng giá đã được tự động điều chỉnh từ thấp đến cao để đảm bảo kết
            quả chính xác.
          </p>
        </div>
      ) : null}

      <PlpActiveChips
        query={resolvedQuery}
        facets={facets}
        categoryName={category.name}
        hideCategoryChip={true}
        buildHref={(overrides) =>
          buildCategoryProductsHref(
            category.slug,
            resolvedQuery,
            overrides as Parameters<typeof buildCategoryProductsHref>[2],
          )
        }
        clearAllHref={baseCategoryHref}
      />

      <div
        className={
          isLoading
            ? "wl-container plp-catalog plp-catalog--loading"
            : "wl-container plp-catalog"
        }
      >
        {productsLoadError ? (
          <div className="sf-cats__state" role="alert">
            <h2>Tạm thời chưa thể tải danh sách sản phẩm</h2>
            <p>{productsLoadError}</p>
            <button
              className="sf-cats__btn"
              type="button"
              onClick={() => void revalidator.revalidate()}
            >
              Thử lại
            </button>
          </div>
        ) : pageData.content.length === 0 ? (
          <div className="sf-cats__state" data-testid="category-products-empty">
            <h2>
              {outOfRangePage
                ? "Trang bạn yêu cầu vượt quá danh sách hiện có"
                : hasSubFilters
                  ? "Không tìm thấy mẫu kính phù hợp"
                  : `Danh mục ${category.name} hiện chưa có sản phẩm`}
            </h2>
            <p>
              {outOfRangePage
                ? "Bạn có thể quay về trang đầu tiên hoặc điều chỉnh lại bộ lọc hiện tại."
                : hasSubFilters
                  ? "Thử điều chỉnh lại màu sắc, chất liệu hoặc khoảng giá để khám phá thêm các mẫu kính trong danh mục này."
                  : "Bộ sưu tập đang được cập nhật thêm mẫu mới. Bạn có thể xem tất cả sản phẩm hoặc quay lại danh mục cấp trên."}
            </p>
            <div className="sf-cats__state-actions">
              {outOfRangePage ? (
                <>
                  <Link
                    className="sf-cats__btn"
                    to={buildCategoryProductsHref(category.slug, resolvedQuery, {
                      page: 1,
                    })}
                  >
                    Quay về trang 1
                  </Link>
                  {hasSubFilters ? (
                    <Link
                      className="sf-cats__btn sf-cats__btn--ghost"
                      to={baseCategoryHref}
                    >
                      Đặt lại bộ lọc
                    </Link>
                  ) : null}
                </>
              ) : hasSubFilters ? (
                <Link className="sf-cats__btn" to={baseCategoryHref}>
                  Đặt lại bộ lọc
                </Link>
              ) : (
                <>
                  <Link className="sf-cats__btn" to="/products">
                    Xem tất cả sản phẩm
                  </Link>
                  {parentCrumb ? (
                    <Link
                      className="sf-cats__btn sf-cats__btn--ghost"
                      to={`/categories/${encodeURIComponent(parentCrumb.slug)}`}
                    >
                      Quay lại {parentCrumb.name}
                    </Link>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="plp-grid" data-testid="category-product-grid">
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
                    to={buildCategoryProductsHref(category.slug, resolvedQuery, {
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
                      to={buildCategoryProductsHref(
                        category.slug,
                        resolvedQuery,
                        { page: pageNum },
                      )}
                    >
                      {pageNum}
                    </Link>
                  ),
                )}

                {hasNextPage ? (
                  <Link
                    className="plp-page-link"
                    to={buildCategoryProductsHref(category.slug, resolvedQuery, {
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
        query={resolvedQuery}
        facets={facets}
        totalElements={pageData.totalElements}
        hideCategorySection={true}
        onClose={closeDrawer}
        onUpdateQuery={updateQuery}
        onResetAll={resetAllFilters}
      />
    </section>
  );
}
