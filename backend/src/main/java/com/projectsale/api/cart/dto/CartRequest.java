package com.projectsale.api.cart.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class CartRequest {

  private CartRequest() {
  }

  public record AddItem(
      @JsonProperty("variant_id") @NotNull UUID variantId,
      Integer quantity) {
  }

  public record UpdateItem(
      Integer quantity) {
  }

  public record ApplyPromotion(
      @NotBlank @Size(max = 40) String code) {
  }

  public record MoveToCart(
      @JsonProperty("variant_id") UUID variantId,
      Integer quantity) {
  }

  public record MergeCart(
      @JsonProperty("cart_token") String cartToken) {
  }

  public record SaveProduct(
      @JsonProperty("product_id") @NotNull UUID productId,
      @JsonProperty("variant_id") UUID variantId) {
  }
}
