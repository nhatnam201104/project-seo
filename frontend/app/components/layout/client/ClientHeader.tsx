import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";

export type ClientHeaderProps = {
  user: AuthUser | null;
  categories?: ReadonlyArray<CategoryTreeNode>;
  facets?: ProductFacets;
  featuredProducts?: ReadonlyArray<ProductListItem>;
};

export function ClientHeader({
  user,
  categories = [],
  facets = EMPTY_PRODUCT_FACETS,
  featuredProducts = [],
}: ClientHeaderProps) {
  return (
    <StorefrontHeader
      user={user}
      categories={categories}
      facets={facets}
      featuredProducts={featuredProducts}
    />
  );
}
