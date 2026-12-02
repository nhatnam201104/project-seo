import { Link } from "react-router";
import type { ProductFacets } from "~/features/admin-products/api/product.types";
import { formatVnd } from "~/lib/format";
import {
  buildStorefrontProductsHref,
  DEFAULT_STOREFRONT_PRODUCT_SORT,
  STOREFRONT_PRODUCT_GENDER_OPTIONS,
  STOREFRONT_PRODUCT_SORT_OPTIONS,
  type StorefrontProductQuery,
} from "../lib/storefront-product-query";

interface PlpActiveChipsProps {
  readonly query: StorefrontProductQuery;
  readonly facets: ProductFacets;
  readonly categoryName?: string | null;
  readonly hideCategoryChip?: boolean;
  readonly buildHref?: (
    overrides: Parameters<typeof buildStorefrontProductsHref>[1],
  ) => string;
  readonly clearAllHref?: string;
}

type ActiveChip = {
  key: string;
  label: string;
  removeHref: string;
};

function genderLabel(value: string): string {
  return (
    STOREFRONT_PRODUCT_GENDER_OPTIONS.find((option) => option.value === value)
      ?.label ?? value
  );
}

function sortLabel(value: string): string {
  return (
    STOREFRONT_PRODUCT_SORT_OPTIONS.find((option) => option.value === value)
      ?.label ?? value
  );
}

export function PlpActiveChips({
  query,
  facets,
  categoryName = null,
  hideCategoryChip = false,
  buildHref,
  clearAllHref = "/products",
}: PlpActiveChipsProps) {
  const resolveHref =
    buildHref ??
    ((overrides: Parameters<typeof buildStorefrontProductsHref>[1]) =>
      buildStorefrontProductsHref(query, overrides));

  const chips: ActiveChip[] = [];

  if (query.q) {
    chips.push({
      key: `q:${query.q}`,
      label: `Từ khóa: "${query.q}"`,
      removeHref: resolveHref({ q: "", page: 1 }),
    });
  }

  if (query.category && !hideCategoryChip) {
    const resolvedCategory =
      categoryName ||
      facets.categories.find((c) => c.slug === query.category)?.name ||
      query.category;
    chips.push({
      key: `category:${query.category}`,
      label: `Danh mục: ${resolvedCategory}`,
      removeHref: resolveHref({ category: "", page: 1 }),
    });
  }

  for (const color of query.colors) {
    chips.push({
      key: `color:${color}`,
      label: `Màu sắc: ${color}`,
      removeHref: resolveHref({
        colors: query.colors.filter((item) => item !== color),
        page: 1,
      }),
    });
  }

  for (const material of query.materials) {
    chips.push({
      key: `material:${material}`,
      label: `Chất liệu: ${material}`,
      removeHref: resolveHref({
        materials: query.materials.filter((item) => item !== material),
        page: 1,
      }),
    });
  }

  for (const faceTag of query.faceTags) {
    chips.push({
      key: `faceTag:${faceTag}`,
      label: `Dáng mặt: ${faceTag}`,
      removeHref: resolveHref({
        faceTags: query.faceTags.filter((item) => item !== faceTag),
        page: 1,
      }),
    });
  }

  for (const brandSlug of query.brands) {
    const brandName =
      facets.brands.find((b) => b.slug === brandSlug || b.id === brandSlug)
        ?.name ?? brandSlug;
    chips.push({
      key: `brand:${brandSlug}`,
      label: `Thương hiệu: ${brandName}`,
      removeHref: resolveHref({
        brands: query.brands.filter((item) => item !== brandSlug),
        page: 1,
      }),
    });
  }

  for (const gender of query.genders) {
    chips.push({
      key: `gender:${gender}`,
      label: `Giới tính: ${genderLabel(gender)}`,
      removeHref: resolveHref({
        genders: query.genders.filter((item) => item !== gender),
        page: 1,
      }),
    });
  }

  for (const lensOption of query.lensOptions ?? []) {
    chips.push({
      key: `lensOption:${lensOption}`,
      label: `Tròng kính: ${lensOption}`,
      removeHref: resolveHref({
        lensOptions: (query.lensOptions ?? []).filter(
          (item) => item !== lensOption,
        ),
        page: 1,
      }),
    });
  }

  if (query.minPrice !== null) {
    chips.push({
      key: `minPrice:${query.minPrice}`,
      label: `Từ: ${formatVnd(query.minPrice)}`,
      removeHref: resolveHref({
        minPrice: null,
        page: 1,
      }),
    });
  }

  if (query.maxPrice !== null) {
    chips.push({
      key: `maxPrice:${query.maxPrice}`,
      label: `Đến: ${formatVnd(query.maxPrice)}`,
      removeHref: resolveHref({
        maxPrice: null,
        page: 1,
      }),
    });
  }

  if (query.inStock !== null) {
    chips.push({
      key: `inStock:${String(query.inStock)}`,
      label: query.inStock ? "Tình trạng: Còn hàng" : "Tình trạng: Tạm hết hàng",
      removeHref: resolveHref({
        inStock: null,
        page: 1,
      }),
    });
  }

  if (query.sort !== DEFAULT_STOREFRONT_PRODUCT_SORT) {
    chips.push({
      key: `sort:${query.sort}`,
      label: `Sắp xếp: ${sortLabel(query.sort)}`,
      removeHref: resolveHref({
        sort: DEFAULT_STOREFRONT_PRODUCT_SORT,
        page: 1,
      }),
    });
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="wl-container">
      <div className="plp-chips" aria-label="Bộ lọc đang áp dụng">
        {chips.map((chip) => (
          <Link
            key={chip.key}
            className="plp-chip"
            to={chip.removeHref}
            preventScrollReset
            aria-label={`Xóa bộ lọc ${chip.label}`}
          >
            <span>{chip.label}</span>
            <span className="plp-chip__x" aria-hidden="true">
              ×
            </span>
          </Link>
        ))}
        <Link className="plp-chips__clear" to={clearAllHref} preventScrollReset>
          Xóa tất cả
        </Link>
      </div>
    </div>
  );
}
