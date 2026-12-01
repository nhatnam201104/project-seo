package com.projectsale.api.product.repository;

import com.projectsale.entity.Product;
import com.projectsale.enums.StatusEnum;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository
    extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

  @Override
  @EntityGraph(attributePaths = {"brand", "category"})
  Page<Product> findAll(Specification<Product> spec, Pageable pageable);

  @EntityGraph(attributePaths = {"brand", "category"})
  Optional<Product> findByPublicIdAndDeletedAtIsNull(UUID publicId);

  @EntityGraph(attributePaths = {"brand", "category"})
  Optional<Product> findBySlugAndDeletedAtIsNull(String slug);

  boolean existsBySlug(String slug);

  interface BrandProductCount {
    Long getBrandId();

    long getProductCount();
  }

  long countByBrandIdAndDeletedAtIsNull(Long brandId);

  long countByBrandIdAndStatusAndDeletedAtIsNull(Long brandId, StatusEnum status);

  @Query("""
      select p.brand.id as brandId, count(p.id) as productCount
      from Product p
      where p.brand.id in :brandIds and p.deletedAt is null
      group by p.brand.id
      """)
  List<BrandProductCount> countActiveAndInactiveByBrandIds(
      @Param("brandIds") Collection<Long> brandIds);

  @Query("""
      select p.brand.id as brandId, count(p.id) as productCount
      from Product p
      where p.brand.id in :brandIds and p.status = :status and p.deletedAt is null
      group by p.brand.id
      """)
  List<BrandProductCount> countByBrandIdsAndStatus(
      @Param("brandIds") Collection<Long> brandIds, @Param("status") StatusEnum status);

  interface CategoryProductCount {
    Long getCategoryId();

    long getProductCount();
  }

  long countByCategoryIdAndDeletedAtIsNull(Long categoryId);

  long countByCategoryIdAndStatusAndDeletedAtIsNull(Long categoryId, StatusEnum status);

  @Query("""
      select p.category.id as categoryId, count(p.id) as productCount
      from Product p
      where p.category.id in :categoryIds and p.deletedAt is null
      group by p.category.id
      """)
  List<CategoryProductCount> countActiveAndInactiveByCategoryIds(
      @Param("categoryIds") Collection<Long> categoryIds);

  @Query("""
      select p.category.id as categoryId, count(p.id) as productCount
      from Product p
      where p.category.id in :categoryIds and p.status = :status and p.deletedAt is null
      group by p.category.id
      """)
  List<CategoryProductCount> countByCategoryIdsAndStatus(
      @Param("categoryIds") Collection<Long> categoryIds, @Param("status") StatusEnum status);
}
