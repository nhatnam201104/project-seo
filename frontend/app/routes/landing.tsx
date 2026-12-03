import { useEffect, useMemo } from "react";
import type { Route } from "./+types/landing";
import * as brandApi from "~/features/admin-brands/api/brand.api";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import * as productApi from "~/features/admin-products/api/product.api";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";
import { HomePage } from "~/features/storefront-home/components/HomePage";
import { buildCuratedGroups } from "~/features/storefront-home/lib/curated-groups";
import { HOME_FEATURED_LIMIT } from "~/features/storefront-home/lib/homepage-content";
import type {
  HomeFeaturedTabKey,
  HomePageLoaderData,
  MegaMenuBranchSlug,
} from "~/features/storefront-home/lib/homepage.types";
import { getCachedPublicNavData } from "~/features/storefront-home/lib/public-nav-cache.server";
import { createPublicServerApi } from "~/lib/http.server";

const BRANCH_SLUGS: readonly MegaMenuBranchSlug[] = [
  "gong-kinh",
  "trong-kinh",
  "kinh-mat",
  "phu-kien-mat-kinh",
];

const HOME_TIMEOUT_MS = 2000;

function createTimedSignal(requestSignal: AbortSignal): AbortSignal {
  if (typeof AbortSignal.timeout !== "function") {
    return requestSignal;
  }
  const timeoutSignal = AbortSignal.timeout(HOME_TIMEOUT_MS);
  return typeof AbortSignal.any === "function"
    ? AbortSignal.any([requestSignal, timeoutSignal])
    : timeoutSignal;
}

function collectCategoryBranchSlugs(
  categories: readonly CategoryTreeNode[],
  rootSlug: MegaMenuBranchSlug,
): Set<string> {
  const result = new Set<string>([rootSlug]);
  const walk = (nodes: readonly CategoryTreeNode[], inBranch: boolean) => {
    for (const node of nodes) {
      const matched = inBranch || node.slug === rootSlug;
      if (matched) {
        result.add(node.slug);
      }
      if (node.children?.length) {
        walk(node.children, matched);
      }
    }
  };
  walk(categories, false);
  return result;
}

function filterProductsForBranch(
  products: readonly ProductListItem[],
  categories: readonly CategoryTreeNode[],
  branchSlug: MegaMenuBranchSlug,
): ProductListItem[] {
  const branchSlugs = collectCategoryBranchSlugs(categories, branchSlug);
  return products
    .filter((item) => branchSlugs.has(item.category?.slug ?? ""))
    .slice(0, HOME_FEATURED_LIMIT);
}

export async function loader({
  request,
  context,
}: Route.LoaderArgs): Promise<HomePageLoaderData> {
  const origin = resolveRequestOrigin(request);
  const api = createPublicServerApi(request, context);
  const signal = createTimedSignal(request.signal);

  let degraded = false;

  const navData = await getCachedPublicNavData(async () => {
    const [catRes, brandRes, facetsRes, prodRes] = await Promise.allSettled([
      categoryApi.getCategoryTree(api, signal),
      brandApi.listPublicBrands(api, { page: 0, size: 100 }, signal),
      productApi.getProductFacets(api, signal),
      productApi.listProducts(
        api,
        { page: 0, size: 24, sort: "createdAt,desc" },
        signal,
      ),
    ]);

    if (catRes.status === "rejected" || prodRes.status === "rejected") {
      degraded = true;
    }

    const categories =
      catRes.status === "fulfilled" && Array.isArray(catRes.value)
        ? catRes.value
        : [];
    const brands =
      brandRes.status === "fulfilled" && Array.isArray(brandRes.value)
        ? brandRes.value.filter((b) => b.status === "ACTIVE")
        : [];
    const facets =
      facetsRes.status === "fulfilled" && facetsRes.value
        ? facetsRes.value
        : EMPTY_PRODUCT_FACETS;
    const featuredProducts =
      prodRes.status === "fulfilled" && Array.isArray(prodRes.value?.content)
        ? prodRes.value.content
        : [];

    return {
      categories,
      brands,
      facets,
      featuredProducts,
    };
  });

  const allProducts = navData.featuredProducts;
  if (allProducts.length === 0 && navData.categories.length === 0) {
    degraded = true;
  }

  const branchResults = await Promise.allSettled(
    BRANCH_SLUGS.map((slug) =>
      productApi.listProducts(
        api,
        { category: slug, page: 0, size: HOME_FEATURED_LIMIT, sort: "createdAt,desc" },
        signal,
      ),
    ),
  );

  const featuredByTab: Record<HomeFeaturedTabKey, readonly ProductListItem[]> = {
    all: allProducts.slice(0, HOME_FEATURED_LIMIT),
    "gong-kinh": [],
    "trong-kinh": [],
    "kinh-mat": [],
    "phu-kien-mat-kinh": [],
  };

  BRANCH_SLUGS.forEach((slug, index) => {
    const result = branchResults[index];
    if (
      result?.status === "fulfilled" &&
      Array.isArray(result.value?.content) &&
      result.value.content.length > 0
    ) {
      featuredByTab[slug] = result.value.content.slice(0, HOME_FEATURED_LIMIT);
    } else {
      featuredByTab[slug] = filterProductsForBranch(
        allProducts,
        navData.categories,
        slug,
      );
    }
  });

  const curatedGroups = buildCuratedGroups(allProducts);

  return {
    featuredByTab,
    curatedGroups,
    categories: navData.categories,
    origin,
    degraded,
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin || "https://projectsale.vn";
  const canonical = `${origin}/`;
  const title = "ProjectSale — Mắt kính chính hãng, giá minh bạch";
  const description =
    "Chọn gọng kính, kính mát và tròng kính theo khuôn mặt, nhu cầu và ngân sách. Giá minh bạch, đo mắt miễn phí, giao hàng toàn quốc.";

  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
    { property: "og:image", content: `${origin}/landing/hero-1600.webp` },
  ];
}

export const links: Route.LinksFunction = () => [
  {
    rel: "preload",
    as: "image",
    href: "/landing/hero-1600.webp",
    fetchPriority: "high",
  },
];

export default function Landing({ loaderData }: Route.ComponentProps) {
  const cart = useOptionalCart();

  useEffect(() => {
    if (!cart || !cart.isAuthenticated || cart.savedItems !== null) {
      return;
    }
    const controller = new AbortController();
    void cartApi
      .getSavedItems({} as never, controller.signal)
      .then((items: SavedItem[]) => {
        if (!controller.signal.aborted) {
          cart.hydrateSavedItems(items);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [cart]);

  const savedProductIds = useMemo(
    () =>
      new Set((cart?.savedItems ?? []).map((item) => item.product_id)),
    [cart?.savedItems],
  );

  return <HomePage data={loaderData} savedProductIds={savedProductIds} />;
}
