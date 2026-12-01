package com.projectsale.api.product.repository;

import com.projectsale.entity.ProductVariant;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

  interface ProductVariantSummary {
    Long getProductId();

    long getVariantCount();

    Long getTotalStock();
  }

  interface ExistingVariantSku {
    String getSku();

    String getPublicId();
  }

  interface VariantHydrationRow {
    Long getVariantId();

    String getVariantPublicId();

    Long getProductId();

    String getProductPublicId();

    String getProductSlug();

    String getProductName();

    String getBrandName();

    String getThumbnailUrl();

    String getSku();

    String getColor();

    String getSize();

    String getMaterial();

    String getLensOption();

    BigDecimal getPrice();

    Integer getStockQty();

    String getProductStatus();

    Integer getVariantDeleted();

    Integer getProductDeleted();
  }

  @Query("""
      select v.product.id as productId,
             count(v.id) as variantCount,
             coalesce(sum(v.stockQty), 0) as totalStock
      from ProductVariant v
      where v.product.id in :productIds
      group by v.product.id
      """)
  List<ProductVariantSummary> summarizeByProductIds(@Param("productIds") Collection<Long> productIds);

  List<ProductVariant> findAllByProductIdOrderByIdAsc(Long productId);

  List<ProductVariant> findAllByProductIdInAndDeletedAtIsNullOrderByProductIdAscIdAsc(
      Collection<Long> productIds);

  Optional<ProductVariant> findByPublicId(UUID publicId);

  @Query(value = """
      select sku as sku, public_id as publicId
      from product_variants
      where sku in (:skus)
      """, nativeQuery = true)
  List<ExistingVariantSku> findAllExistingSkus(@Param("skus") Collection<String> skus);

  @Query(value = """
      SELECT
        pv.id AS variantId,
        pv.public_id AS variantPublicId,
        p.id AS productId,
        p.public_id AS productPublicId,
        p.slug AS productSlug,
        p.name AS productName,
        b.name AS brandName,
        COALESCE(
          NULLIF(p.thumbnail_url, ''),
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1)
        ) AS thumbnailUrl,
        pv.sku AS sku,
        pv.color AS color,
        pv.size AS size,
        pv.material AS material,
        pv.lens_option AS lensOption,
        pv.price AS price,
        pv.stock_qty AS stockQty,
        p.status AS productStatus,
        CASE WHEN pv.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS variantDeleted,
        CASE WHEN p.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS productDeleted
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE pv.public_id = :publicId
      """, nativeQuery = true)
  Optional<VariantHydrationRow> findHydrationByPublicId(@Param("publicId") String publicId);

  @Query(value = """
      SELECT
        pv.id AS variantId,
        pv.public_id AS variantPublicId,
        p.id AS productId,
        p.public_id AS productPublicId,
        p.slug AS productSlug,
        p.name AS productName,
        b.name AS brandName,
        COALESCE(
          NULLIF(p.thumbnail_url, ''),
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1)
        ) AS thumbnailUrl,
        pv.sku AS sku,
        pv.color AS color,
        pv.size AS size,
        pv.material AS material,
        pv.lens_option AS lensOption,
        pv.price AS price,
        pv.stock_qty AS stockQty,
        p.status AS productStatus,
        CASE WHEN pv.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS variantDeleted,
        CASE WHEN p.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS productDeleted
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE pv.public_id IN (:publicIds)
      """, nativeQuery = true)
  List<VariantHydrationRow> findHydrationByPublicIds(@Param("publicIds") Collection<String> publicIds);

  @Query(value = """
      SELECT
        pv.id AS variantId,
        pv.public_id AS variantPublicId,
        p.id AS productId,
        p.public_id AS productPublicId,
        p.slug AS productSlug,
        p.name AS productName,
        b.name AS brandName,
        COALESCE(
          NULLIF(p.thumbnail_url, ''),
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1)
        ) AS thumbnailUrl,
        pv.sku AS sku,
        pv.color AS color,
        pv.size AS size,
        pv.material AS material,
        pv.lens_option AS lensOption,
        pv.price AS price,
        pv.stock_qty AS stockQty,
        p.status AS productStatus,
        0 AS variantDeleted,
        CASE WHEN p.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS productDeleted
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE pv.product_id IN (:productIds)
        AND pv.deleted_at IS NULL
      ORDER BY CASE WHEN pv.stock_qty > 0 THEN 0 ELSE 1 END ASC, pv.price ASC, pv.id ASC
      """, nativeQuery = true)
  List<VariantHydrationRow> findFallbackVariantsByProductIds(
      @Param("productIds") Collection<Long> productIds);
}
