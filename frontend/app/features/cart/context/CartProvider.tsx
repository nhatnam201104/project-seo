import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNotificationStore } from "~/stores/notification.store";
import {
  cartSummaryFromDetail,
  EMPTY_CART_DETAIL,
  EMPTY_CART_SUMMARY,
  type CartActionResponse,
  type CartDetail,
  type CartSummary,
  type SavedItem,
} from "../api/cart.types";
import {
  clampCartQuantity,
  parseAvailableStockFromDetail,
} from "../lib/cart-format";
import {
  applyOptimisticQuantity,
  createQuantityDebouncer,
  QUANTITY_DEBOUNCE_MS,
} from "../lib/cart-optimistic";

export type CartContextValue = {
  summary: CartSummary;
  detail: CartDetail | null;
  savedItems: SavedItem[] | null;
  isAuthenticated: boolean;
  drawerOpen: boolean;
  drawerLoading: boolean;
  drawerError: string | null;
  pendingKeys: Readonly<Record<string, boolean>>;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<CartDetail | null>;
  hydrateDetail: (detail: CartDetail) => void;
  hydrateSavedItems: (items: SavedItem[]) => void;
  addItem: (variantId: string, quantity: number) => Promise<CartActionResponse>;
  updateItemQuantity: (
    itemId: string,
    quantity: number,
    options?: { immediate?: boolean },
  ) => void;
  removeItem: (itemId: string) => Promise<CartActionResponse>;
  clearAll: () => Promise<CartActionResponse>;
  applyPromotion: (code: string) => Promise<CartActionResponse>;
  removePromotion: () => Promise<CartActionResponse>;
  saveForLater: (itemId: string) => Promise<CartActionResponse>;
  saveProduct: (
    productId: string,
    variantId?: string | null,
    redirectTo?: string,
  ) => Promise<CartActionResponse>;
  isProductSaved: (productId: string) => boolean;
  moveSavedToCart: (
    productId: string,
    variantId?: string | null,
  ) => Promise<CartActionResponse>;
  removeSavedItem: (productId: string) => Promise<CartActionResponse>;
  notifyCheckoutComingSoon: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export const CHECKOUT_COMING_SOON_MESSAGE =
  "Tính năng thanh toán đang được hoàn thiện. Giỏ hàng của bạn đã được lưu an toàn.";

async function postCartIntent(
  fields: Record<string, string | number | undefined>,
  signal?: AbortSignal,
): Promise<CartActionResponse> {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      formData.set(key, String(value));
    }
  }
  try {
    const res = await fetch("/api/cart", {
      method: "POST",
      body: formData,
      credentials: "same-origin",
      signal,
    });
    const parsed = (await res.json().catch(() => null)) as
      | CartActionResponse
      | null;
    if (parsed && typeof parsed.ok === "boolean") {
      return parsed;
    }
    return {
      ok: false,
      status: res.status || 500,
      error: "Không thể cập nhật giỏ hàng. Vui lòng thử lại.",
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { ok: false, status: 0, error: "" };
    }
    return {
      ok: false,
      status: 0,
      error: "Không thể kết nối đến máy chủ. Vui lòng thử lại.",
    };
  }
}

async function fetchCartDetail(signal?: AbortSignal): Promise<CartActionResponse> {
  try {
    const res = await fetch("/api/cart", {
      method: "GET",
      credentials: "same-origin",
      signal,
    });
    const parsed = (await res.json().catch(() => null)) as
      | CartActionResponse
      | null;
    if (parsed && typeof parsed.ok === "boolean") {
      return parsed;
    }
    return {
      ok: false,
      status: res.status || 500,
      error: "Không thể tải giỏ hàng. Vui lòng thử lại.",
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { ok: false, status: 0, error: "" };
    }
    return {
      ok: false,
      status: 0,
      error: "Không thể kết nối đến máy chủ. Vui lòng thử lại.",
    };
  }
}

