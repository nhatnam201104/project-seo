import { useState } from "react";
import type { ProductImage } from "~/features/product/api/product.types";

export function ProductGallery({ images }: { images: readonly ProductImage[] }) {
  const [activeId, setActiveId] = useState<string | null>(() => images[0]?.id ?? null);
  const active = images.find((image) => image.id === activeId) ?? images[0];

  if (!active) {
    return null;
  }

  return (
    <div className="sf-gallery">
      <figure className="sf-gallery__main">
        <img src={active.url} alt={active.alt ?? ""} />
      </figure>
      {images.length > 1 ? (
        <div className="sf-gallery__thumbs" role="group" aria-label="Ảnh sản phẩm">
          {images.map((image) => {
            const isActive = image.id === active.id;
            return (
              <button
                key={image.id}
                type="button"
                className="sf-gallery__thumb"
                aria-pressed={isActive}
                aria-label={`Xem ảnh: ${image.alt ?? "ảnh sản phẩm"}`}
                onClick={() => setActiveId(image.id)}
              >
                <img src={image.url} alt="" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
