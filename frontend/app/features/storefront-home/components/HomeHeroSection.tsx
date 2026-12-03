import { Link } from "react-router";
import {
  HOME_MAIN_BANNER,
  HOME_SUB_BANNERS,
} from "../lib/homepage-content";

export function HomeHeroSection() {
  return (
    <section
      className="home-hero"
      data-testid="home-hero-section"
      aria-labelledby="home-hero-heading"
    >
      <div className="home-container home-hero__grid">
        <article
          className="home-hero__main"
          data-testid={HOME_MAIN_BANNER.testId}
        >
          <img
            src={HOME_MAIN_BANNER.imageUrl}
            alt={HOME_MAIN_BANNER.imageAlt}
            width={1600}
            height={900}
            fetchPriority="high"
            decoding="async"
            draggable={false}
          />
          <div className="home-hero__content">
            <p className="home-hero__eyebrow">{HOME_MAIN_BANNER.eyebrow}</p>
            <h1 id="home-hero-heading">{HOME_MAIN_BANNER.title}</h1>
            <p className="home-hero__desc">{HOME_MAIN_BANNER.description}</p>
            <Link
              className="home-btn-primary home-hero__cta"
              to={HOME_MAIN_BANNER.ctaHref}
            >
              {HOME_MAIN_BANNER.ctaLabel} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>

        <div className="home-hero__subs">
          {HOME_SUB_BANNERS.map((banner) => (
            <Link
              key={banner.id}
              to={banner.ctaHref}
              className="home-hero__sub home-media-shimmer"
              data-testid={banner.testId}
            >
              <img
                src={banner.imageUrl}
                alt={banner.imageAlt}
                width={1600}
                height={900}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
              <div className="home-hero__sub-body">
                <small>{banner.eyebrow}</small>
                <h2>{banner.title}</h2>
                <p>{banner.description}</p>
                <span className="home-hero__sub-link">
                  {banner.ctaLabel} <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