type CartProviderProps = {
  sessionKey?: string;
  initialSummary?: CartSummary;
  initialDetail?: CartDetail | null;
  initialSavedItems?: SavedItem[] | null;
  isAuthenticated?: boolean;
  debounceMs?: number;
  children: ReactNode;
};

export function CartProvider({
  sessionKey,
  initialSummary = EMPTY_CART_SUMMARY,
  initialDetail = null,
  initialSavedItems = null,
  isAuthenticated = false,
  debounceMs = QUANTITY_DEBOUNCE_MS,
  children,
}: CartProviderProps) {
  const resolvedSessionKey =
    sessionKey ?? (isAuthenticated ? "authenticated" : "guest");
  const [activeSessionKey, setActiveSessionKey] = useState(resolvedSessionKey);
  const [summary, setSummary] = useState<CartSummary>(initialSummary);
  const [detail, setDetail] = useState<CartDetail | null>(initialDetail);
  const [savedItems, setSavedItems] = useState<SavedItem[] | null>(
    initialSavedItems,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [pendingKeys, setPendingKeys] = useState<Record<string, boolean>>({});

  if (activeSessionKey !== resolvedSessionKey) {
    setActiveSessionKey(resolvedSessionKey);
    setSummary(initialSummary);
    setDetail(null);
    setSavedItems(null);
    setDrawerOpen(false);
    setDrawerLoading(false);
    setDrawerError(null);
    setPendingKeys({});
  }

  const pushToast = useNotificationStore((s) => s.push);
  const confirmedDetailRef = useRef<CartDetail | null>(initialDetail);
  const confirmedSummaryRef = useRef<CartSummary>(initialSummary);
  const detailRef = useRef<CartDetail | null>(initialDetail);
  const debouncerRef = useRef(createQuantityDebouncer(debounceMs));
  const drawerAbortRef = useRef<AbortController | null>(null);
  const prevSessionKeyRef = useRef(resolvedSessionKey);
  const detailSessionKeyRef = useRef(resolvedSessionKey);
  const sessionEpochRef = useRef(0);

  useEffect(() => {
    detailRef.current = detail;
  }, [detail]);

  useEffect(() => {
    if (prevSessionKeyRef.current === resolvedSessionKey) {
      return;
    }
    prevSessionKeyRef.current = resolvedSessionKey;
    sessionEpochRef.current += 1;
    debouncerRef.current.cancelAll();
    drawerAbortRef.current?.abort();
    drawerAbortRef.current = null;
    if (detailSessionKeyRef.current !== resolvedSessionKey) {
      confirmedDetailRef.current = null;
      detailRef.current = null;
      detailSessionKeyRef.current = resolvedSessionKey;
    }
    confirmedSummaryRef.current = initialSummary;
  }, [resolvedSessionKey, initialSummary]);

  useEffect(() => {
    setSummary(initialSummary);
    confirmedSummaryRef.current = initialSummary;
  }, [initialSummary]);

  useEffect(() => {
    const debouncer = debouncerRef.current;
    return () => {
      debouncer.cancelAll();
      drawerAbortRef.current?.abort();
    };
  }, []);

  const setPending = useCallback((key: string, busy: boolean) => {
    setPendingKeys((current) => {
      if (busy) {
        return { ...current, [key]: true };
      }
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);

  const commitServerCart = useCallback(
    (nextDetail: CartDetail) => {
      const nextSummary = cartSummaryFromDetail(nextDetail);
      confirmedDetailRef.current = nextDetail;
      confirmedSummaryRef.current = nextSummary;
      detailRef.current = nextDetail;
      detailSessionKeyRef.current = resolvedSessionKey;
      setDetail(nextDetail);
      setSummary(nextSummary);
    },
    [resolvedSessionKey],
  );

  const hydrateDetail = useCallback(
    (nextDetail: CartDetail) => {
      commitServerCart(nextDetail);
    },
    [commitServerCart],
  );

  const hydrateSavedItems = useCallback((items: SavedItem[]) => {
    setSavedItems(items);
  }, []);

  const refreshCart = useCallback(async (): Promise<CartDetail | null> => {
    const epoch = sessionEpochRef.current;
    drawerAbortRef.current?.abort();
    const controller = new AbortController();
    drawerAbortRef.current = controller;
    setDrawerLoading(true);
    setDrawerError(null);

    const response = await fetchCartDetail(controller.signal);
    if (controller.signal.aborted || sessionEpochRef.current !== epoch) {
      return null;
    }
    setDrawerLoading(false);

    if (response.ok && response.cart) {
      commitServerCart(response.cart);
      return response.cart;
    }
    if (!response.ok) {
      setDrawerError(response.error || "Không thể tải giỏ hàng.");
    }
    return null;
  }, [commitServerCart]);

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    void refreshCart();
  }, [refreshCart]);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const addItem = useCallback(
    async (variantId: string, quantity: number): Promise<CartActionResponse> => {
      const epoch = sessionEpochRef.current;
      const safeQty = clampCartQuantity(quantity);
      setPending("add", true);
      const response = await postCartIntent({
        intent: "add",
        variantId,
        quantity: safeQty,
      });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending("add", false);

      if (response.ok && response.cart) {
        commitServerCart(response.cart);
      } else if (response.ok && response.summary) {
        confirmedSummaryRef.current = response.summary;
        setSummary(response.summary);
      }
      return response;
    },
    [commitServerCart, setPending],
  );

  const updateItemQuantity = useCallback(
    (
      itemId: string,
      quantity: number,
      options?: { immediate?: boolean },
    ) => {
      const epoch = sessionEpochRef.current;
      const targetQty = clampCartQuantity(quantity);
      const current = detailRef.current;
      if (current) {
        const optimistic = applyOptimisticQuantity(current, itemId, targetQty);
        detailRef.current = optimistic;
        setDetail(optimistic);
        setSummary(cartSummaryFromDetail(optimistic));
      }

      debouncerRef.current.schedule(
        itemId,
        targetQty,
        async (committedQty, seq, signal) => {
          if (sessionEpochRef.current !== epoch) {
            return;
          }
          setPending(`qty:${itemId}`, true);
          const response = await postCartIntent(
            { intent: "update", itemId, quantity: committedQty },
            signal,
          );
          if (
            sessionEpochRef.current !== epoch ||
            !debouncerRef.current.isLatest(itemId, seq)
          ) {
            return;
          }
          setPending(`qty:${itemId}`, false);

          if (response.ok && response.cart) {
            commitServerCart(response.cart);
            return;
          }
          if (!response.ok && response.status === 0 && !response.error) {
            return;
          }

          if (!response.ok && response.cart) {
            commitServerCart(response.cart);
          } else if (confirmedDetailRef.current) {
            const availableStock = !response.ok
              ? parseAvailableStockFromDetail(response.detailMessage)
              : null;
            const snapshot =
              availableStock !== null
                ? {
                    ...confirmedDetailRef.current,
                    items: confirmedDetailRef.current.items.map((item) =>
                      item.item_id === itemId
                        ? { ...item, available_stock: availableStock }
                        : item,
                    ),
                  }
                : confirmedDetailRef.current;
            commitServerCart(snapshot);
          } else {
            setSummary(confirmedSummaryRef.current);
          }

          if (!response.ok && response.error) {
            const availableStock = parseAvailableStockFromDetail(
              response.detailMessage,
            );
            const message =
              response.status === 409 && availableStock !== null
                ? `Chỉ còn ${availableStock} sản phẩm trong kho.`
                : response.error;
            pushToast("error", message);
          }
        },
        options?.immediate ?? false,
      );
    },
    [commitServerCart, pushToast, setPending],
  );

  const removeItem = useCallback(
    async (itemId: string): Promise<CartActionResponse> => {
      const epoch = sessionEpochRef.current;
      debouncerRef.current.cancel(itemId);
      setPending(`remove:${itemId}`, true);
      const response = await postCartIntent({ intent: "remove", itemId });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending(`remove:${itemId}`, false);

      if (response.ok && response.cart) {
        commitServerCart(response.cart);
      } else if (!response.ok && response.error) {
        pushToast("error", response.error);
      }
      return response;
    },
    [commitServerCart, pushToast, setPending],
  );

  const clearAll = useCallback(async (): Promise<CartActionResponse> => {
    const epoch = sessionEpochRef.current;
    debouncerRef.current.cancelAll();
    setPending("clear", true);
    const response = await postCartIntent({ intent: "clear" });
    if (sessionEpochRef.current !== epoch) {
      return { ok: false, status: 0, error: "" };
    }
    setPending("clear", false);

    if (response.ok) {
      commitServerCart(response.cart ?? EMPTY_CART_DETAIL);
    } else if (response.error) {
      pushToast("error", response.error);
    }
    return response;
  }, [commitServerCart, pushToast, setPending]);

  const applyPromotion = useCallback(
    async (code: string): Promise<CartActionResponse> => {
      const epoch = sessionEpochRef.current;
      setPending("promo", true);
      const response = await postCartIntent({
        intent: "apply-promotion",
        code: code.trim(),
      });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending("promo", false);

      if (response.ok && response.cart) {
        commitServerCart(response.cart);
      }
      return response;
    },
    [commitServerCart, setPending],
  );

  const removePromotion = useCallback(async (): Promise<CartActionResponse> => {
    const epoch = sessionEpochRef.current;
    setPending("promo", true);
    const response = await postCartIntent({ intent: "remove-promotion" });
    if (sessionEpochRef.current !== epoch) {
      return { ok: false, status: 0, error: "" };
    }
    setPending("promo", false);

    if (response.ok && response.cart) {
      commitServerCart(response.cart);
    } else if (!response.ok && response.error) {
      pushToast("error", response.error);
    }
    return response;
  }, [commitServerCart, pushToast, setPending]);

  const saveForLater = useCallback(
    async (itemId: string): Promise<CartActionResponse> => {
      if (!isAuthenticated) {
        return {
          ok: false,
          status: 401,
          error: "Bạn cần đăng nhập để lưu sản phẩm mua sau.",
          requiresAuth: true,
          redirectTo: "/login?redirectTo=%2Fcart",
        };
      }
      const epoch = sessionEpochRef.current;
      debouncerRef.current.cancel(itemId);
      setPending(`save:${itemId}`, true);
      const response = await postCartIntent({
        intent: "save-for-later",
        itemId,
      });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending(`save:${itemId}`, false);

      if (response.ok && response.cart) {
        commitServerCart(response.cart);
        if (response.savedItem) {
          const savedItem = response.savedItem;
          setSavedItems((current) => {
            const existing = current ?? [];
            const filtered = existing.filter(
              (entry) => entry.product_id !== savedItem.product_id,
            );
            return [savedItem, ...filtered];
          });
        }
        pushToast("success", "Đã lưu sản phẩm để mua sau.");
      } else if (!response.ok && !response.requiresAuth && response.error) {
        pushToast("error", response.error);
      }
      return response;
    },
    [commitServerCart, isAuthenticated, pushToast, setPending],
  );

  const saveProduct = useCallback(
    async (
      productId: string,
      variantId?: string | null,
      redirectTo?: string,
    ): Promise<CartActionResponse> => {
      const target =
        redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : "/products";
      if (!isAuthenticated) {
        return {
          ok: false,
          status: 401,
          error: "Đăng nhập để lưu sản phẩm yêu thích.",
          requiresAuth: true,
          redirectTo: `/login?redirectTo=${encodeURIComponent(target)}`,
        };
      }
      const epoch = sessionEpochRef.current;
      setPending(`wish:${productId}`, true);
      const response = await postCartIntent({
        intent: "save-product",
        productId,
        variantId: variantId ?? undefined,
        redirectTo: target,
      });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending(`wish:${productId}`, false);

      if (response.ok && response.savedItem) {
        const savedItem = response.savedItem;
        setSavedItems((current) => {
          const existing = current ?? [];
          const filtered = existing.filter(
            (entry) => entry.product_id !== savedItem.product_id,
          );
          return [savedItem, ...filtered];
        });
      }
      return response;
    },
    [isAuthenticated, setPending],
  );

  const isProductSaved = useCallback(
    (productId: string): boolean => {
      if (!savedItems) return false;
      return savedItems.some((item) => item.product_id === productId);
    },
    [savedItems],
  );

  const moveSavedToCart = useCallback(
    async (
      productId: string,
      variantId?: string | null,
    ): Promise<CartActionResponse> => {
      const epoch = sessionEpochRef.current;
      setPending(`move:${productId}`, true);
      const response = await postCartIntent({
        intent: "move-to-cart",
        productId,
        variantId: variantId ?? undefined,
      });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending(`move:${productId}`, false);

      if (response.ok && response.cart) {
        commitServerCart(response.cart);
        if (response.savedItems) {
          setSavedItems(response.savedItems);
        } else {
          setSavedItems((current) =>
            current ? current.filter((item) => item.product_id !== productId) : null,
          );
        }
        pushToast("success", "Đã chuyển sản phẩm vào giỏ hàng.");
      } else if (!response.ok && response.error) {
        pushToast("error", response.error);
      }
      return response;
    },
    [commitServerCart, pushToast, setPending],
  );

  const removeSavedItem = useCallback(
    async (productId: string): Promise<CartActionResponse> => {
      const epoch = sessionEpochRef.current;
      setPending(`remove-saved:${productId}`, true);
      const response = await postCartIntent({
        intent: "remove-saved",
        productId,
      });
      if (sessionEpochRef.current !== epoch) {
        return { ok: false, status: 0, error: "" };
      }
      setPending(`remove-saved:${productId}`, false);

      if (response.ok) {
        setSavedItems((current) =>
          current ? current.filter((item) => item.product_id !== productId) : null,
        );
      } else if (response.error) {
        pushToast("error", response.error);
      }
      return response;
    },
    [pushToast, setPending],
  );

  const notifyCheckoutComingSoon = useCallback(() => {
    pushToast("info", CHECKOUT_COMING_SOON_MESSAGE);
  }, [pushToast]);

  const value = useMemo<CartContextValue>(
    () => ({
      summary,
      detail,
      savedItems,
      isAuthenticated,
      drawerOpen,
      drawerLoading,
      drawerError,
      pendingKeys,
      openDrawer,
      closeDrawer,
      refreshCart,
      hydrateDetail,
      hydrateSavedItems,
      addItem,
      updateItemQuantity,
      removeItem,
      clearAll,
      applyPromotion,
      removePromotion,
      saveForLater,
      saveProduct,
      isProductSaved,
      moveSavedToCart,
      removeSavedItem,
      notifyCheckoutComingSoon,
    }),
    [
      summary,
      detail,
      savedItems,
      isAuthenticated,
      drawerOpen,
      drawerLoading,
      drawerError,
      pendingKeys,
      openDrawer,
      closeDrawer,
      refreshCart,
      hydrateDetail,
      hydrateSavedItems,
      addItem,
      updateItemQuantity,
      removeItem,
      clearAll,
      applyPromotion,
      removePromotion,
      saveForLater,
      saveProduct,
      isProductSaved,
      moveSavedToCart,
      removeSavedItem,
      notifyCheckoutComingSoon,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useOptionalCart(): CartContextValue | null {
  return useContext(CartContext);
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
