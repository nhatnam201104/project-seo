import { Link } from "react-router";
import { HOME_CATEGORIES } from "../lib/homepage-content";

export function HomeCategoriesSection() {
  return (
    <section
      className="home-section home-categories"
      data-testid="home-categories-section"
      aria-labelledby="home-categories-heading"
    >
      <div className="home-container">
        <div className="home-section__head">
          <div>
            <p className="home-eyebrow">Danh mục chủ lực</p>
            <h2 id="home-categories-heading" className="home-title">
              Khám phá sản phẩm
            </h2>
          </div>
          <Link className="home-btn-soft" to="/categories">
            Tất cả danh mục <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="home-categories__grid">
          {HOME_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={category.href}
              className="home-category-card"
              data-testid={category.testId}
            >
              <div className="home-category-card__media home-media-shimmer">
                <img
                  src={category.imageUrl}
                  alt={category.imageAlt}
                  width={800}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </div>
              <div className="home-category-card__body">
                <div>
                  <h3>{category.title}</h3>
                  <p>{category.subtitle}</p>
                </div>
                <span className="home-category-card__arrow" aria-hidden="true">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
