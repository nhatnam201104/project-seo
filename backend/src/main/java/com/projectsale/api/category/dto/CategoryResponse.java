package com.projectsale.api.category.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CategoryResponse {

  private CategoryResponse() {
  }

  public record Item(
      UUID id,
      String name,
      String slug,
      @JsonProperty("parent_id") UUID parentId,
      String path,
      int depth,
      @JsonProperty("image_url") String imageUrl,
      @JsonProperty("meta_title") String metaTitle,
      @JsonProperty("meta_description") String metaDescription,
      StatusEnum status,
      @JsonProperty("product_count") long productCount,
      @JsonProperty("created_at") Instant createdAt,
      @JsonProperty("updated_at") Instant updatedAt) {
  }

  public record TreeNode(
      UUID id,
      String name,
      String slug,
      @JsonProperty("parent_id") UUID parentId,
      String path,
      int depth,
      @JsonProperty("image_url") String imageUrl,
      @JsonProperty("meta_title") String metaTitle,
      @JsonProperty("meta_description") String metaDescription,
      StatusEnum status,
      @JsonProperty("product_count") long productCount,
      @JsonProperty("created_at") Instant createdAt,
      @JsonProperty("updated_at") Instant updatedAt,
      List<TreeNode> children) {
  }

  public record Crumb(
      UUID id,
      String name,
      String slug) {
  }

  public record Detail(
      UUID id,
      String name,
      String slug,
      @JsonProperty("parent_id") UUID parentId,
      String path,
      int depth,
      @JsonProperty("image_url") String imageUrl,
      @JsonProperty("meta_title") String metaTitle,
      @JsonProperty("meta_description") String metaDescription,
      StatusEnum status,
      @JsonProperty("product_count") long productCount,
      @JsonProperty("created_at") Instant createdAt,
      @JsonProperty("updated_at") Instant updatedAt,
      List<Crumb> breadcrumb,
      List<Item> children) {
  }
}
