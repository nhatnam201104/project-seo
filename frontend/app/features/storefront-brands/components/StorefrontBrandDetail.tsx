import { useMemo } from "react";
import { Link, useRevalidator } from "react-router";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import { formatVnd } from "~/lib/format";
import {
  deriveBrandCategoryLines,
  deriveBrandMinPrice,
} from "../lib/storefront-brand-query";
import { BrandLogo } from "./BrandLogo";
import "~/features/storefront-products/styles/storefront-products.css";
import "../styles/storefront-brands.css";

export interface StorefrontBrandDetailProps {
  readonly brand: BrandItem;
  readonly products?: readonly ProductListItem[];
  readonly totalProducts?: number;
  readonly productsLoadError?: string | null;
  readonly otherBrands?: readonly BrandItem[];
  readonly savedProductIds?: readonly string[];
}

export function StorefrontBrandDetail({
  brand,
  products = [],
  totalProducts: _totalProducts = 0,
  productsLoadError = null,
  otherBrands = [],
  savedProductIds = [],
}: StorefrontBrandDetailProps) {
  const revalidator = useRevalidator();

  const savedSet = useMemo(() => new Set(savedProductIds), [savedProductIds]);
  const minPrice = useMemo(() => deriveBrandMinPrice(products), [products]);
  const categoryLines = useMemo(
    () => deriveBrandCategoryLines(brand, products),
    [brand, products],
  );
  const featuredProducts = useMemo(() => products.slice(0, 8), [products]);
  const filteredOtherBrands = useMemo(
    () =>
      otherBrands
        .filter((item) => item.slug !== brand.slug && item.id !== brand.id)
        .slice(0, 4),
    [otherBrands, brand.id, brand.slug],
  );

  const brandProductsHref = `/products?brand=${encodeURIComponent(brand.slug)}`;

  return (
    <section
      className="sf-brands sf-prods"
      data-testid="storefront-brand-detail-page"
      aria-labelledby="storefront-brand-detail-heading"
    >
      <div className="sf-brands__container">
        <nav aria-label="Breadcrumb">
          <ol className="sf-brand-breadcrumb">
            <li>
              <Link to="/">Trang chủ</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/brands">Thương hiệu</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{brand.name}</li>
          </ol>
        </nav>

        <header className="sf-brand-story" data-testid="brand-story-hero">
          <div className="sf-brand-story__media" data-testid="brand-story-media">
            <BrandLogo
              name={brand.name}
              logoUrl={brand.logo_url}
              variant="hero"
              eagerImage={true}
              highPriorityImage={true}
            />
          </div>

          <div className="sf-brand-story__panel" data-testid="brand-story-panel">
            <div className="sf-brand-story__top" data-testid="brand-story-top">
              <p className="sf-brands__eyebrow">— Câu chuyện thương hiệu</p>
              <h1 id="storefront-brand-detail-heading">{brand.name}</h1>
              <p className="sf-brand-story__desc">
                {brand.info ||
                  `${brand.name} là thương hiệu mắt kính chính hãng được tuyển chọn tại ProjectSale với tiêu chuẩn hoàn thiện cao và bảo hành minh bạch.`}
              </p>
            </div>

            <div
              className="sf-brand-story__bottom"
              data-testid="brand-story-bottom"
            >
              <div
                className="sf-brand-story__stats"
                data-testid="brand-story-stats"
              >
                <div className="sf-brand-story__stat-row">
                  <span className="sf-brand-story__stat">
                    {brand.product_count.toLocaleString("vi-VN")} sản phẩm đang
                    bán
                  </span>
                  {minPrice !== null ? (
                    <span className="sf-brand-story__stat">
                      Giá từ {formatVnd(minPrice)}
                    </span>
                  ) : null}
                </div>
                {categoryLines.length > 0 ? (
                  <div className="sf-brand-story__cats">
                    {categoryLines.map((line) => (
                      <Link
                        key={line.slug}
                        className="sf-brand-pill sf-brand-pill--static"
                        to={`/products?brand=${encodeURIComponent(brand.slug)}&category=${encodeURIComponent(line.slug)}`}
                      >
                        {line.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              <div
                className="sf-brand-story__actions"
                data-testid="brand-story-actions"
              >
                <Link className="sf-brands__btn" to={brandProductsHref}>
                  Xem toàn bộ trên cửa hàng →
                </Link>
                <Link
                  className="sf-brands__btn sf-brands__btn--ghost"
                  to="/brands"
                >
                  ← Tất cả thương hiệu
                </Link>
              </div>
            </div>
          </div>
        </header>

        {productsLoadError ? (
          <section
            className="sf-brand-products"
            aria-labelledby="sf-brand-products-heading"
          >
            <div className="sf-brand-section__head">
              <h2 id="sf-brand-products-heading">Sản phẩm nổi bật</h2>
            </div>
            <div
              className="sf-brands__state"
              data-testid="brand-products-error"
              role="alert"
            >
              <h3>Tạm thời chưa thể tải sản phẩm</h3>
              <p>{productsLoadError}</p>
              <button
                className="sf-brands__btn"
                type="button"
                onClick={() => void revalidator.revalidate()}
              >
                Thử lại
              </button>
            </div>
          </section>
        ) : featuredProducts.length === 0 ? (
          <section
            className="sf-brand-products"
            aria-labelledby="sf-brand-products-heading"
          >
            <div className="sf-brand-section__head">
              <h2 id="sf-brand-products-heading">Sản phẩm nổi bật</h2>
            </div>
            <div
              className="sf-brands__state"
              data-testid="brand-products-empty"
            >
              <h3>Thương hiệu {brand.name} tạm chưa có sản phẩm mở bán</h3>
              <p>
                Bạn có thể ghé thăm toàn bộ cửa hàng ProjectSale để khám phá các
                thiết kế gọng kính và tròng kính khác.
              </p>
              <Link className="sf-brands__btn" to="/products">
                Khám phá cửa hàng
              </Link>
            </div>
          </section>
        ) : (
          <section
            className="sf-brand-products"
            data-testid="brand-featured-products"
            aria-labelledby="sf-brand-products-heading"
          >
            <div className="sf-brand-section__head">
              <div>
                <h2 id="sf-brand-products-heading">Sản phẩm nổi bật</h2>
                <p className="sf-brand-section__sub">
                  Tuyển chọn {featuredProducts.length} mẫu kính tiêu biểu từ{" "}
                  {brand.name}
                </p>
              </div>
              <Link
                className="sf-brands__btn sf-brands__btn--ghost"
                to={brandProductsHref}
              >
                Xem toàn bộ bộ sưu tập →
              </Link>
            </div>

            <div className="plp-grid sf-brand-products__grid">
              {featuredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  headingLevel="h3"
                  eagerImage={index < 4}
                  highPriorityImage={index === 0}
                  initialSaved={savedSet.has(product.id)}
                  showQuickAdd={true}
                />
              ))}
            </div>
          </section>
        )}

        {filteredOtherBrands.length > 0 ? (
          <section
            className="sf-brand-others"
            data-testid="brand-other-brands"
            aria-labelledby="sf-brand-others-heading"
          >
            <div className="sf-brand-section__head">
              <h2 id="sf-brand-others-heading">
                Khám phá các thương hiệu khác
              </h2>
              <Link className="sf-brand-card__link" to="/brands">
                Tất cả thương hiệu →
              </Link>
            </div>

            <div className="sf-brand-others__grid">
              {filteredOtherBrands.map((other) => (
                <Link
                  key={other.id}
                  className="sf-brand-other-card"
                  data-testid="other-brand-card"
                  to={`/brands/${encodeURIComponent(other.slug)}`}
                >
                  <div className="sf-brand-other-card__media">
                    <BrandLogo
                      name={other.name}
                      logoUrl={other.logo_url}
                      variant="mini"
                    />
                  </div>
                  <div className="sf-brand-other-card__body">
                    <h3>{other.name}</h3>
                    <p>
                      {other.product_count.toLocaleString("vi-VN")} sản phẩm
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </section>
  );
}
