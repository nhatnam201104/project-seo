import type {
  HeaderNavItem,
  HomeBannerItem,
  HomeCategoryItem,
  HomeFeaturedTab,
  HomeServiceItem,
} from "./homepage.types";

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [];

export const HOME_MAIN_BANNER: HomeBannerItem = {
  id: "main",
  testId: "home-hero-main",
  eyebrow: "",
  title: "",
  description: "",
  ctaLabel: "",
  ctaHref: "/products",
  imageUrl: "/landing/hero-1600.webp",
  imageAlt: "",
};

export const HOME_SUB_BANNERS: readonly HomeBannerItem[] = [];

export const HOME_SERVICES: readonly HomeServiceItem[] = [];

export const HOME_CATEGORIES: readonly HomeCategoryItem[] = [];

export const HOME_FEATURED_TABS: readonly HomeFeaturedTab[] = [];
