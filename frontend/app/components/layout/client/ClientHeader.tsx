import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";

type ClientHeaderProps = {
  user: AuthUser | null;
  categories?: ReadonlyArray<CategoryTreeNode>;
};

export function ClientHeader({ user, categories = [] }: ClientHeaderProps) {
  return <StorefrontHeader user={user} categories={categories} />;
}
