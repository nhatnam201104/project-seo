package com.projectsale.api.cart.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.PromotionTypeEnum;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CartResponse {

  private CartResponse() {
  }

  public record CartSummary(
      @JsonProperty("cart_token") String cartToken,
      @JsonProperty("item_count") int itemCount,
      @JsonProperty("total_quantity") int totalQuantity,
      @JsonProperty("estimated_total") long estimatedTotal,
      @JsonProperty("has_issues") boolean hasIssues,
      @JsonProperty("can_checkout") boolean canCheckout) {
  }

  public record CartItemView(
      @JsonProperty("item_id") UUID itemId,
      @JsonProperty("product_id") UUID productId,
      @JsonProperty("product_slug") String productSlug,
      @JsonProperty("product_name") String productName,
      @JsonProperty("brand_name") String brandName,
      @JsonProperty("thumbnail_url") String thumbnailUrl,
      @JsonProperty("variant_id") UUID variantId,
      String sku,
      String color,
      String size,
      String material,
      @JsonProperty("lens_option") String lensOption,
      @JsonProperty("variant_label") String variantLabel,
      int quantity,
      @JsonProperty("unit_price") long unitPrice,
      @JsonProperty("line_total") long lineTotal,
      @JsonProperty("available_stock") int availableStock,
      CartItemIssue issue,
      @JsonProperty("issue_message") String issueMessage) {
  }

  public record AppliedPromotion(
      String code,
      String name,
      PromotionTypeEnum type,
      BigDecimal value,
      @JsonProperty("min_value") Long minValue,
      @JsonProperty("discount_amount") long discountAmount) {
  }

  public record CartDetail(
      UUID id,
      @JsonProperty("cart_token") String cartToken,
      String currency,
      List<CartItemView> items,
      @JsonProperty("item_count") int itemCount,
      @JsonProperty("total_quantity") int totalQuantity,
      long subtotal,
      @JsonProperty("discount_amount") long discountAmount,
      @JsonProperty("estimated_total") long estimatedTotal,
      @JsonProperty("applied_promotion") AppliedPromotion appliedPromotion,
      @JsonProperty("promotion_notice") String promotionNotice,
      @JsonProperty("has_issues") boolean hasIssues,
      @JsonProperty("can_checkout") boolean canCheckout,
      @JsonProperty("updated_at") Instant updatedAt) {
  }

  public record SavedItem(
      UUID id,
      @JsonProperty("product_id") UUID productId,
      @JsonProperty("product_slug") String productSlug,
      @JsonProperty("product_name") String productName,
      @JsonProperty("brand_name") String brandName,
      @JsonProperty("thumbnail_url") String thumbnailUrl,
      @JsonProperty("variant_id") UUID variantId,
      String sku,
      String color,
      String size,
      @JsonProperty("lens_option") String lensOption,
      @JsonProperty("variant_label") String variantLabel,
      @JsonProperty("unit_price") long unitPrice,
      @JsonProperty("in_stock") boolean inStock,
      @JsonProperty("available_stock") int availableStock,
      SavedItemStatus status,
      @JsonProperty("saved_at") Instant savedAt) {
  }

  public record SaveForLaterResult(
      CartDetail cart,
      @JsonProperty("saved_item") SavedItem savedItem) {
  }

  public record MoveToCartResult(
      CartDetail cart,
      @JsonProperty("saved_items") List<SavedItem> savedItems) {
  }

  public record MergeResult(
      CartDetail cart,
      @JsonProperty("merged_items_count") int mergedItemsCount,
      @JsonProperty("adjusted_items_count") int adjustedItemsCount,
      @JsonProperty("skipped_items_count") int skippedItemsCount) {
  }
}
