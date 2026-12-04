import { describe, expect, it } from "vitest";
import type { AppliedPromotion, CartDetail } from "~/features/cart/api/cart.types";
import { applyOptimisticQuantity } from "~/features/cart/lib/cart-optimistic";

function makeCart(appliedPromotion: AppliedPromotion, discountAmount: number): CartDetail {
  return {
    id: "cart-1",
    cart_token: null,
    currency: "VND",
    items: [
      {
        item_id: "item-1",
        product_id: "prod-1",
        product_slug: "gong-kinh-tron",
        product_name: "Gọng kính tròn",
        brand_name: "Atelier Mira",
        thumbnail_url: "/a.webp",
        variant_id: "var-1",
        sku: "SKU-1",
        color: "Đen",
        size: "48–20",
        material: "Acetate",
        lens_option: "Chỉ gọng",
        variant_label: "Đen / 48–20 / Chỉ gọng",
        quantity: 1,
        unit_price: 1000000,
        line_total: 1000000,
        available_stock: 10,
        issue: null,
        issue_message: null,
      },
    ],
    item_count: 1,
    total_quantity: 1,
    subtotal: 1000000,
    discount_amount: discountAmount,
    estimated_total: Math.max(0, 1000000 - discountAmount),
    applied_promotion: appliedPromotion,
    promotion_notice: null,
    has_issues: false,
    can_checkout: true,
    updated_at: "2026-12-01T10:00:00Z",
  };
}

describe("applyOptimisticQuantity with voucher max_discount and scope_type", () => {
  it("re-estimates discount capped by max_discount when scope_type is ALL", () => {
    const promoAll: AppliedPromotion = {
      code: "SALE10",
      name: "Giảm 10%",
      type: "PERCENT",
      value: 10,
      min_value: 500000,
      discount_amount: 100000,
      max_discount: 200000,
      scope_type: "ALL",
      eligible_subtotal: 1000000,
    };

    const increased = applyOptimisticQuantity(makeCart(promoAll, 100000), "item-1", 3);
    expect(increased.subtotal).toBe(3000000);
    expect(increased.discount_amount).toBe(200000);
    expect(increased.estimated_total).toBe(2800000);

    const belowMinCart = makeCart({ ...promoAll, min_value: 1500000 }, 100000);
    const decreasedBelowMin = applyOptimisticQuantity(belowMinCart, "item-1", 1);
    expect(decreasedBelowMin.discount_amount).toBe(0);
    expect(decreasedBelowMin.estimated_total).toBe(1000000);
  });

  it("preserves server discount_amount without recalculating when scope_type is not ALL", () => {
    const scopedPromo: AppliedPromotion = {
      code: "GONG15",
      name: "Giảm 15% gọng",
      type: "PERCENT",
      value: 15,
      min_value: 500000,
      discount_amount: 150000,
      max_discount: 300000,
      scope_type: "CATEGORY",
      eligible_subtotal: 1000000,
    };

    const next = applyOptimisticQuantity(makeCart(scopedPromo, 150000), "item-1", 4);
    expect(next.subtotal).toBe(4000000);
    expect(next.discount_amount).toBe(150000);
    expect(next.estimated_total).toBe(3850000);
  });
});
