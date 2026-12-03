import type { HomePageLoaderData } from "../lib/homepage.types";
import { HomeCategoriesSection } from "./HomeCategoriesSection";
import { HomeCuratedShowcase } from "./HomeCuratedShowcase";
import { HomeFeaturedSection } from "./HomeFeaturedSection";
import { HomeHeroSection } from "./HomeHeroSection";
import { HomeServicesSection } from "./HomeServicesSection";
import "~/features/storefront-products/styles/storefront-products.css";
import "../styles/storefront-home.css";

export type HomePageProps = {
  readonly data: HomePageLoaderData;
  readonly savedProductIds?: ReadonlySet<string>;
};

export function HomePage({ data, savedProductIds }: HomePageProps) {
  return (
    <div className="sf-home sf-prods">
      <HomeHeroSection />
      <HomeServicesSection />
      <HomeCategoriesSection />
      <HomeFeaturedSection
        featuredByTab={data.featuredByTab}
        savedProductIds={savedProductIds}
      />
      <HomeCuratedShowcase
        groups={data.curatedGroups}
        savedProductIds={savedProductIds}
      />
    </div>
  );
}
