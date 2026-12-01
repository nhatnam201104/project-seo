import { useEffect, useRef } from "react";
import type { ProductImage } from "~/features/product/api/product.types";

type ProductLightboxProps = {
  images: readonly ProductImage[];
  productName: string;
  activeIndex: number | null;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
};

export function ProductLightbox({
  images,
  productName,
  activeIndex,
  onChangeIndex,
  onClose,
}: ProductLightboxProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const isOpen = activeIndex !== null && images.length > 0;
  const safeIndex =
    activeIndex !== null && images.length > 0
      ? ((activeIndex % images.length) + images.length) % images.length
      : 0;

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && images.length > 1) {
        onChangeIndex((safeIndex - 1 + images.length) % images.length);
      } else if (event.key === "ArrowRight" && images.length > 1) {
        onChangeIndex((safeIndex + 1) % images.length);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [images.length, isOpen, onChangeIndex, onClose, safeIndex]);

  if (!isOpen) {
    return null;
  }

  const current = images[safeIndex]!;
  const caption = current.alt?.trim() || productName;

  return (
    <div
      className="pdp-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng lớn"
    >
      <div className="pdp-lightbox__top">
        <span>
          {safeIndex + 1} / {images.length}
        </span>
        <button
          ref={closeBtnRef}
          type="button"
          className="pdp-lightbox__close"
          aria-label="Đóng xem ảnh"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div
        className={
          images.length > 1
            ? "pdp-lightbox__stage"
            : "pdp-lightbox__stage pdp-lightbox__stage--single"
        }
      >
        {images.length > 1 ? (
          <button
            type="button"
            className="pdp-lightbox__nav"
            aria-label="Ảnh trước"
            onClick={() =>
              onChangeIndex((safeIndex - 1 + images.length) % images.length)
            }
          >
            ←
          </button>
        ) : null}

        <figure className="pdp-lightbox__media">
          <img
            className="pdp-lightbox__img"
            src={current.url}
            alt={caption}
            width={800}
            height={600}
          />
        </figure>

        {images.length > 1 ? (
          <button
            type="button"
            className="pdp-lightbox__nav"
            aria-label="Ảnh sau"
            onClick={() => onChangeIndex((safeIndex + 1) % images.length)}
          >
            →
          </button>
        ) : null}
      </div>

      <p className="pdp-lightbox__caption">{caption}</p>
    </div>
  );
}
