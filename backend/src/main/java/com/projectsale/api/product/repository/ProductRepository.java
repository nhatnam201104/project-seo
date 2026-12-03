package com.projectsale.api.product.repository;

import com.projectsale.entity.Product;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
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

  @Override
  @EntityGraph(attributePaths = {"brand", "category"})
  List<Product> findAll(Specification<Product> spec);

  @EntityGraph(attributePaths = {"brand", "category"})
  Optional<Product> findByPublicIdAndDeletedAtIsNull(UUID publicId);

  @EntityGraph(attributePaths = {"brand", "category"})
  Optional<Product> findBySlugAndDeletedAtIsNull(String slug);

  boolean existsBySlug(String slug);

  interface BrandProductCount {
    Long getBrandId();

    long getProductCount();
  }

  interface BrandCategoryRow {
    Long getBrandId();

    Long getCategoryId();
  }

  interface BrandPreviewProductRow {
    Long getBrandId();

    String getProductPublicId();

    String getSlug();

    String getName();

    String getPrimaryImageUrl();

    BigDecimal getMinPrice();

    Integer getInStock();
  }

  interface BrandFacetRow {
    String getPublicId();

    String getSlug();

    String getName();

    long getProductCount();
  }

  interface ValueFacetRow {
    String getFacetValue();

    long getFacetCount();
  }

  interface PriceAndStockSummary {
    Long getTotalCount();

    BigDecimal getMinPrice();

    BigDecimal getMaxPrice();

    Long getInStockCount();
  }

  interface ProductFaceTagRow {
    Long getProductId();

    String getFaceTag();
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

  @Query("""
      select count(p.id)
      from Product p
      where p.brand.id = :brandId
        and p.status = com.projectsale.enums.StatusEnum.ACTIVE
        and p.deletedAt is null
        and p.category.id in :visibleCategoryIds
      """)
  long countPublicProductsByBrandIdAndVisibleCategoryIds(
      @Param("brandId") Long brandId,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query("""
      select p.brand.id as brandId, count(p.id) as productCount
      from Product p
      where p.brand.id in :brandIds
        and p.status = com.projectsale.enums.StatusEnum.ACTIVE
        and p.deletedAt is null
        and p.category.id in :visibleCategoryIds
      group by p.brand.id
      """)
  List<BrandProductCount> countPublicProductsByBrandIdsAndVisibleCategoryIds(
      @Param("brandIds") Collection<Long> brandIds,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query("""
      select distinct p.brand.id as brandId, p.category.id as categoryId
      from Product p
      where p.brand.id in :brandIds
        and p.status = com.projectsale.enums.StatusEnum.ACTIVE
        and p.deletedAt is null
        and p.category.id in :visibleCategoryIds
      """)
  List<BrandCategoryRow> findPublicBrandCategoryPairs(
      @Param("brandIds") Collection<Long> brandIds,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT
        ranked.brand_id AS brandId,
        ranked.public_id AS productPublicId,
        ranked.slug AS slug,
        ranked.name AS name,
        COALESCE(
          NULLIF(TRIM(ranked.thumbnail_url), ''),
          (SELECT pi.url
           FROM product_images pi
           WHERE pi.product_id = ranked.id
           ORDER BY pi.sort_order ASC, pi.id ASC
           LIMIT 1)
        ) AS primaryImageUrl,
        COALESCE(
          ranked.min_price,
          (SELECT MIN(pv.price)
           FROM product_variants pv
           WHERE pv.product_id = ranked.id
             AND pv.deleted_at IS NULL),
          0
        ) AS minPrice,
        CASE WHEN EXISTS (
          SELECT 1
          FROM product_variants pv
          WHERE pv.product_id = ranked.id
            AND pv.deleted_at IS NULL
            AND pv.stock_qty > 0
        ) THEN 1 ELSE 0 END AS inStock
      FROM (
        SELECT
          p.id,
          p.brand_id,
          p.public_id,
          p.slug,
          p.name,
          p.thumbnail_url,
          p.min_price,
          ROW_NUMBER() OVER (
            PARTITION BY p.brand_id
            ORDER BY p.created_at DESC, p.id DESC
          ) AS rn
        FROM products p
        WHERE p.brand_id IN (:brandIds)
          AND p.status = 'ACTIVE'
          AND p.deleted_at IS NULL
          AND p.category_id IN (:visibleCategoryIds)
      ) ranked
      WHERE ranked.rn <= 3
      ORDER BY ranked.brand_id ASC, ranked.rn ASC
      """, nativeQuery = true)
  List<BrandPreviewProductRow> findPublicPreviewProductsByBrandIds(
      @Param("brandIds") Collection<Long> brandIds,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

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

  @Query("""
      select case when count(c.id) > 0 then true else false end
      from Category c
      where c.id <> :categoryId
        and :categoryPath like concat(c.path, '%')
        and (c.status <> com.projectsale.enums.StatusEnum.ACTIVE or c.deletedAt is not null)
      """)
  boolean hasHiddenCategoryAncestor(
      @Param("categoryId") Long categoryId, @Param("categoryPath") String categoryPath);

  @Query(value = """
      SELECT p.category_id AS categoryId, COUNT(p.id) AS productCount
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
      GROUP BY p.category_id
      """, nativeQuery = true)
  List<CategoryProductCount> countPublicProductsByVisibleCategoryIds(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT b.public_id AS publicId, b.slug AS slug, b.name AS name, COUNT(p.id) AS productCount
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
      GROUP BY b.id, b.public_id, b.slug, b.name
      HAVING COUNT(p.id) > 0
      ORDER BY b.name ASC
      """, nativeQuery = true)
  List<BrandFacetRow> findPublicBrandFacets(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT TRIM(pv.color) AS facetValue, COUNT(DISTINCT p.id) AS facetCount
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
        AND pv.deleted_at IS NULL
        AND pv.color IS NOT NULL
        AND TRIM(pv.color) <> ''
      GROUP BY TRIM(pv.color)
      ORDER BY facetCount DESC, facetValue ASC
      """, nativeQuery = true)
  List<ValueFacetRow> findPublicColorFacets(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT TRIM(pv.material) AS facetValue, COUNT(DISTINCT p.id) AS facetCount
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
        AND pv.deleted_at IS NULL
        AND pv.material IS NOT NULL
        AND TRIM(pv.material) <> ''
      GROUP BY TRIM(pv.material)
      ORDER BY facetCount DESC, facetValue ASC
      """, nativeQuery = true)
  List<ValueFacetRow> findPublicMaterialFacets(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT TRIM(pv.lens_option) AS facetValue, COUNT(DISTINCT p.id) AS facetCount
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
        AND pv.deleted_at IS NULL
        AND pv.lens_option IS NOT NULL
        AND TRIM(pv.lens_option) <> ''
      GROUP BY TRIM(pv.lens_option)
      ORDER BY facetCount DESC, facetValue ASC
      """, nativeQuery = true)
  List<ValueFacetRow> findPublicLensOptionFacets(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT TRIM(pft.face_tag) AS facetValue, COUNT(DISTINCT p.id) AS facetCount
      FROM product_face_tags pft
      JOIN products p ON p.id = pft.product_id
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
        AND TRIM(pft.face_tag) <> ''
      GROUP BY TRIM(pft.face_tag)
      ORDER BY facetCount DESC, facetValue ASC
      """, nativeQuery = true)
  List<ValueFacetRow> findPublicFaceTagFacets(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT UPPER(TRIM(p.gender)) AS facetValue, COUNT(p.id) AS facetCount
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
        AND UPPER(TRIM(p.gender)) IN ('UNISEX', 'MALE', 'FEMALE')
      GROUP BY UPPER(TRIM(p.gender))
      """, nativeQuery = true)
  List<ValueFacetRow> findPublicGenderFacets(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT
        COUNT(p.id) AS totalCount,
        COALESCE(MIN(p.min_price), 0) AS minPrice,
        COALESCE(MAX(p.min_price), 0) AS maxPrice,
        COALESCE(SUM(CASE WHEN EXISTS (
          SELECT 1
          FROM product_variants pv
          WHERE pv.product_id = p.id
            AND pv.deleted_at IS NULL
            AND pv.stock_qty > 0
        ) THEN 1 ELSE 0 END), 0) AS inStockCount
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      WHERE p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.status = 'ACTIVE'
        AND b.deleted_at IS NULL
        AND p.category_id IN (:visibleCategoryIds)
      """, nativeQuery = true)
  PriceAndStockSummary findPublicPriceAndStockSummary(
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds);

  @Query(value = """
      SELECT pft.product_id AS productId, pft.face_tag AS faceTag
      FROM product_face_tags pft
      WHERE pft.product_id IN (:productIds)
      """, nativeQuery = true)
  List<ProductFaceTagRow> findFaceTagsByProductIds(
      @Param("productIds") Collection<Long> productIds);
}
