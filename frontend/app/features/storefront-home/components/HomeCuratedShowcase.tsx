import type { CuratedGroup } from "../lib/homepage.types";

export type HomeCuratedShowcaseProps = {
  readonly groups: readonly CuratedGroup[];
  readonly savedProductIds?: ReadonlySet<string>;
};

export function HomeCuratedShowcase(_props: HomeCuratedShowcaseProps) {
  return <section data-stub="home-curated-showcase" />;
}
