package com.projectsale.api.cart.redis;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public record GuestCartData(
    @JsonProperty("applied_promotion_code") String appliedPromotionCode,
    @JsonProperty("updated_at") Instant updatedAt,
    @JsonProperty("items") List<GuestCartItem> items) {

  public GuestCartData {
    items = items == null ? new ArrayList<>() : new ArrayList<>(items);
  }

  public record GuestCartItem(
      @JsonProperty("item_id") UUID itemId,
      @JsonProperty("variant_id") UUID variantId,
      int quantity,
      @JsonProperty("added_at") Instant addedAt) {
  }
}
