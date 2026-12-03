import type { ProductListItem } from "~/features/admin-products/api/product.types";
import type { CuratedGroup } from "./homepage.types";

export function buildCuratedGroups(
  _products: readonly ProductListItem[],
): CuratedGroup[] {
  return [];
}
