import { useState } from "react";
import { Link } from "react-router";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import { HOME_FEATURED_TABS } from "../lib/homepage-content";
import type { HomeFeaturedTabKey } from "../lib/homepage.types";

export type HomeFeaturedSectionProps = {
  readonly featuredByTab: Readonly<
    Record<HomeFeaturedTabKey, readonly ProductListItem[]>
  >;
  readonly savedProductIds?: ReadonlySet<string>;
};

export function HomeFeaturedSection({
  featuredByTab,
  savedProductIds,
}: HomeFeaturedSectionProps) {
  const [activeTab, setActiveTab] = useState<HomeFeaturedTabKey>("all");
  const activeProducts = featuredByTab[activeTab] ?? [];

  return (
    <section
      className="home-section home-featured"
      data-testid="home-featured-section"
      aria-labelledby="home-featured-heading"
    >
      <div className="home-container">
        <div className="home-section__head">
          <div>
            <p className="home-eyebrow">Tuyển chọn nổi bật</p>
            <h2 id="home-featured-heading" className="home-title">
              Thiết kế được yêu thích
            </h2>
          </div>

          <div
            className="home-featured__tabs"
            data-testid="home-featured-tabs"
            role="tablist"
            aria-label="Lọc thiết kế theo danh mục"
          >
            {HOME_FEATURED_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  className="home-featured__tab"
                  data-testid={`home-featured-tab-${tab.key}`}
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={activeTab}
          className="plp-grid home-featured__grid"
          data-testid="home-featured-grid"
          role="tabpanel"
          aria-label={
            HOME_FEATURED_TABS.find((tab) => tab.key === activeTab)?.label ??
            "Tuyển chọn nổi bật"
          }
        >
          {activeProducts.length > 0 ? (
            activeProducts.slice(0, 8).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                headingLevel="h3"
                showSecondaryImage={false}
                initialSaved={savedProductIds?.has(product.id) ?? false}
              />
            ))
          ) : (
            <div className="home-featured__empty">
              <p>
                Các thiết kế thuộc nhóm này đang được cập nhật mẫu mới tại cửa
                hàng.
              </p>
              <Link className="home-btn-soft" to="/products">
                Khám phá tất cả sản phẩm →
              </Link>
            </div>
          )}
        </div>

        <div className="home-featured__foot">
          <Link
            className="home-btn-soft"
            to={
              activeTab === "all"
                ? "/products"
                : `/categories/${encodeURIComponent(activeTab)}`
            }
          >
            Xem thêm sản phẩm <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
