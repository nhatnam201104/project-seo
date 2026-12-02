package com.projectsale.api.brand.repository;

import com.projectsale.entity.Brand;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BrandRepository
    extends JpaRepository<Brand, Long>, JpaSpecificationExecutor<Brand> {

  Optional<Brand> findByPublicIdAndDeletedAtIsNull(UUID publicId);

  Optional<Brand> findBySlugAndDeletedAtIsNull(String slug);

  boolean existsBySlug(String slug);

  @Query(
      value = """
          SELECT b.*
          FROM brands b
          LEFT JOIN products p
            ON p.brand_id = b.id
            AND p.status = 'ACTIVE'
            AND p.deleted_at IS NULL
            AND p.category_id IN (:visibleCategoryIds)
          WHERE b.deleted_at IS NULL
            AND b.status = 'ACTIVE'
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
          GROUP BY b.id
          ORDER BY COUNT(p.id) DESC, b.name ASC, b.id ASC
          """,
      countQuery = """
          SELECT COUNT(b.id)
          FROM brands b
          WHERE b.deleted_at IS NULL
            AND b.status = 'ACTIVE'
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
          """,
      nativeQuery = true)
  Page<Brand> findPublicOrderByProductCountDesc(
      @Param("queryPattern") String queryPattern,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds,
      Pageable pageable);

  @Query(
      value = """
          SELECT b.*
          FROM brands b
          LEFT JOIN products p
            ON p.brand_id = b.id
            AND p.status = 'ACTIVE'
            AND p.deleted_at IS NULL
            AND p.category_id IN (:visibleCategoryIds)
          WHERE b.deleted_at IS NULL
            AND b.status = 'ACTIVE'
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
            AND EXISTS (
              SELECT 1
              FROM products pc
              WHERE pc.brand_id = b.id
                AND pc.status = 'ACTIVE'
                AND pc.deleted_at IS NULL
                AND pc.category_id IN (:matchedCategoryIds)
            )
          GROUP BY b.id
          ORDER BY COUNT(p.id) DESC, b.name ASC, b.id ASC
          """,
      countQuery = """
          SELECT COUNT(b.id)
          FROM brands b
          WHERE b.deleted_at IS NULL
            AND b.status = 'ACTIVE'
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
            AND EXISTS (
              SELECT 1
              FROM products pc
              WHERE pc.brand_id = b.id
                AND pc.status = 'ACTIVE'
                AND pc.deleted_at IS NULL
                AND pc.category_id IN (:matchedCategoryIds)
            )
          """,
      nativeQuery = true)
  Page<Brand> findPublicByCategoryOrderByProductCountDesc(
      @Param("queryPattern") String queryPattern,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds,
      @Param("matchedCategoryIds") Collection<Long> matchedCategoryIds,
      Pageable pageable);

  @Query(
      value = """
          SELECT b.*
          FROM brands b
          LEFT JOIN products p
            ON p.brand_id = b.id
            AND p.deleted_at IS NULL
          WHERE b.deleted_at IS NULL
            AND (:status IS NULL OR b.status = :status)
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
          GROUP BY b.id
          ORDER BY COUNT(p.id) DESC, b.name ASC, b.id ASC
          """,
      countQuery = """
          SELECT COUNT(b.id)
          FROM brands b
          WHERE b.deleted_at IS NULL
            AND (:status IS NULL OR b.status = :status)
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
          """,
      nativeQuery = true)
  Page<Brand> findAdminOrderByProductCountDesc(
      @Param("queryPattern") String queryPattern,
      @Param("status") String status,
      Pageable pageable);

  @Query(
      value = """
          SELECT b.*
          FROM brands b
          LEFT JOIN products p
            ON p.brand_id = b.id
            AND p.deleted_at IS NULL
          WHERE b.deleted_at IS NULL
            AND (:status IS NULL OR b.status = :status)
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
            AND EXISTS (
              SELECT 1
              FROM products pc
              WHERE pc.brand_id = b.id
                AND pc.deleted_at IS NULL
                AND pc.category_id IN (:matchedCategoryIds)
            )
          GROUP BY b.id
          ORDER BY COUNT(p.id) DESC, b.name ASC, b.id ASC
          """,
      countQuery = """
          SELECT COUNT(b.id)
          FROM brands b
          WHERE b.deleted_at IS NULL
            AND (:status IS NULL OR b.status = :status)
            AND (:queryPattern IS NULL
              OR LOWER(b.name) LIKE :queryPattern ESCAPE '\\\\'
              OR LOWER(b.slug) LIKE :queryPattern ESCAPE '\\\\')
            AND EXISTS (
              SELECT 1
              FROM products pc
              WHERE pc.brand_id = b.id
                AND pc.deleted_at IS NULL
                AND pc.category_id IN (:matchedCategoryIds)
            )
          """,
      nativeQuery = true)
  Page<Brand> findAdminByCategoryOrderByProductCountDesc(
      @Param("queryPattern") String queryPattern,
      @Param("status") String status,
      @Param("matchedCategoryIds") Collection<Long> matchedCategoryIds,
      Pageable pageable);
}
