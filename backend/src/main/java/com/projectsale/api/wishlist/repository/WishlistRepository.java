package com.projectsale.api.wishlist.repository;

import com.projectsale.entity.Wishlist;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WishlistRepository extends JpaRepository<Wishlist, Long> {

  interface SavedItemHydrationRow {
    Long getWishlistId();

    String getWishlistPublicId();

    Long getProductId();

    String getProductPublicId();

    String getProductSlug();

    String getProductName();

    String getBrandName();

    String getThumbnailUrl();

    BigDecimal getProductMinPrice();

    String getProductStatus();

    Integer getProductDeleted();

    Long getVariantId();

    String getVariantPublicId();

    String getSku();

    String getColor();

    String getSize();

    String getLensOption();

    BigDecimal getVariantPrice();

    Integer getVariantStockQty();

    Integer getVariantDeleted();

    Object getSavedAt();
  }

  @Query(value = """
      SELECT
        w.id AS wishlistId,
        w.public_id AS wishlistPublicId,
        p.id AS productId,
        p.public_id AS productPublicId,
        p.slug AS productSlug,
        p.name AS productName,
        b.name AS brandName,
        COALESCE(
          NULLIF(p.thumbnail_url, ''),
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1)
        ) AS thumbnailUrl,
        p.min_price AS productMinPrice,
        p.status AS productStatus,
        CASE WHEN p.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS productDeleted,
        pv.id AS variantId,
        pv.public_id AS variantPublicId,
        pv.sku AS sku,
        pv.color AS color,
        pv.size AS size,
        pv.lens_option AS lensOption,
        pv.price AS variantPrice,
        pv.stock_qty AS variantStockQty,
        CASE WHEN pv.id IS NOT NULL AND pv.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS variantDeleted,
        COALESCE(w.updated_at, w.created_at) AS savedAt
      FROM wishlists w
      JOIN products p ON p.id = w.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN product_variants pv ON pv.id = w.variant_id
      WHERE w.user_id = :userId
      ORDER BY COALESCE(w.updated_at, w.created_at) DESC, w.created_at DESC, w.id DESC
      """, nativeQuery = true)
  List<SavedItemHydrationRow> findHydratedByUserId(@Param("userId") Long userId);

  @Query(value = """
      SELECT
        w.id AS wishlistId,
        w.public_id AS wishlistPublicId,
        p.id AS productId,
        p.public_id AS productPublicId,
        p.slug AS productSlug,
        p.name AS productName,
        b.name AS brandName,
        COALESCE(
          NULLIF(p.thumbnail_url, ''),
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1)
        ) AS thumbnailUrl,
        p.min_price AS productMinPrice,
        p.status AS productStatus,
        CASE WHEN p.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS productDeleted,
        pv.id AS variantId,
        pv.public_id AS variantPublicId,
        pv.sku AS sku,
        pv.color AS color,
        pv.size AS size,
        pv.lens_option AS lensOption,
        pv.price AS variantPrice,
        pv.stock_qty AS variantStockQty,
        CASE WHEN pv.id IS NOT NULL AND pv.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS variantDeleted,
        COALESCE(w.updated_at, w.created_at) AS savedAt
      FROM wishlists w
      JOIN products p ON p.id = w.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN product_variants pv ON pv.id = w.variant_id
      WHERE w.user_id = :userId AND p.public_id = :productPublicId
      """, nativeQuery = true)
  Optional<SavedItemHydrationRow> findHydratedByUserIdAndProductPublicId(
      @Param("userId") Long userId, @Param("productPublicId") String productPublicId);

  @Query(value = "SELECT w.id FROM wishlists w WHERE w.user_id = :userId AND w.product_id = :productId", nativeQuery = true)
  Optional<Long> findIdByUserIdAndProductId(
      @Param("userId") Long userId, @Param("productId") Long productId);

  @Modifying(flushAutomatically = true)
  @Query(
      value = "UPDATE wishlists SET variant_id = :variantId, updated_at = :updatedAt WHERE id = :id",
      nativeQuery = true)
  int updateVariantById(
      @Param("id") Long id,
      @Param("variantId") Long variantId,
      @Param("updatedAt") Instant updatedAt);

  @Modifying(flushAutomatically = true)
  @Query(
      value = "UPDATE wishlists SET updated_at = :updatedAt WHERE id = :id",
      nativeQuery = true)
  int touchUpdatedAtById(
      @Param("id") Long id,
      @Param("updatedAt") Instant updatedAt);

  @Modifying(flushAutomatically = true)
  @Query("delete from Wishlist w where w.id = :id")
  int deleteWishlistById(@Param("id") Long id);
}
