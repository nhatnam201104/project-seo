import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { StorefrontNavData } from "~/features/storefront-home/lib/homepage.types";

type ClientHeaderProps = {
  user: AuthUser | null;
  categories?: ReadonlyArray<CategoryTreeNode>;
  navData?: Partial<StorefrontNavData>;
};

export function ClientHeader({
  user,
  categories = [],
  navData,
}: ClientHeaderProps) {
  return (
    <StorefrontHeader user={user} categories={categories} navData={navData} />
  );
}
