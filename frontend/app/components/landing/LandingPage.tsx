import { buildCuratedGroups } from "~/features/storefront-home/lib/curated-groups";
import { HomePage } from "~/features/storefront-home/components/HomePage";
import type { HomePageLoaderData } from "~/features/storefront-home/lib/homepage.types";

const FALLBACK_HOME_DATA: HomePageLoaderData = {
  featuredByTab: {
    all: [],
    "gong-kinh": [],
    "trong-kinh": [],
    "kinh-mat": [],
    "phu-kien-mat-kinh": [],
  },
  curatedGroups: buildCuratedGroups([]),
  categories: [],
  origin: "",
  degraded: true,
};

export function LandingPage() {
  return <HomePage data={FALLBACK_HOME_DATA} />;
}
