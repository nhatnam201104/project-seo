import type { BrandItem } from "~/features/admin-brands/api/brand.types";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type {
  ProductFacets,
  ProductListItem,
} from "~/features/admin-products/api/product.types";

export type MegaMenuBranchSlug =
  | "gong-kinh"
  | "trong-kinh"
  | "kinh-mat"
  | "phu-kien-mat-kinh";

export type HeaderNavKey = MegaMenuBranchSlug | "about";

export type HeaderNavItem = {
  readonly key: HeaderNavKey;
  readonly label: string;
  readonly href: string;
  readonly testId: string;
  readonly hasMegaMenu: boolean;
};

export type StorefrontNavData = {
  readonly categories: readonly CategoryTreeNode[];
  readonly brands: readonly BrandItem[];
  readonly facets: ProductFacets;
  readonly featuredProducts: readonly ProductListItem[];
};

export type HomeBannerItem = {
  readonly id: string;
  readonly testId: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
};

export type HomeServiceItem = {
  readonly slug: string;
  readonly testId: string;
  readonly title: string;
  readonly summary: string;
  readonly href: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
};

export type HomeCategoryItem = {
  readonly slug: MegaMenuBranchSlug;
  readonly testId: string;
  readonly title: string;
  readonly subtitle: string;
  readonly href: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
};

export type HomeFeaturedTabKey = "all" | MegaMenuBranchSlug;

export type HomeFeaturedTab = {
  readonly key: HomeFeaturedTabKey;
  readonly label: string;
  readonly categorySlug: MegaMenuBranchSlug | null;
};

export type CuratedGroupKey =
  | "office-blue-light"
  | "lightweight-frames"
  | "outdoor-uv-photochromic"
  | "everyday-face-shapes";

export type CuratedGroup = {
  readonly key: CuratedGroupKey;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly posterUrl: string;
  readonly posterAlt: string;
  readonly products: readonly ProductListItem[];
};

export type HomePageLoaderData = {
  readonly featuredByTab: Readonly<
    Record<HomeFeaturedTabKey, readonly ProductListItem[]>
  >;
  readonly curatedGroups: readonly CuratedGroup[];
  readonly categories: readonly CategoryTreeNode[];
  readonly origin: string;
  readonly degraded: boolean;
};
