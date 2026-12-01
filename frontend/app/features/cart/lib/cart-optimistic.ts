import type { AppliedPromotion, CartDetail, CartItem } from "../api/cart.types";
import { clampCartQuantity } from "./cart-format";

export const QUANTITY_DEBOUNCE_MS = 300;

function estimateDiscount(
  subtotal: number,
  promotion: AppliedPromotion | null,
): number {
  if (!promotion || subtotal <= 0) return 0;
  if (promotion.min_value !== null && subtotal < promotion.min_value) return 0;
  if (promotion.type === "PERCENT") {
    return Math.min(subtotal, Math.round((subtotal * promotion.value) / 100));
  }
  return Math.min(subtotal, Math.max(0, Math.round(promotion.value)));
}

function updateItemOptimistically(
  item: CartItem,
  nextQuantity: number,
): CartItem {
  const quantity = clampCartQuantity(nextQuantity);
  const lineTotal = item.unit_price * quantity;
  let issue = item.issue;
  let issueMessage = item.issue_message;

  if (item.issue === "EXCEEDS_STOCK" && quantity <= item.available_stock) {
    issue = null;
    issueMessage = null;
  } else if (
    item.issue === null &&
    item.available_stock > 0 &&
    quantity > item.available_stock
  ) {
    issue = "EXCEEDS_STOCK";
    issueMessage = `Chỉ còn ${item.available_stock} sản phẩm trong kho.`;
  }

  return {
    ...item,
    quantity,
    line_total: lineTotal,
    issue,
    issue_message: issueMessage,
  };
}

export function applyOptimisticQuantity(
  cart: CartDetail,
  itemId: string,
  nextQuantity: number,
): CartDetail {
  const items = cart.items.map((item) =>
    item.item_id === itemId ? updateItemOptimistically(item, nextQuantity) : item,
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
  const discountAmount = estimateDiscount(subtotal, cart.applied_promotion);
  const estimatedTotal = Math.max(0, subtotal - discountAmount);
  const hasIssues = items.some((item) => item.issue !== null);
  const canCheckout = items.length > 0 && !hasIssues;

  return {
    ...cart,
    items,
    item_count: items.length,
    total_quantity: totalQuantity,
    subtotal,
    discount_amount: discountAmount,
    estimated_total: estimatedTotal,
    has_issues: hasIssues,
    can_checkout: canCheckout,
  };
}

type DebouncedEntry = {
  timer: ReturnType<typeof setTimeout> | null;
  seq: number;
  controller: AbortController | null;
};

export type QuantityDebouncer = {
  schedule: (
    itemId: string,
    quantity: number,
    commit: (
      quantity: number,
      seq: number,
      signal: AbortSignal,
    ) => Promise<void> | void,
    immediate?: boolean,
  ) => number;
  isLatest: (itemId: string, seq: number) => boolean;
  cancel: (itemId: string) => void;
  cancelAll: () => void;
};

export function createQuantityDebouncer(
  delayMs = QUANTITY_DEBOUNCE_MS,
): QuantityDebouncer {
  const entries = new Map<string, DebouncedEntry>();

  const cancel = (itemId: string) => {
    const existing = entries.get(itemId);
    if (!existing) return;
    if (existing.timer !== null) {
      clearTimeout(existing.timer);
      existing.timer = null;
    }
    if (existing.controller) {
      existing.controller.abort();
      existing.controller = null;
    }
  };

  const schedule: QuantityDebouncer["schedule"] = (
    itemId,
    quantity,
    commit,
    immediate = false,
  ) => {
    const prev = entries.get(itemId);
    if (prev?.timer !== null && prev?.timer !== undefined) {
      clearTimeout(prev.timer);
    }
    if (prev?.controller) {
      prev.controller.abort();
    }
    const nextSeq = (prev?.seq ?? 0) + 1;
    const entry: DebouncedEntry = {
      timer: null,
      seq: nextSeq,
      controller: null,
    };
    entries.set(itemId, entry);

    const run = () => {
      entry.timer = null;
      const controller = new AbortController();
      entry.controller = controller;
      void commit(quantity, nextSeq, controller.signal);
    };

    if (immediate || delayMs <= 0) {
      run();
    } else {
      entry.timer = setTimeout(run, delayMs);
    }

    return nextSeq;
  };

  const isLatest: QuantityDebouncer["isLatest"] = (itemId, seq) => {
    const current = entries.get(itemId);
    return current?.seq === seq;
  };

  const cancelAll = () => {
    for (const itemId of entries.keys()) {
      cancel(itemId);
    }
    entries.clear();
  };

  return {
    schedule,
    isLatest,
    cancel,
    cancelAll,
  };
}
