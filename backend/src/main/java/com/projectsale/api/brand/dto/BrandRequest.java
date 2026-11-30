package com.projectsale.api.brand.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class BrandRequest {

  public static final String LOGO_URL_PATTERN = "^\\s*((https?://|/)\\S*)?\\s*$";

  private BrandRequest() {
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record SaveBrand(
      @NotBlank(message = "Tên thương hiệu không được để trống")
      @Size(max = 120, message = "Tên thương hiệu tối đa 120 ký tự")
      String name,

      @JsonProperty("logo_url")
      @Size(max = 255, message = "Đường dẫn logo tối đa 255 ký tự")
      @Pattern(
          regexp = LOGO_URL_PATTERN,
          message = "Đường dẫn logo phải bắt đầu bằng http://, https:// hoặc / và không chứa khoảng trắng")
      String logoUrl,

      @Size(max = 5000, message = "Mô tả thương hiệu tối đa 5000 ký tự")
      String info,

      @JsonProperty("meta_title")
      @Size(max = 160, message = "Meta title tối đa 160 ký tự")
      String metaTitle,

      @JsonProperty("meta_description")
      @Size(max = 255, message = "Meta description tối đa 255 ký tự")
      String metaDescription,

      StatusEnum status) {
  }
}
