import { useEffect, useRef } from "react";

type ClearCartDialogProps = {
  open: boolean;
  totalQuantity: number;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ClearCartDialog({
  open,
  totalQuantity,
  busy = false,
  onCancel,
  onConfirm,
}: ClearCartDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    cancelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        onCancel();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div className="sf-modal-backdrop">
      <button
        type="button"
        className="sf-overlay-scrim"
        aria-label="Đóng hộp thoại"
        tabIndex={-1}
        disabled={busy}
        onClick={onCancel}
      />
      <div
        className="sf-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="clear-cart-title"
        aria-describedby="clear-cart-desc"
      >
        <h2 id="clear-cart-title">Xóa toàn bộ giỏ hàng?</h2>
        <p id="clear-cart-desc">
          Tất cả {totalQuantity} sản phẩm trong giỏ sẽ bị xóa và không thể hoàn
          tác.
        </p>
        <div className="sf-modal__actions">
          <button
            ref={cancelRef}
            type="button"
            className="sf-btn sf-btn--secondary sf-btn--sm"
            disabled={busy}
            onClick={onCancel}
          >
            Hủy
          </button>
          <button
            type="button"
            className="sf-btn sf-btn--danger sf-btn--sm"
            disabled={busy}
            aria-disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Đang xóa..." : "Xóa tất cả"}
          </button>
        </div>
      </div>
    </div>
  );
}
