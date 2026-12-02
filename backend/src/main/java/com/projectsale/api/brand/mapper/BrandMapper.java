package com.projectsale.api.brand.mapper;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.entity.Brand;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class BrandMapper {

  public BrandResponse.Item toItem(Brand brand, long productCount) {
    return toItem(brand, productCount, null, null);
  }

  public BrandResponse.Item toItem(
      Brand brand,
      long productCount,
      List<BrandResponse.CategoryLine> categoryLines,
      List<BrandResponse.PreviewProduct> previewProducts) {
    return new BrandResponse.Item(
        brand.getPublicId(),
        brand.getName(),
        brand.getSlug(),
        brand.getLogoUrl(),
        brand.getInfo(),
        brand.getMetaTitle(),
        brand.getMetaDescription(),
        brand.getStatus(),
        productCount,
        brand.getCreatedAt(),
        brand.getUpdatedAt(),
        categoryLines == null ? null : List.copyOf(categoryLines),
        previewProducts == null ? null : List.copyOf(previewProducts));
  }
}
