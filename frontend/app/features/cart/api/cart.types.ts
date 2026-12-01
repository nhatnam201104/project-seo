export type CartItemIssue = "EXCEEDS_STOCK" | "OUT_OF_STOCK" | "UNAVAILABLE";

export type SavedItemStatus = "AVAILABLE" | "OUT_OF_STOCK" | "UNAVAILABLE";

export type PromotionType = "PERCENT" | "AMOUNT";

export type CartSummary = {
  cart_token: string | null;
  item_count: number;
  total_quantity: number;
  estimated_total: number;
  has_issues: boolean;
  can_checkout: boolean;
};

export type CartItem = {
  item_id: string;
  product_id: string | null;
  product_slug: string | null;
  product_name: string | null;
  brand_name: string | null;
  thumbnail_url: string | null;
  variant_id: string;
  sku: string | null;
  color: string | null;
  size: string | null;
  material: string | null;
  lens_option: string | null;
  variant_label: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  available_stock: number;
  issue: CartItemIssue | null;
  issue_message: string | null;
};

export type AppliedPromotion = {
  code: string;
  name: string;
  type: PromotionType;
  value: number;
  min_value: number | null;
  discount_amount: number;
};

export type CartDetail = {
  id: string | null;
  cart_token: string | null;
  currency: string;
  items: CartItem[];
  item_count: number;
  total_quantity: number;
  subtotal: number;
  discount_amount: number;
  estimated_total: number;
  applied_promotion: AppliedPromotion | null;
  promotion_notice: string | null;
  has_issues: boolean;
  can_checkout: boolean;
  updated_at: string | null;
};

export type SavedItem = {
  id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  brand_name: string | null;
  thumbnail_url: string | null;
  variant_id: string | null;
  sku: string | null;
  color: string | null;
  size: string | null;
  lens_option: string | null;
  variant_label: string;
  unit_price: number;
  in_stock: boolean;
  available_stock: number;
  status: SavedItemStatus;
  saved_at: string | null;
};

export type SaveForLaterResult = {
  cart: CartDetail;
  saved_item: SavedItem;
};

export type MoveToCartResult = {
  cart: CartDetail;
  saved_items: SavedItem[];
};

export type MergeCartResult = {
  cart: CartDetail;
  merged_items_count: number;
  adjusted_items_count: number;
  skipped_items_count: number;
};

export type CartActionSuccess = {
  ok: true;
  cart?: CartDetail;
  summary?: CartSummary;
  savedItem?: SavedItem;
  savedItems?: SavedItem[];
};

export type CartActionFailure = {
  ok: false;
  error: string;
  status: number;
  detailMessage?: string;
  requiresAuth?: boolean;
  redirectTo?: string;
  cart?: CartDetail;
  summary?: CartSummary;
};

export type CartActionResponse = CartActionSuccess | CartActionFailure;

export const EMPTY_CART_SUMMARY: CartSummary = {
  cart_token: null,
  item_count: 0,
  total_quantity: 0,
  estimated_total: 0,
  has_issues: false,
  can_checkout: false,
};

export const EMPTY_CART_DETAIL: CartDetail = {
  id: null,
  cart_token: null,
  currency: "VND",
  items: [],
  item_count: 0,
  total_quantity: 0,
  subtotal: 0,
  discount_amount: 0,
  estimated_total: 0,
  applied_promotion: null,
  promotion_notice: null,
  has_issues: false,
  can_checkout: false,
  updated_at: null,
};

export function cartSummaryFromDetail(detail: CartDetail): CartSummary {
  return {
    cart_token: detail.cart_token,
    item_count: detail.item_count,
    total_quantity: detail.total_quantity,
    estimated_total: detail.estimated_total,
    has_issues: detail.has_issues,
    can_checkout: detail.can_checkout,
  };
}
