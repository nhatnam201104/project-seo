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
        <div className="home-section__head home-section__head--bare">
          <h2 id="home-services-heading" className="home-title">
            Chăm sóc thị lực minh bạch tại cửa hàng
          </h2>
        </div>

        <div className="home-services__strip">
          {HOME_SERVICES.map((service) => (
            <Link
              key={service.slug}
              to={service.href}
              className="home-service-item"
              data-testid={service.testId}
            >
              <div className="home-service-item__media home-media-shimmer">
                <img
                  src={service.imageUrl}
                  alt={service.imageAlt}
                  width={800}
                  height={500}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </div>
              <h3>{service.title}</h3>
              <p>{service.summary}</p>
              <span className="home-service-item__more">
                Xem chi tiết <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
