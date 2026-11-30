import type {
  ProductDetail,
  ProductVariant,
  VariantAttribute,
} from "../api/product.types";
import { variantAttributeSchema } from "../validation/product.schema";

export const VARIANT_ATTRIBUTES = variantAttributeSchema.options;

export type VariantChoice = Record<VariantAttribute, string | null>;

export type UnselectableOptions = Record<VariantAttribute, readonly string[]>;

export const EMPTY_CHOICE: VariantChoice = {
  color: null,
  size: null,
  material: null,
  lens_option: null,
};

export type SelectionState = {
  variant: ProductVariant | null;
  inStock: boolean;
  exhausted: boolean;
  unselectable: UnselectableOptions;
};

export function isCompleteChoice(choice: VariantChoice): boolean {
  return VARIANT_ATTRIBUTES.every((attr) => choice[attr] !== null);
}

export function findVariant(
  variants: readonly ProductVariant[],
  choice: VariantChoice,
): ProductVariant | null {
  if (!isCompleteChoice(choice)) return null;
  return (
    variants.find((variant) =>
      VARIANT_ATTRIBUTES.every((attr) => variant[attr] === choice[attr]),
    ) ?? null
  );
}

function agreesWithChoice(
  variant: ProductVariant,
  choice: VariantChoice,
  ignored: VariantAttribute,
): boolean {
  return VARIANT_ATTRIBUTES.every(
    (attr) =>
      attr === ignored || choice[attr] === null || variant[attr] === choice[attr],
  );
}

export function optionIsSelectable(
  variants: readonly ProductVariant[],
  attr: VariantAttribute,
  value: string,
  choice: VariantChoice,
): boolean {
  return variants.some(
    (variant) =>
      variant.in_stock &&
      variant[attr] === value &&
      agreesWithChoice(variant, choice, attr),
  );
}

export function unselectableOptions(
  product: ProductDetail,
  choice: VariantChoice,
): UnselectableOptions {
  const collect = (attr: VariantAttribute): readonly string[] =>
    product.options[attr].filter(
      (value) =>
        value !== choice[attr] &&
        !optionIsSelectable(product.variants, attr, value, choice),
    );
  return {
    color: collect("color"),
    size: collect("size"),
    material: collect("material"),
    lens_option: collect("lens_option"),
  };
}

export function preselectChoice(product: ProductDetail): VariantChoice | null {
  for (const color of product.options.color) {
    for (const size of product.options.size) {
      for (const material of product.options.material) {
        for (const lens_option of product.options.lens_option) {
          const choice: VariantChoice = { color, size, material, lens_option };
          if (findVariant(product.variants, choice)?.in_stock) return choice;
        }
      }
    }
  }
  return null;
}

export function initialChoice(product: ProductDetail): VariantChoice {
  return preselectChoice(product) ?? EMPTY_CHOICE;
}

export function hasInStockVariant(product: ProductDetail): boolean {
  return product.variants.some((variant) => variant.in_stock);
}

export function resolveSelection(
  product: ProductDetail,
  choice: VariantChoice,
): SelectionState {
  const variant = findVariant(product.variants, choice);
  return {
    variant,
    inStock: variant?.in_stock === true,
    exhausted: !hasInStockVariant(product),
    unselectable: unselectableOptions(product, choice),
  };
}
