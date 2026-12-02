import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type {
  ProductFacets,
  ProductListItem,
} from "~/features/admin-products/api/product.types";

export type StorefrontNavBranchSlug =
  | "gong-kinh"
  | "trong-kinh"
  | "kinh-mat"
  | "phu-kien-mat-kinh"
  | "about";

export type StorefrontNavBranch = {
  readonly slug: StorefrontNavBranchSlug;
  readonly label: string;
  readonly href: string;
  readonly testId: string;
  readonly hasMegaMenu: boolean;
};

export type MegaMenuLink = {
  readonly label: string;
  readonly href: string;
};

export type MegaMenuPanelData = {
  readonly branch: StorefrontNavBranch;
  readonly styleLinks: readonly MegaMenuLink[];
  readonly materialLinks: readonly MegaMenuLink[];
  readonly brandLinks: readonly MegaMenuLink[];
  readonly featureLinks: readonly MegaMenuLink[];
  readonly featuredProducts: readonly ProductListItem[];
};

export const STOREFRONT_NAV_BRANCHES: readonly StorefrontNavBranch[] = [
  {
    slug: "gong-kinh",
    label: "Gọng kính",
    href: "/categories/gong-kinh",
    testId: "sf-nav-gong-kinh",
    hasMegaMenu: true,
  },
  {
    slug: "trong-kinh",
    label: "Tròng kính",
    href: "/categories/trong-kinh",
    testId: "sf-nav-trong-kinh",
    hasMegaMenu: true,
  },
  {
    slug: "kinh-mat",
    label: "Kính mát",
    href: "/categories/kinh-mat",
    testId: "sf-nav-kinh-mat",
    hasMegaMenu: true,
  },
  {
    slug: "phu-kien-mat-kinh",
    label: "Phụ kiện",
    href: "/categories/phu-kien-mat-kinh",
    testId: "sf-nav-phu-kien-mat-kinh",
    hasMegaMenu: true,
  },
  {
    slug: "about",
    label: "About",
    href: "/#curated-showcase",
    testId: "sf-nav-about",
    hasMegaMenu: false,
  },
];

const FEATURE_CATEGORY_SLUGS_BY_BRANCH: Record<
  Exclude<StorefrontNavBranchSlug, "about">,
  readonly string[]
> = {
  "gong-kinh": [],
  "trong-kinh": ["trong-chong-anh-sang-xanh", "trong-doi-mau"],
  "kinh-mat": ["kinh-mat-polarized"],
  "phu-kien-mat-kinh": [],
};

const ALL_FEATURE_CATEGORY_SLUGS = new Set([
  "trong-chong-anh-sang-xanh",
  "trong-doi-mau",
  "kinh-mat-polarized",
]);

function findCategoryNode(
  nodes: readonly CategoryTreeNode[],
  slug: string,
): CategoryTreeNode | null {
  for (const node of nodes) {
    if (node.slug === slug && node.status === "ACTIVE") {
      return node;
    }
    if (node.children.length > 0) {
      const found = findCategoryNode(node.children, slug);
      if (found) return found;
    }
  }
  return null;
}

function collectActiveSlugs(
  node: CategoryTreeNode | null,
  target: Set<string>,
): void {
  if (!node || node.status !== "ACTIVE") return;
  target.add(node.slug);
  for (const child of node.children) {
    collectActiveSlugs(child, target);
  }
}

export function buildMegaMenuData(
  branchSlug: Exclude<StorefrontNavBranchSlug, "about">,
  categories: readonly CategoryTreeNode[],
  facets: ProductFacets,
  products: readonly ProductListItem[],
): MegaMenuPanelData {
  const branch = STOREFRONT_NAV_BRANCHES.find((b) => b.slug === branchSlug)!;
  const branchNode = findCategoryNode(categories, branchSlug);
  const branchSlugs = new Set<string>([branchSlug]);
  collectActiveSlugs(branchNode, branchSlugs);

  const styleLinks: MegaMenuLink[] = [];
  if (branchNode) {
    for (const child of branchNode.children) {
      if (
        child.status === "ACTIVE" &&
        !ALL_FEATURE_CATEGORY_SLUGS.has(child.slug)
      ) {
        styleLinks.push({
          label: child.name,
          href: `/categories/${encodeURIComponent(child.slug)}`,
        });
      }
    }
  }
  if (branchSlug === "gong-kinh" || branchSlug === "kinh-mat") {
    for (const tag of (facets.face_tags ?? []).slice(0, 5)) {
      styleLinks.push({
        label: tag.value,
        href: `/products?category=${encodeURIComponent(branchSlug)}&faceTag=${encodeURIComponent(tag.value)}`,
      });
    }
  }

  const materialLinks: MegaMenuLink[] = (facets.materials ?? [])
    .slice(0, 6)
    .map((item) => ({
      label: item.value,
      href: `/products?category=${encodeURIComponent(branchSlug)}&material=${encodeURIComponent(item.value)}`,
    }));

  const brandLinks: MegaMenuLink[] = (facets.brands ?? [])
    .filter((item) => item.slug !== "archive-lab-hidden")
    .slice(0, 6)
    .map((item) => ({
      label: item.name,
      href: `/products?category=${encodeURIComponent(branchSlug)}&brand=${encodeURIComponent(item.slug)}`,
    }));

  const featureLinks: MegaMenuLink[] = [];
  for (const featSlug of FEATURE_CATEGORY_SLUGS_BY_BRANCH[branchSlug]) {
    const featNode = findCategoryNode(categories, featSlug);
    if (featNode) {
      featureLinks.push({
        label: featNode.name,
        href: `/categories/${encodeURIComponent(featNode.slug)}`,
      });
    }
  }
  for (const option of (facets.lens_options ?? []).slice(0, 6)) {
    featureLinks.push({
      label: option.value,
      href: `/products?category=${encodeURIComponent(branchSlug)}&lensOption=${encodeURIComponent(option.value)}`,
    });
  }

  const featuredProducts = products
    .filter(
      (item) =>
        item.status === "ACTIVE" &&
        (branchSlugs.has(item.category.slug) ||
          item.category.slug === branchSlug ||
          item.category.slug.startsWith(`${branchSlug}-`)),
    )
    .slice(0, 3);

  return {
    branch,
    styleLinks,
    materialLinks,
    brandLinks,
    featureLinks,
    featuredProducts,
  };
}
