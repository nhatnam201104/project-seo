import { useRouteLoaderData } from "react-router";
import type { loader as rootLoader } from "~/root";
import { useLenis } from "~/hooks/useLenis";
import { useReducedMotion } from "~/hooks/useReducedMotion";
import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import { SiteHeader } from "./SiteHeader";
import { HeroSection } from "./HeroSection";
import { GallerySection } from "./GallerySection";
import { StatementSection } from "./StatementSection";
import { ManifestoSection } from "./ManifestoSection";
import { ShowcaseSection } from "./ShowcaseSection";
import { FinalSection } from "./FinalSection";
import "./landing.css";

export function LandingPage() {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const prefersReducedMotion = useReducedMotion();
  useLenis(!prefersReducedMotion);

  return (
    <div className="lp">
      <SiteHeader />

      <main>
        <HeroSection />
        <GallerySection />
        <StatementSection />
        <ManifestoSection />
        <ShowcaseSection />
        <FinalSection />
      </main>

      <StorefrontFooter categories={rootData?.navCategories ?? []} />
    </div>
  );
}
