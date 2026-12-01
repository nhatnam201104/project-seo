import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";

type ClientFooterProps = {
  categories?: ReadonlyArray<CategoryTreeNode>;
};

export function ClientFooter({ categories = [] }: ClientFooterProps) {
  return <StorefrontFooter categories={categories} />;
}
