import type { HomePageLoaderData } from "../lib/homepage.types";

export type HomePageProps = {
  readonly data: HomePageLoaderData;
  readonly savedProductIds?: ReadonlySet<string>;
};

export function HomePage(_props: HomePageProps) {
  return <div data-stub="home-page" />;
}
