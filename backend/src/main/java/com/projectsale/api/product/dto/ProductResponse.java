package com.projectsale.api.product.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ProductResponse {

  private ProductResponse() {
  }

  public record BrandSummary(
      UUID id,
      String name,
      String slug) {
  }

  public record CategoryCrumb(
      UUID id,
      String name,
      String slug) {
  }

  public record CategorySummary(
      UUID id,
      String name,
      String slug) {
  }

  public record CategoryDetail(
      UUID id,
      String name,
      String slug,
      List<CategoryCrumb> breadcrumb) {
  }

  public record Options(
      List<String> color,
      List<String> size,
      List<String> material,
      @JsonProperty("lens_option") List<String> lensOption) {
  }

  public record ImageItem(
      UUID id,
      String url,
      String alt,
      @JsonProperty("sort_order") int sortOrder) {
  }

  public record VariantItem(
      UUID id,
      String sku,
      String color,
      String size,
      String material,
      @JsonProperty("lens_option") String lensOption,
      long price,
      @JsonProperty("in_stock") boolean inStock,
      @JsonProperty("stock_qty") @JsonInclude(JsonInclude.Include.NON_NULL) Integer stockQty) {
  }

  public record Item(
      UUID id,
      String slug,
      String name,
      @JsonProperty("thumbnail_url") String thumbnailUrl,
      @JsonProperty("min_price") long minPrice,
      String gender,
      @JsonProperty("has_lens") boolean hasLens,
      @JsonProperty("warranty_months") int warrantyMonths,
      @JsonProperty("rating_avg") BigDecimal ratingAvg,
      @JsonProperty("review_count") int reviewCount,
      @JsonProperty("in_stock") boolean inStock,
      @JsonProperty("variant_count") long variantCount,
      @JsonProperty("total_stock") @JsonInclude(JsonInclude.Include.NON_NULL) Long totalStock,
      StatusEnum status,
      BrandSummary brand,
      CategorySummary category,
      @JsonProperty("created_at") Instant createdAt,
      @JsonProperty("updated_at") Instant updatedAt) {
  }

  public record Detail(
      UUID id,
      String slug,
      String name,
      String description,
      @JsonProperty("min_price") long minPrice,
      String gender,
      @JsonProperty("has_lens") boolean hasLens,
      @JsonProperty("warranty_months") int warrantyMonths,
      @JsonProperty("rating_avg") BigDecimal ratingAvg,
      @JsonProperty("review_count") int reviewCount,
      @JsonProperty("thumbnail_url") String thumbnailUrl,
      @JsonProperty("face_tags") List<String> faceTags,
      @JsonProperty("meta_title") String metaTitle,
      @JsonProperty("meta_description") String metaDescription,
      @JsonProperty("og_image") String ogImage,
      StatusEnum status,
      BrandSummary brand,
      CategoryDetail category,
      Options options,
      List<ImageItem> images,
      List<VariantItem> variants,
      @JsonProperty("created_at") Instant createdAt,
      @JsonProperty("updated_at") Instant updatedAt) {
  }
}
