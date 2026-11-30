package com.projectsale.api.brand.repository;

import com.projectsale.entity.Brand;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface BrandRepository
    extends JpaRepository<Brand, Long>, JpaSpecificationExecutor<Brand> {

  Optional<Brand> findByPublicIdAndDeletedAtIsNull(UUID publicId);

  Optional<Brand> findBySlugAndDeletedAtIsNull(String slug);

  boolean existsBySlug(String slug);
}
