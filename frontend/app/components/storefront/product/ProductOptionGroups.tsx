import { Fragment, type CSSProperties } from "react";
import type {
  ProductDetail,
  VariantAttribute,
} from "~/features/product/api/product.types";
import { swatchColorFor } from "~/features/product/lib/product-color";
import {
  VARIANT_ATTRIBUTES,
  type UnselectableOptions,
  type VariantChoice,
} from "~/features/product/lib/product-variant";

const GROUP_LABELS: Record<VariantAttribute, string> = {
  color: "Màu sắc",
  size: "Size",
  material: "Chất liệu",
  lens_option: "Tròng",
};

type ProductOptionGroupsProps = {
  product: ProductDetail;
  choice: VariantChoice;
  unselectable: UnselectableOptions;
  onPick: (attr: VariantAttribute, value: string) => void;
};

export function ProductOptionGroups({
  product,
  choice,
  unselectable,
  onPick,
}: ProductOptionGroupsProps) {
  return (
    <>
      {VARIANT_ATTRIBUTES.map((attr) => (
        <fieldset className="sf-option" key={attr}>
          <legend>
            {GROUP_LABELS[attr]}: <b>{choice[attr] ?? "Chưa chọn"}</b>
          </legend>
          <div className="sf-option__choices">
            {product.options[attr].map((value, index) => {
              const inputId = `${product.id}-${attr}-${index}`;
              const disabled = unselectable[attr].includes(value);
              const input = (
                <input
                  type="radio"
                  id={inputId}
                  name={`${product.id}-${attr}`}
                  value={value}
                  checked={choice[attr] === value}
                  disabled={disabled}
                  onChange={() => onPick(attr, value)}
                />
              );
              if (attr === "color") {
                const swatchStyle = {
                  "--swatch": swatchColorFor(value),
                } as CSSProperties;
                return (
                  <Fragment key={value}>
                    {input}
                    <label className="sf-option__swatch" htmlFor={inputId}>
                      <span className="sf-option__chip" style={swatchStyle} />
                      <span className="sf-option__name">{value}</span>
                    </label>
                  </Fragment>
                );
              }
              return (
                <Fragment key={value}>
                  {input}
                  <label className="sf-option__pill" htmlFor={inputId}>
                    {value}
                  </label>
                </Fragment>
              );
            })}
          </div>
        </fieldset>
      ))}
    </>
  );
}
