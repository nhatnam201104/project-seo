import { useState } from "react";
import {
  brandInitials,
  isValidBrandLogoUrl,
} from "~/features/admin-brands/lib/brand-meta";

interface BrandLogoProps {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly variant?: "card" | "hero" | "mini";
  readonly eager?: boolean;
}

const IMAGE_DIMENSIONS: Record<
  "card" | "hero" | "mini",
  { readonly width: number; readonly height: number }
> = {
  card: { width: 800, height: 500 },
  hero: { width: 800, height: 600 },
  mini: { width: 400, height: 300 },
};

export function BrandLogo({
  name,
  logoUrl,
  variant = "card",
  eager = false,
}: BrandLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = logoUrl?.trim() ?? "";
  const showImage = isValidBrandLogoUrl(trimmed) && failedUrl !== trimmed;
  const dimensions = IMAGE_DIMENSIONS[variant];

  return (
    <div className={`sf-brand-logo sf-brand-logo--${variant}`}>
      {showImage ? (
        <img
          src={trimmed}
          alt={name}
          width={dimensions.width}
          height={dimensions.height}
          loading={eager || variant === "hero" ? "eager" : "lazy"}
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
