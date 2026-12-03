package com.projectsale.api.brand.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class BrandResponse {

  private BrandResponse() {
  }

  public record CategoryLine(
      String slug,
      String name) {
  }

  public record PreviewProduct(
      UUID id,
      String slug,
      String name,
      @JsonProperty("primary_image_url") String primaryImageUrl,
      @JsonProperty("min_price") long minPrice,
      @JsonProperty("in_stock") boolean inStock) {
  }

  public record Item(
      UUID id,
      String name,
      String slug,
      @JsonProperty("logo_url") String logoUrl,
      String info,
      @JsonProperty("meta_title") String metaTitle,
      @JsonProperty("meta_description") String metaDescription,
      StatusEnum status,
      @JsonProperty("product_count") long productCount,
      @JsonProperty("created_at") Instant createdAt,
      @JsonProperty("updated_at") Instant updatedAt,
      @JsonProperty("category_lines") @JsonInclude(JsonInclude.Include.NON_NULL) List<CategoryLine> categoryLines,
      @JsonProperty("preview_products") @JsonInclude(JsonInclude.Include.NON_NULL) List<PreviewProduct> previewProducts) {

    public Item(
        UUID id,
        String name,
        String slug,
        String logoUrl,
        String info,
        String metaTitle,
        String metaDescription,
        StatusEnum status,
        long productCount,
        Instant createdAt,
        Instant updatedAt) {
      this(
          id,
          name,
          slug,
          logoUrl,
          info,
          metaTitle,
          metaDescription,
          status,
          productCount,
          createdAt,
          updatedAt,
          null,
          null);
    }
  }
}
