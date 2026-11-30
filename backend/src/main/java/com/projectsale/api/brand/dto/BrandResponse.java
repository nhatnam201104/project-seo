package com.projectsale.api.brand.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.UUID;

public final class BrandResponse {

  private BrandResponse() {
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
      @JsonProperty("updated_at") Instant updatedAt) {
  }
}
