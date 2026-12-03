import { useState } from "react";
import {
  brandInitials,
  isValidBrandLogoUrl,
} from "~/features/admin-brands/lib/brand-meta";

interface BrandLogoProps {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly variant?: "card" | "featured" | "hero" | "mini";
  readonly eagerImage?: boolean;
  readonly highPriorityImage?: boolean;
}

export function BrandLogo({
  name,
  logoUrl,
  variant = "card",
  eagerImage = false,
  highPriorityImage = false,
}: BrandLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = logoUrl?.trim() ?? "";
  const showImage = isValidBrandLogoUrl(trimmed) && failedUrl !== trimmed;
  const dimensions =
    variant === "mini"
      ? { width: 120, height: 90 }
      : { width: 800, height: 600 };

  return (
    <div className={`sf-brand-logo sf-brand-logo--${variant}`}>
      {showImage ? (
        <img
          src={trimmed}
          alt={name}
          width={dimensions.width}
          height={dimensions.height}
          loading={eagerImage ? "eager" : "lazy"}
          fetchPriority={highPriorityImage ? "high" : undefined}
          onError={() => setFailedUrl(trimmed)}
        />
      ) : (
        <span className="sf-brand-logo__initials" aria-hidden="true">
          {brandInitials(name)}
        </span>
      )}
    </div>
  );
}
