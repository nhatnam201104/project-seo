package com.projectsale.api.category.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class CategoryRequest {

  public static final String IMAGE_URL_PATTERN = "^\\s*((https?://|/)\\S*)?\\s*$";

  private CategoryRequest() {
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record SaveCategory(
      @NotBlank(message = "Tên danh mục không được để trống")
      @Size(max = 120, message = "Tên danh mục tối đa 120 ký tự")
      String name,

      @JsonProperty("parent_id")
      UUID parentId,

      @JsonProperty("image_url")
      @Size(max = 255, message = "URL ảnh phải bắt đầu bằng http://, https:// hoặc / và tối đa 255 ký tự")
      @Pattern(
          regexp = IMAGE_URL_PATTERN,
          message = "URL ảnh phải bắt đầu bằng http://, https:// hoặc / và tối đa 255 ký tự")
      String imageUrl,

      @JsonProperty("meta_title")
      @Size(max = 160, message = "Meta title tối đa 160 ký tự")
      String metaTitle,

      @JsonProperty("meta_description")
      @Size(max = 255, message = "Meta description tối đa 255 ký tự")
      String metaDescription,

      StatusEnum status) {
  }
}
