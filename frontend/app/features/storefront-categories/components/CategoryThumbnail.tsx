import { useState } from "react";
import {
  categoryInitials,
  isValidCategoryImageUrl,
} from "../lib/storefront-category-query";

interface CategoryThumbnailProps {
  readonly name: string;
  readonly imageUrl: string | null;
  readonly variant?: "card" | "hero";
}

export function CategoryThumbnail({
  name,
  imageUrl,
  variant = "card",
}: CategoryThumbnailProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = imageUrl?.trim() ?? "";
  const showImage = isValidCategoryImageUrl(trimmed) && failedUrl !== trimmed;

  return (
    <div className={`sf-cat-thumb sf-cat-thumb--${variant}`}>
      {showImage ? (
        <img
          src={trimmed}
          alt={name}
          loading="lazy"
          onError={() => setFailedUrl(trimmed)}
        />
      ) : (
        <span className="sf-cat-thumb__initials" aria-hidden="true">
          {categoryInitials(name)}
        </span>
      )}
    </div>
  );
}
