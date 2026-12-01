package com.projectsale.api.product.mapper;

import com.projectsale.api.product.dto.ProductResponse;
import com.projectsale.entity.Brand;
import com.projectsale.entity.Category;
import com.projectsale.entity.Product;
import com.projectsale.entity.ProductImage;
import com.projectsale.entity.ProductVariant;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class ProductMapper {

  private static final BigDecimal ZERO_RATING = BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP);

  public ProductResponse.Item toItem(
      Product product,
      long variantCount,
      long totalStock,
      boolean admin) {
    Brand brand = product.getBrand();
    Category category = product.getCategory();
    return new ProductResponse.Item(
        product.getPublicId(),
        product.getSlug(),
        product.getName(),
        product.getThumbnailUrl(),
        toPriceLong(product.getMinPrice()),
        product.getGender(),
        product.isHasLens(),
        product.getWarrantyMonths() == null ? 0 : product.getWarrantyMonths(),
        product.getRatingAvg() == null ? ZERO_RATING : product.getRatingAvg(),
        product.getReviewCount(),
        totalStock > 0,
        variantCount,
        admin ? totalStock : null,
        product.getStatus(),
        new ProductResponse.BrandSummary(brand.getPublicId(), brand.getName(), brand.getSlug()),
        new ProductResponse.CategorySummary(
            category.getPublicId(), category.getName(), category.getSlug()),
        product.getCreatedAt(),
        product.getUpdatedAt());
  }

  public ProductResponse.CategoryCrumb toCategoryCrumb(Category category) {
    return new ProductResponse.CategoryCrumb(
        category.getPublicId(),
        category.getName(),
        category.getSlug());
  }

  public ProductResponse.Detail toDetail(
      Product product,
      List<ProductResponse.CategoryCrumb> breadcrumb,
      List<String> faceTags,
      List<ProductImage> images,
      List<ProductVariant> variants,
      boolean admin) {
    Brand brand = product.getBrand();
    Category category = product.getCategory();
    List<ProductImage> safeImages = images == null ? List.of() : images;
    List<ProductVariant> safeVariants = variants == null ? List.of() : variants;
    List<ProductResponse.ImageItem> imageItems = safeImages.stream()
        .map(image -> new ProductResponse.ImageItem(
            image.getPublicId(),
            image.getUrl(),
            image.getAlt(),
            image.getSortOrder()))
        .toList();
    List<ProductResponse.VariantItem> variantItems = safeVariants.stream()
        .map(variant -> new ProductResponse.VariantItem(
            variant.getPublicId(),
            variant.getSku(),
            variant.getColor(),
            variant.getSize(),
            variant.getMaterial(),
            variant.getLensOption(),
            toPriceLong(variant.getPrice()),
            variant.getStockQty() > 0,
            admin ? variant.getStockQty() : null))
        .toList();

    return new ProductResponse.Detail(
        product.getPublicId(),
        product.getSlug(),
        product.getName(),
        product.getDescription(),
        toPriceLong(product.getMinPrice()),
        product.getGender(),
        product.isHasLens(),
        product.getWarrantyMonths() == null ? 0 : product.getWarrantyMonths(),
        product.getRatingAvg() == null ? ZERO_RATING : product.getRatingAvg(),
        product.getReviewCount(),
        product.getThumbnailUrl(),
        faceTags == null ? List.of() : List.copyOf(faceTags),
        product.getMetaTitle(),
        product.getMetaDescription(),
        product.getOgImage(),
        product.getStatus(),
        new ProductResponse.BrandSummary(brand.getPublicId(), brand.getName(), brand.getSlug()),
        new ProductResponse.CategoryDetail(
            category.getPublicId(),
            category.getName(),
            category.getSlug(),
            breadcrumb == null ? List.of() : List.copyOf(breadcrumb)),
        extractOptions(safeVariants),
        imageItems,
        variantItems,
        product.getCreatedAt(),
        product.getUpdatedAt());
  }

  private static ProductResponse.Options extractOptions(List<ProductVariant> variants) {
    Set<String> colors = new LinkedHashSet<>();
    Set<String> sizes = new LinkedHashSet<>();
    Set<String> materials = new LinkedHashSet<>();
    Set<String> lensOptions = new LinkedHashSet<>();
    for (ProductVariant variant : variants) {
      addIfPresent(colors, variant.getColor());
      addIfPresent(sizes, variant.getSize());
      addIfPresent(materials, variant.getMaterial());
      addIfPresent(lensOptions, variant.getLensOption());
    }
    return new ProductResponse.Options(
        List.copyOf(colors),
        List.copyOf(sizes),
        List.copyOf(materials),
        List.copyOf(lensOptions));
  }

  private static void addIfPresent(Set<String> target, String value) {
    if (value != null && !value.isBlank()) {
      target.add(value.trim());
    }
  }

  private static long toPriceLong(BigDecimal value) {
    return value == null ? 0L : value.longValue();
  }
}
