import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

export type ToastAction = {
  label: string;
  onClick?: () => void;
  to?: string;
};

export type Toast = {
  id: string;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
};

type NotificationState = {
  toasts: Toast[];
  push: (kind: ToastKind, message: string, action?: ToastAction) => void;
  dismiss: (id: string) => void;
  clear: () => void;
};

export const useNotificationStore = create<NotificationState>((set) => ({
  toasts: [],
  push: (kind, message, action) =>
    set((s) => ({
      toasts: [
        ...s.toasts,
        { id: crypto.randomUUID(), kind, message, action },
      ],
    })),
  dismiss: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  clear: () => set({ toasts: [] }),
}));
