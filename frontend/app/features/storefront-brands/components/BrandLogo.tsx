import { useState } from "react";
import {
  brandInitials,
  isValidBrandLogoUrl,
} from "~/features/admin-brands/lib/brand-meta";

interface BrandLogoProps {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly variant?: "card" | "hero";
}

export function BrandLogo({
  name,
  logoUrl,
  variant = "card",
}: BrandLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = logoUrl?.trim() ?? "";
  const showImage = isValidBrandLogoUrl(trimmed) && failedUrl !== trimmed;

  return (
    <div className={`sf-brand-logo sf-brand-logo--${variant}`}>
      {showImage ? (
        <img
          src={trimmed}
          alt={name}
          loading="lazy"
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
