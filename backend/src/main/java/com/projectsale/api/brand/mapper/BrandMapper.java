package com.projectsale.api.brand.mapper;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.entity.Brand;
import org.springframework.stereotype.Component;

@Component
public class BrandMapper {

  public BrandResponse.Item toItem(Brand brand, long productCount) {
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
        brand.getUpdatedAt());
  }
}
