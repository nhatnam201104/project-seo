import { useEffect } from "react";
import { Link } from "react-router";
import { useNotificationStore, type Toast } from "~/stores/notification.store";

export const TOAST_TIMEOUT_MS = 4000;

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useNotificationStore((s) => s.dismiss);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), TOAST_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [toast.id, dismiss]);
  return (
    <div
      className={`sp-toast sp-toast--${toast.kind}`}
      role={toast.kind === "error" ? "alert" : "status"}
    >
      <span className="sp-toast__message">{toast.message}</span>
      {toast.action ? (
        toast.action.onClick ? (
          <button
            type="button"
            className="sp-toast__action"
            onClick={() => {
              toast.action?.onClick?.();
              dismiss(toast.id);
            }}
          >
            {toast.action.label}
          </button>
        ) : toast.action.to ? (
          <Link
            className="sp-toast__action"
            to={toast.action.to}
            onClick={() => dismiss(toast.id)}
          >
            {toast.action.label}
          </Link>
        ) : null
      ) : null}
      <button
        type="button"
        className="sp-toast__close"
        aria-label="Đóng thông báo"
        onClick={() => dismiss(toast.id)}
      >
        ×
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useNotificationStore((s) => s.toasts);
  return (
    <div className="sp-toasts" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
