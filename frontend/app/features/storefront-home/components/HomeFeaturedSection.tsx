import type { ProductListItem } from "~/features/admin-products/api/product.types";
import type { HomeFeaturedTabKey } from "../lib/homepage.types";

export type HomeFeaturedSectionProps = {
  readonly featuredByTab: Readonly<
    Record<HomeFeaturedTabKey, readonly ProductListItem[]>
  >;
  readonly savedProductIds?: ReadonlySet<string>;
};

export function HomeFeaturedSection(_props: HomeFeaturedSectionProps) {
  return <section data-stub="home-featured-section" />;
}
