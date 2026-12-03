import { Link } from "react-router";
import { HOME_SERVICES } from "../lib/homepage-content";

export function HomeServicesSection() {
  return (
    <section
      className="home-section home-services"
      data-testid="home-services-section"
      aria-labelledby="home-services-heading"
    >
      <div className="home-container">
        <div className="home-services__head">
          <p className="home-eyebrow">Chăm sóc thị lực toàn diện</p>
          <h2 id="home-services-heading" className="home-title">
            Không chỉ là một chiếc kính, mà là sự thoải mái trong từng ánh nhìn.
          </h2>
        </div>

        <div className="home-services__grid">
          {HOME_SERVICES.map((service) => (
            <Link
              key={service.slug}
              to={service.href}
              className="home-service-card"
              data-testid={service.testId}
            >
              <div className="home-service-card__media home-media-shimmer">
                <img
                  src={service.imageUrl}
                  alt={service.imageAlt}
                  width={800}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </div>
              <div className="home-service-card__body">
                <h3>{service.title}</h3>
                <p>{service.summary}</p>
                <span className="home-service-card__more">
                  Tìm hiểu thêm <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
