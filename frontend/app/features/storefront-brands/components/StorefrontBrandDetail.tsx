import { Link } from "react-router";
import type {
  BrandCategoryLine,
  BrandItem,
} from "~/features/admin-brands/api/brand.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import { formatVnd } from "~/lib/format";
import { BrandLogo } from "./BrandLogo";
import "../styles/storefront-brands.css";

interface StorefrontBrandDetailProps {
  readonly brand: BrandItem;
  readonly products?: readonly ProductListItem[];
  readonly otherBrands?: readonly BrandItem[];
  readonly categoryLines?: readonly BrandCategoryLine[];
  readonly savedProductIds?: ReadonlySet<string>;
}

function resolveCategoryLines(
  brand: BrandItem,
  products: readonly ProductListItem[],
  explicitLines?: readonly BrandCategoryLine[],
): readonly BrandCategoryLine[] {
  if (explicitLines && explicitLines.length > 0) {
    return explicitLines;
  }
  if (brand.category_lines && brand.category_lines.length > 0) {
    return brand.category_lines;
  }
  const unique = new Map<string, BrandCategoryLine>();
  for (const product of products) {
    const slug = product.category?.slug?.trim();
    const name = product.category?.name?.trim();
    if (slug && name && !unique.has(slug)) {
      unique.set(slug, { slug, name });
    }
  }
  return Array.from(unique.values());
}

export function StorefrontBrandDetail({
  brand,
  products = [],
  otherBrands = [],
  categoryLines,
  savedProductIds,
}: StorefrontBrandDetailProps) {
  const resolvedLines = resolveCategoryLines(brand, products, categoryLines);
  const featuredProducts = products.slice(0, 8);
  const minPrice =
    featuredProducts.length > 0
      ? Math.min(...featuredProducts.map((item) => item.min_price))
      : null;
  const filteredOtherBrands = otherBrands
    .filter((item) => item.slug !== brand.slug && item.id !== brand.id)
    .slice(0, 4);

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

        <header
          className="sf-brand-detail__hero"
          data-testid="brand-story-hero"
        >
          <div className="sf-brand-detail__hero-media">
            <BrandLogo
              name={brand.name}
              logoUrl={brand.logo_url}
              variant="hero"
              eager
            />
          </div>

          <div className="sf-brand-detail__hero-panel">
            <div className="sf-brand-detail__hero-top">
              <p className="sf-brands__eyebrow">— Câu chuyện thương hiệu</p>
              <h1 id="storefront-brand-detail-heading">{brand.name}</h1>
              <p className="sf-brand-detail__story-lead">
                {brand.info ||
                  `${brand.name} là thương hiệu mắt kính chính hãng được tuyển chọn tại ProjectSale với tiêu chuẩn hoàn thiện cao và bảo hành minh bạch.`}
              </p>
            </div>

            <div className="sf-brand-detail__hero-bottom">
              <div className="sf-brand-detail__metrics">
                <span className="sf-brand-detail__stat">
                  {brand.product_count.toLocaleString("vi-VN")} sản phẩm đang
                  bán
                </span>
                {minPrice !== null && Number.isFinite(minPrice) ? (
                  <span className="sf-brand-detail__stat">
                    Giá từ {formatVnd(minPrice)}
                  </span>
                ) : null}
                {resolvedLines.map((line) => (
                  <span key={line.slug} className="sf-brand-detail__line-pill">
                    {line.name}
                  </span>
                ))}
              </div>

              <div className="sf-brand-detail__actions">
                <Link
                  className="sf-brands__btn"
                  to={`/products?brand=${encodeURIComponent(brand.slug)}`}
                >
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

        <section
          className="sf-brand-featured"
          data-testid="brand-featured-products"
          aria-labelledby="brand-featured-heading"
        >
          <div className="sf-brand-featured__head">
            <h2 id="brand-featured-heading">
              Sản phẩm nổi bật từ {brand.name}
            </h2>
            <Link
              className="sf-brand-featured__cta"
              to={`/products?brand=${encodeURIComponent(brand.slug)}`}
            >
              Xem toàn bộ bộ sưu tập →
            </Link>
          </div>

          {featuredProducts.length > 0 ? (
            <div className="sf-brand-featured__grid">
              {featuredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  headingLevel="h3"
                  eagerImage={index < 4}
                  initialSaved={savedProductIds?.has(product.id) ?? false}
                  showRating={false}
                  outOfStockLabel="Tạm hết hàng"
                />
              ))}
            </div>
          ) : (
            <div className="sf-brands__state">
              <p>
                Thương hiệu {brand.name} hiện chưa có sản phẩm nào đang mở bán.
              </p>
              <Link className="sf-brands__btn" to="/products">
                Khám phá toàn bộ cửa hàng
              </Link>
            </div>
          )}
        </section>

        {filteredOtherBrands.length > 0 ? (
          <section
            className="sf-brand-others"
            data-testid="brand-other-brands"
            aria-labelledby="brand-others-heading"
          >
            <h2 id="brand-others-heading">Khám phá các thương hiệu khác</h2>
            <div className="sf-brand-others__grid">
              {filteredOtherBrands.map((other) => (
                <Link
                  key={other.id}
                  className="sf-brand-other-card"
                  to={`/brands/${encodeURIComponent(other.slug)}`}
                >
                  <BrandLogo
                    name={other.name}
                    logoUrl={other.logo_url}
                    variant="mini"
                  />
                  <span className="sf-brand-other-card__body">
                    <span className="sf-brand-other-card__name">
                      {other.name}
                    </span>
                    <span className="sf-brand-other-card__count">
                      {other.product_count.toLocaleString("vi-VN")} sản phẩm
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </section>
  );
}
