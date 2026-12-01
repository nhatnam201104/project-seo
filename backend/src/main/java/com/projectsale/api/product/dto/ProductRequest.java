package com.projectsale.api.product.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.projectsale.enums.StatusEnum;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public final class ProductRequest {

  private static final String SAFE_URL_REGEX = "^(https?://|/)\\S*$";
  private static final String SKU_REGEX = "^[A-Za-z0-9._-]+$";

  private ProductRequest() {
  }

  public record ImageInput(
      @NotBlank(message = "Đường dẫn ảnh không được để trống")
      @Size(max = 255, message = "Đường dẫn ảnh tối đa 255 ký tự")
      @Pattern(
          regexp = SAFE_URL_REGEX,
          message = "Đường dẫn ảnh phải bắt đầu bằng http://, https:// hoặc / và không chứa khoảng trắng")
      String url,
      @Size(max = 160, message = "Mô tả ảnh tối đa 160 ký tự")
      String alt,
      @JsonProperty("sort_order")
      @Min(value = 0, message = "Thứ tự ảnh phải lớn hơn hoặc bằng 0")
      Integer sortOrder) {
  }

  public record VariantInput(
      UUID id,
      @NotBlank(message = "Mã SKU không được để trống")
      @Size(max = 64, message = "Mã SKU tối đa 64 ký tự")
      @Pattern(
          regexp = SKU_REGEX,
          message = "Mã SKU chỉ chấp nhận chữ cái, chữ số và ký tự . _ -")
      String sku,
      @Size(max = 60, message = "Màu sắc tối đa 60 ký tự")
      String color,
      @Size(max = 30, message = "Kích thước tối đa 30 ký tự")
      String size,
      @Size(max = 60, message = "Chất liệu tối đa 60 ký tự")
      String material,
      @JsonProperty("lens_option")
      @Size(max = 60, message = "Tùy chọn tròng tối đa 60 ký tự")
      String lensOption,
      @NotNull(message = "Giá biến thể không được để trống")
      @Min(value = 0, message = "Giá biến thể phải lớn hơn hoặc bằng 0")
      @Max(value = 9_999_999_999L, message = "Giá biến thể tối đa 9999999999")
      Long price,
      @JsonProperty("stock_qty")
      @NotNull(message = "Số lượng tồn kho không được để trống")
      @Min(value = 0, message = "Số lượng tồn kho phải lớn hơn hoặc bằng 0")
      @Max(value = 1_000_000, message = "Số lượng tồn kho tối đa 1000000")
      Integer stockQty) {
  }

  public record SaveProduct(
      @NotBlank(message = "Tên sản phẩm không được để trống")
      @Size(max = 200, message = "Tên sản phẩm tối đa 200 ký tự")
      String name,
      @JsonProperty("category_id")
      @NotNull(message = "Danh mục không được để trống")
      UUID categoryId,
      @JsonProperty("brand_id")
      @NotNull(message = "Thương hiệu không được để trống")
      UUID brandId,
      @Size(max = 10000, message = "Mô tả sản phẩm tối đa 10000 ký tự")
      String description,
      @JsonProperty("thumbnail_url")
      @Size(max = 255, message = "Ảnh đại diện tối đa 255 ký tự")
      String thumbnailUrl,
      @JsonProperty("warranty_months")
      @Min(value = 0, message = "Thời gian bảo hành tối thiểu 0 tháng")
      @Max(value = 120, message = "Thời gian bảo hành tối đa 120 tháng")
      Integer warrantyMonths,
      String gender,
      @JsonProperty("has_lens")
      Boolean hasLens,
      @JsonProperty("face_tags")
      @Size(max = 10, message = "Tối đa 10 thẻ dáng mặt")
      List<String> faceTags,
      @JsonProperty("meta_title")
      @Size(max = 160, message = "Meta title tối đa 160 ký tự")
      String metaTitle,
      @JsonProperty("meta_description")
      @Size(max = 255, message = "Meta description tối đa 255 ký tự")
      String metaDescription,
      @JsonProperty("og_image")
      @Size(max = 255, message = "OG image tối đa 255 ký tự")
      String ogImage,
      StatusEnum status,
      @Size(max = 20, message = "Tối đa 20 ảnh sản phẩm")
      List<@NotNull @Valid ImageInput> images,
      @NotEmpty(message = "Sản phẩm phải có ít nhất 1 biến thể")
      @Size(min = 1, max = 50, message = "Sản phẩm phải có từ 1 đến 50 biến thể")
      List<@NotNull @Valid VariantInput> variants) {
  }
}
