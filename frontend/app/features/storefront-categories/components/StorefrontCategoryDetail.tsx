import { Fragment } from "react";
import { Link } from "react-router";
import type { CategoryDetail } from "~/features/admin-categories/api/category.types";
import { CategoryThumbnail } from "./CategoryThumbnail";
import "../styles/storefront-categories.css";

interface StorefrontCategoryDetailProps {
  readonly category: CategoryDetail;
}

export function StorefrontCategoryDetail({
  category,
}: StorefrontCategoryDetailProps) {
  const crumbs =
    category.breadcrumb.length > 0
      ? category.breadcrumb
      : [{ id: category.id, name: category.name, slug: category.slug }];
  const parentCrumb = crumbs.length > 1 ? crumbs[crumbs.length - 2] : null;

  return (
    <section
      className="sf-cats"
      aria-labelledby="storefront-category-detail-heading"
    >
      <div className="sf-cats__container">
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

        <header className="sf-cat-detail__hero">
          <CategoryThumbnail
            name={category.name}
            imageUrl={category.image_url}
            variant="hero"
          />
          <div className="sf-cat-detail__title-wrap">
            <p className="sf-cats__eyebrow">CATEGORY / PROJECTSALE</p>
            <h1 id="storefront-category-detail-heading">{category.name}</h1>
            <div className="sf-cat-detail__meta">
              <span>Slug: /{category.slug}</span>
              <span>Cấp {category.depth}</span>
              <span>
                {category.product_count.toLocaleString("vi-VN")} sản phẩm liên
                kết
              </span>
            </div>
          </div>
        </header>

        <div className="sf-cat-detail__content">
          <div className="sf-cat-detail__main">
            <article className="sf-cat-detail__story">
              <h2>Tổng quan danh mục</h2>
              <p>
                {category.meta_description ||
                  `Danh mục ${category.name} tập hợp các nhóm sản phẩm mắt kính chính hãng được phân loại rõ ràng tại ProjectSale.`}
              </p>
            </article>

            <section
              className="sf-cat-detail__children"
              aria-labelledby="storefront-category-children-heading"
            >
              <h2 id="storefront-category-children-heading">
                Danh mục con trực tiếp ({category.children.length})
              </h2>
              {category.children.length > 0 ? (
                <div className="sf-cats__subgrid">
                  {category.children.map((child) => (
                    <article key={child.id} className="sf-cat-card">
                      <div className="sf-cat-card__head">
                        <CategoryThumbnail
                          name={child.name}
                          imageUrl={child.image_url}
                          variant="card"
                        />
                        <span className="sf-cat-card__meta">
                          Cấp {child.depth} ·{" "}
                          {child.product_count.toLocaleString("vi-VN")} sản phẩm
                        </span>
                      </div>
                      <div className="sf-cat-card__body">
                        <h3>
                          <Link
                            to={`/categories/${encodeURIComponent(child.slug)}`}
                          >
                            {child.name}
                          </Link>
                        </h3>
                        <p>
                          {child.meta_description ||
                            `Khám phá nhóm ${child.name} thuộc danh mục ${category.name}.`}
                        </p>
                      </div>
                      <div className="sf-cat-card__foot">
                        <span className="sf-cat-card__slug">/{child.slug}</span>
                        <Link
                          className="sf-cat-card__link"
                          to={`/categories/${encodeURIComponent(child.slug)}`}
                        >
                          Xem danh mục →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="sf-cats__state">
                  <p>
                    Danh mục này hiện không có danh mục con trực tiếp nào đang
                    hiển thị.
                  </p>
                </div>
              )}
            </section>
          </div>

          <aside className="sf-cat-detail__aside">
            <h2>Điều hướng nhanh</h2>
            <p>
              Khám phá toàn bộ hệ thống danh mục hoặc quay lại danh mục cấp trên
              để mở rộng lựa chọn.
            </p>
            <div className="sf-cat-detail__actions">
              <Link
                className="sf-cats__btn"
                to={`/products?category=${encodeURIComponent(category.slug)}`}
              >
                Xem sản phẩm {category.name}
              </Link>
              {parentCrumb ? (
                <Link
                  className="sf-cats__btn sf-cats__btn--ghost"
                  to={`/categories/${encodeURIComponent(parentCrumb.slug)}`}
                >
                  Lên {parentCrumb.name}
                </Link>
              ) : null}
              <Link
                className="sf-cats__btn sf-cats__btn--ghost"
                to="/categories"
              >
                Tất cả danh mục
              </Link>
              <Link className="sf-cats__btn sf-cats__btn--ghost" to="/">
                Về trang chủ
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
