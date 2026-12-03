import { Link } from "react-router";
import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { BrandLogo } from "./BrandLogo";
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
  products: _products = [],
  totalProducts: _totalProducts = 0,
  productsLoadError: _productsLoadError = null,
  otherBrands: _otherBrands = [],
  savedProductIds: _savedProductIds = [],
}: StorefrontBrandDetailProps) {
  return (
    <section
      className="sf-brands"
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

        <header className="sf-brand-detail__hero">
          <BrandLogo
            name={brand.name}
            logoUrl={brand.logo_url}
            variant="hero"
          />
          <div className="sf-brand-detail__title-wrap">
            <p className="sf-brands__eyebrow">OFFICIAL BRAND / PROJECTSALE</p>
            <h1 id="storefront-brand-detail-heading">{brand.name}</h1>
            <div className="sf-brand-detail__meta">
              <span>Slug: /{brand.slug}</span>
              <span>
                {brand.product_count.toLocaleString("vi-VN")} sản phẩm đang bán
              </span>
            </div>
          </div>
        </header>

        <div className="sf-brand-detail__content">
          <article className="sf-brand-detail__story">
            <h2>Giới thiệu thương hiệu</h2>
            <p>
              {brand.info ||
                `${brand.name} là thương hiệu mắt kính chính hãng được tuyển chọn tại ProjectSale với tiêu chuẩn hoàn thiện cao và bảo hành minh bạch.`}
            </p>
          </article>

          <aside className="sf-brand-detail__aside">
            <h2>Khám phá thêm</h2>
            <p>
              Xem toàn bộ danh mục thương hiệu chính hãng hoặc quay về trang chủ
              ProjectSale để khám phá các bộ sưu tập mới nhất.
            </p>
            <div className="sf-brand-detail__actions">
              <Link
                className="sf-brands__btn"
                to={`/products?brand=${encodeURIComponent(brand.slug)}`}
              >
                Xem sản phẩm {brand.name}
              </Link>
              <Link className="sf-brands__btn sf-brands__btn--ghost" to="/brands">
                Tất cả thương hiệu
              </Link>
              <Link className="sf-brands__btn sf-brands__btn--ghost" to="/">
                Về trang chủ
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
