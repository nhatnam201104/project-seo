import {
  MAX_CART_QUANTITY,
  MIN_CART_QUANTITY,
} from "../lib/cart-format";

type QuantityStepperProps = {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  ariaLabel: string;
  variant?: "default" | "buybox" | "compact";
  onChange: (nextValue: number) => void;
};

export function QuantityStepper({
  value,
  min = MIN_CART_QUANTITY,
  max = MAX_CART_QUANTITY,
  disabled = false,
  ariaLabel,
  variant = "default",
  onChange,
}: QuantityStepperProps) {
  const canDecrement = !disabled && value > min;
  const canIncrement = !disabled && value < max;

  const className =
    variant === "buybox"
      ? "sf-qty-stepper sf-qty-stepper--buybox"
      : variant === "compact"
        ? "sf-qty-stepper sf-qty-stepper--compact"
        : "sf-qty-stepper";

  return (
    <div className={className} role="group" aria-label={ariaLabel}>
      <button
        type="button"
        className="sf-qty-stepper__btn"
        aria-label="Giảm số lượng"
        disabled={!canDecrement}
        aria-disabled={!canDecrement}
        onClick={() => {
          if (canDecrement) {
            onChange(value - 1);
          }
        }}
      >
        −
      </button>
      <span className="sf-qty-stepper__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="sf-qty-stepper__btn"
        aria-label="Tăng số lượng"
        disabled={!canIncrement}
        aria-disabled={!canIncrement}
        onClick={() => {
          if (canIncrement) {
            onChange(value + 1);
          }
        }}
      >
        +
      </button>
    </div>
  );
}
