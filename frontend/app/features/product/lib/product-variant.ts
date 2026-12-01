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

type WithOptions = Pick<ProductDetail, "options">;

export function activeAxes(product: WithOptions): readonly VariantAttribute[] {
  return VARIANT_ATTRIBUTES.filter((attr) => product.options[attr].length > 0);
}

function withValue(
  choice: VariantChoice,
  attr: VariantAttribute,
  value: string,
): VariantChoice {
  switch (attr) {
    case "color":
      return { ...choice, color: value };
    case "size":
      return { ...choice, size: value };
    case "material":
      return { ...choice, material: value };
    case "lens_option":
      return { ...choice, lens_option: value };
  }
}

export function isCompleteChoice(
  product: WithOptions,
  choice: VariantChoice,
): boolean {
  return activeAxes(product).every((attr) => choice[attr] !== null);
}

function agreesOnActiveAxes(
  variant: ProductVariant,
  product: WithOptions,
  choice: VariantChoice,
  ignored?: VariantAttribute,
): boolean {
  return activeAxes(product).every(
    (attr) =>
      attr === ignored ||
      choice[attr] === null ||
      variant[attr] === choice[attr],
  );
}

export function findVariant(
  product: ProductDetail,
  choice: VariantChoice,
): ProductVariant | null {
  if (!isCompleteChoice(product, choice)) return null;
  return (
    product.variants.find((variant) =>
      agreesOnActiveAxes(variant, product, choice),
    ) ?? null
  );
}

export function optionIsSelectable(
  product: ProductDetail,
  attr: VariantAttribute,
  value: string,
  choice: VariantChoice,
): boolean {
  return product.variants.some(
    (variant) =>
      variant.in_stock &&
      variant[attr] === value &&
      agreesOnActiveAxes(variant, product, choice, attr),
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
        !optionIsSelectable(product, attr, value, choice),
    );
  return {
    color: collect("color"),
    size: collect("size"),
    material: collect("material"),
    lens_option: collect("lens_option"),
  };
}

function cartesianChoices(product: WithOptions): VariantChoice[] {
  let choices: VariantChoice[] = [{ ...EMPTY_CHOICE }];
  for (const attr of activeAxes(product)) {
    choices = choices.flatMap((choice) =>
      product.options[attr].map((value) => withValue(choice, attr, value)),
    );
  }
  return choices;
}

export function preselectChoice(product: ProductDetail): VariantChoice | null {
  return (
    cartesianChoices(product).find(
      (choice) => findVariant(product, choice)?.in_stock === true,
    ) ?? null
  );
}

export function initialChoice(product: ProductDetail): VariantChoice {
  return preselectChoice(product) ?? { ...EMPTY_CHOICE };
}

export function hasInStockVariant(product: ProductDetail): boolean {
  return product.variants.some((variant) => variant.in_stock);
}

export function resolveSelection(
  product: ProductDetail,
  choice: VariantChoice,
): SelectionState {
  const variant = findVariant(product, choice);
  return {
    variant,
    inStock: variant?.in_stock === true,
    exhausted: !hasInStockVariant(product),
    unselectable: unselectableOptions(product, choice),
  };
}
