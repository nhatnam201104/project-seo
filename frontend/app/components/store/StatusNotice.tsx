interface StatusNoticeProps {
  readonly message: string;
  readonly onDismiss: () => void;
}

export function StatusNotice({ message, onDismiss }: StatusNoticeProps) {
  return (
    <div className="sp-notice" role="status" data-testid="account-status-notice">
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12.5 2.6 2.5L16 9.5" />
      </svg>
      <span>{message}</span>
      <button type="button" className="sp-notice__close" aria-label="Đóng thông báo" onClick={onDismiss}>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}
