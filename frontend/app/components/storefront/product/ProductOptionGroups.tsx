import { Fragment } from "react";
import type {
  ProductDetail,
  VariantAttribute,
} from "~/features/product/api/product.types";
import { swatchColorFor } from "~/features/product/lib/product-color";
import { formatProductSize } from "~/features/product/lib/product-format";
import {
  activeAxes,
  type UnselectableOptions,
  type VariantChoice,
} from "~/features/product/lib/product-variant";

const GROUP_LABELS: Record<VariantAttribute, string> = {
  color: "Màu sắc",
  size: "Kích cỡ gọng",
  material: "Chất liệu",
  lens_option: "Tùy chọn tròng",
};

function formatOptionValue(attr: VariantAttribute, value: string): string {
  return attr === "size" ? formatProductSize(value) : value;
}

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
      {activeAxes(product).map((attr) => {
        const selectedValue = choice[attr];
        const selectedLabel = selectedValue
          ? formatOptionValue(attr, selectedValue)
          : "Chưa chọn";
        return (
          <fieldset className="pdp-axis" key={attr}>
            <legend className="pdp-axis__label">
              {GROUP_LABELS[attr]}: <strong>{selectedLabel}</strong>
            </legend>
            <div
              className={
                attr === "color" ? "pdp-axis__swatches" : "pdp-axis__pills"
              }
            >
              {product.options[attr].map((value, index) => {
                const inputId = `${product.id}-${attr}-${index}`;
                const disabled = unselectable[attr].includes(value);
                const checked = choice[attr] === value;
                const displayValue = formatOptionValue(attr, value);
                const input = (
                  <input
                    className="pdp-axis__radio"
                    type="radio"
                    id={inputId}
                    name={`${product.id}-${attr}`}
                    value={value}
                    checked={checked}
                    disabled={disabled}
                    onChange={() => onPick(attr, value)}
                  />
                );

                if (attr === "color") {
                  return (
                    <Fragment key={value}>
                      {input}
                      <label
                        className={
                          disabled
                            ? "pdp-color-btn pdp-color-btn--disabled"
                            : checked
                              ? "pdp-color-btn pdp-color-btn--active"
                              : "pdp-color-btn"
                        }
                        htmlFor={inputId}
                        title={displayValue}
                      >
                        <span
                          className="pdp-color-btn__dot"
                          style={{ backgroundColor: swatchColorFor(value) }}
                          aria-hidden="true"
                        />
                        <span className="sr-only">{displayValue}</span>
                      </label>
                    </Fragment>
                  );
                }

                return (
                  <Fragment key={value}>
                    {input}
                    <label
                      className={
                        disabled
                          ? "pdp-opt-pill pdp-opt-pill--disabled"
                          : checked
                            ? "pdp-opt-pill pdp-opt-pill--active"
                            : "pdp-opt-pill"
                      }
                      htmlFor={inputId}
                    >
                      {displayValue}
                    </label>
                  </Fragment>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </>
  );
}
