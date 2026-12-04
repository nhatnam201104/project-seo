import type { ProductFacets, ValueFacet } from "~/features/admin-products/api/product.types";
import { toggleMultiValue, type StorefrontProductQuery } from "./storefront-product-query";

export interface PlpQuickChip {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly active: boolean;
}

export interface PlpQuickChipOverrides {
  readonly faceTags?: string[];
  readonly materials?: string[];
  readonly inStock?: boolean | null;
  readonly page?: number;
}

type QuickChipQuery = Pick<StorefrontProductQuery, "faceTags" | "materials" | "inStock">;

const MAX_FACE_CHIPS = 3;
const MAX_MATERIAL_CHIPS = 2;
const IN_STOCK_LABEL = "Còn hàng";

function sameValue(a: string, b: string): boolean {
  return a.normalize("NFC").toLowerCase() === b.normalize("NFC").toLowerCase();
}

function pickValues(
  buckets: readonly ValueFacet[],
  selected: readonly string[],
  limit: number,
): string[] {
  const top = [...buckets]
    .filter((bucket) => bucket.count > 0 && bucket.value.trim() !== "")
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((bucket) => bucket.value);
  const missingSelected = selected.filter(
    (value) => !top.some((candidate) => sameValue(candidate, value)),
  );
  return [...top, ...missingSelected];
}

function isSelected(list: readonly string[], value: string): boolean {
  return list.some((item) => sameValue(item, value));
}

export function buildPlpQuickChips(
  query: QuickChipQuery,
  facets: Pick<ProductFacets, "face_tags" | "materials" | "stock">,
  buildHref: (overrides: PlpQuickChipOverrides) => string,
): PlpQuickChip[] {
  const faceChips = pickValues(facets.face_tags ?? [], query.faceTags, MAX_FACE_CHIPS).map(
    (value): PlpQuickChip => ({
      key: `faceTag:${value}`,
      label: value,
      active: isSelected(query.faceTags, value),
      href: buildHref({ faceTags: toggleMultiValue(query.faceTags, value), page: 1 }),
    }),
  );

  const materialChips = pickValues(
    facets.materials ?? [],
    query.materials,
    MAX_MATERIAL_CHIPS,
  ).map(
    (value): PlpQuickChip => ({
      key: `material:${value}`,
      label: value,
      active: isSelected(query.materials, value),
      href: buildHref({ materials: toggleMultiValue(query.materials, value), page: 1 }),
    }),
  );

  const isInStockOn = query.inStock === true;
  const hasStockData = (facets.stock?.in_stock_count ?? 0) > 0;
  const stockChips: PlpQuickChip[] =
    hasStockData || isInStockOn
      ? [
          {
            key: "inStock",
            label: IN_STOCK_LABEL,
            active: isInStockOn,
            href: buildHref({ inStock: isInStockOn ? null : true, page: 1 }),
          },
        ]
      : [];

  return [...faceChips, ...materialChips, ...stockChips];
}
