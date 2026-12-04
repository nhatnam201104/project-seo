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
          <h2 id="home-categories-heading" className="home-title">
            Khám phá sản phẩm
          </h2>
          <Link className="home-link-more" to="/categories">
            Tất cả danh mục <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="home-categories__grid">
          {HOME_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={category.href}
              className="home-category-look"
              data-testid={category.testId}
            >
              <div className="home-category-look__media home-media-shimmer">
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
              <div className="home-category-look__top">
                <h3>{category.title}</h3>
                <span aria-hidden="true">→</span>
              </div>
              <p>{category.subtitle}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
