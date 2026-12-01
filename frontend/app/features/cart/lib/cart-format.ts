import { formatProductSize } from "~/features/product/lib/product-format";

const vndNumberFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

export const MIN_CART_QUANTITY = 1;
export const MAX_CART_QUANTITY = 99;
export const UNAVAILABLE_PRODUCT_FALLBACK_NAME = "Sản phẩm không còn tồn tại";

export function formatCartPrice(dong: number): string {
  const safeValue = Number.isFinite(dong) ? Math.round(dong) : 0;
  return `${vndNumberFormatter.format(safeValue)} ₫`;
}

export function formatCartDiscount(dong: number): string {
  const safeValue = Number.isFinite(dong) ? Math.abs(Math.round(dong)) : 0;
  return `−${vndNumberFormatter.format(safeValue)} ₫`;
}

export function normalizeCartSize(size: string | null | undefined): string {
  if (!size) return "";
  return formatProductSize(size.trim());
}

export function formatVariantLabel(input: {
  variant_label?: string | null;
  color?: string | null;
  size?: string | null;
  lens_option?: string | null;
}): string {
  const prebuilt = input.variant_label?.trim();
  if (prebuilt) {
    return formatProductSize(prebuilt);
  }
  return [
    input.color?.trim() ?? "",
    normalizeCartSize(input.size),
    input.lens_option?.trim() ?? "",
  ]
    .filter(Boolean)
    .join(" / ");
}

export function clampCartQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return MIN_CART_QUANTITY;
  return Math.min(
    MAX_CART_QUANTITY,
    Math.max(MIN_CART_QUANTITY, Math.trunc(quantity)),
  );
}

const AVAILABLE_STOCK_PATTERN = /available_stock=(\d+)/i;

export function parseAvailableStockFromDetail(
  detailMessage?: string | null,
): number | null {
  if (!detailMessage) return null;
  const match = AVAILABLE_STOCK_PATTERN.exec(detailMessage);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

export function isValidCartImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  );
}
