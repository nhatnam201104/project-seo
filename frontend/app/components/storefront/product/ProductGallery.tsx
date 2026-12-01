import { useRef, useState } from "react";
import { productInitials } from "~/features/admin-products/lib/product-meta";
import type { ProductImage } from "~/features/product/api/product.types";

type ProductGalleryProps = {
  images: readonly ProductImage[];
  productName: string;
  onOpenLightbox: (index: number) => void;
};

export function ProductGallery({
  images,
  productName,
  onOpenLightbox,
}: ProductGalleryProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (images.length === 0) {
    return (
      <section aria-label="Thư viện hình ảnh sản phẩm">
        <div className="pdp-gallery">
          <figure className="pdp-gallery__item pdp-gallery__item--hero pdp-gallery__item--placeholder">
            <span className="pdp-gallery__initials" aria-hidden="true">
              {productInitials(productName)}
            </span>
          </figure>
        </div>
      </section>
    );
  }

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    const bounded = Math.min(Math.max(index, 0), images.length - 1);
    if (bounded !== activeSlide) {
      setActiveSlide(bounded);
    }
  };

  const scrollToSlide = (index: number) => {
    setActiveSlide(index);
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({
      left: index * track.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <section aria-label="Thư viện hình ảnh sản phẩm">
      <div className="pdp-gallery">
        {images.map((image, index) => {
          const alt = image.alt?.trim() || productName;
          const isHero = index === 0;
          return (
            <figure
              key={image.id}
              className={
                isHero
                  ? "pdp-gallery__item pdp-gallery__item--hero"
                  : "pdp-gallery__item"
              }
            >
              <button
                type="button"
                className="pdp-gallery__trigger"
                aria-label={
                  image.alt?.trim()
                    ? `Phóng to ảnh: ${image.alt.trim()}`
                    : `Phóng to ảnh ${index + 1} của ${productName}`
                }
                onClick={() => onOpenLightbox(index)}
              >
                <img
                  className="pdp-gallery__img"
                  src={image.url}
                  alt={alt}
                  width={800}
                  height={600}
                  loading={isHero ? "eager" : "lazy"}
                  fetchPriority={isHero ? "high" : undefined}
                />
              </button>
            </figure>
          );
        })}
      </div>

      <div className="pdp-mobile-slider">
        <div
          ref={trackRef}
          className="pdp-slider__track"
          onScroll={handleTrackScroll}
        >
          {images.map((image, index) => {
            const alt = image.alt?.trim() || productName;
            return (
              <figure key={image.id} className="pdp-slider__slide">
                <button
                  type="button"
                  className="pdp-gallery__trigger"
                  aria-label={`Phóng to ảnh ${index + 1} của ${productName}`}
                  onClick={() => onOpenLightbox(index)}
                >
                  <img
                    className="pdp-gallery__img"
                    src={image.url}
                    alt={alt}
                    width={800}
                    height={600}
                    loading={index === 0 ? "eager" : "lazy"}
                  />
                </button>
              </figure>
            );
          })}
        </div>

        {images.length > 1 ? (
          <div className="pdp-slider__bar">
            <div className="pdp-slider__dots" aria-label="Chỉ báo ảnh">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  className={
                    index === activeSlide
                      ? "pdp-slider__dot is-active"
                      : "pdp-slider__dot"
                  }
                  aria-label={`Ảnh ${index + 1}`}
                  aria-current={index === activeSlide ? "true" : undefined}
                  onClick={() => scrollToSlide(index)}
                />
              ))}
            </div>
            <span className="pdp-slider__counter">
              {activeSlide + 1} / {images.length}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
