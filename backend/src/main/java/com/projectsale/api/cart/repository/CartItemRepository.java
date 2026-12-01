package com.projectsale.api.cart.repository;

import com.projectsale.entity.CartItem;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

  interface CartItemHydrationRow {
    Long getCartItemId();

    String getItemPublicId();

    Integer getQuantity();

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

  interface CartItemRow {
    Long getId();

    String getPublicId();

    Long getVariantId();

    Integer getQuantity();
  }

  long countByCartId(Long cartId);

  @Query(value = """
      SELECT
        ci.id AS cartItemId,
        ci.public_id AS itemPublicId,
        ci.quantity AS quantity,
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
      FROM cart_items ci
      JOIN product_variants pv ON pv.id = ci.variant_id
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE ci.cart_id = :cartId
      ORDER BY ci.created_at ASC, ci.id ASC
      """, nativeQuery = true)
  List<CartItemHydrationRow> findHydratedItemsByCartId(@Param("cartId") Long cartId);

  @Query(value = """
      SELECT
        ci.id AS cartItemId,
        ci.public_id AS itemPublicId,
        ci.quantity AS quantity,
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
      FROM cart_items ci
      JOIN product_variants pv ON pv.id = ci.variant_id
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE ci.cart_id = :cartId AND ci.public_id = :itemPublicId
      """, nativeQuery = true)
  Optional<CartItemHydrationRow> findHydratedItemByCartIdAndPublicId(
      @Param("cartId") Long cartId, @Param("itemPublicId") String itemPublicId);

  @Query(value = """
      SELECT
        ci.id AS id,
        ci.public_id AS publicId,
        ci.variant_id AS variantId,
        ci.quantity AS quantity
      FROM cart_items ci
      WHERE ci.cart_id = :cartId AND ci.variant_id = :variantId
      """, nativeQuery = true)
  Optional<CartItemRow> findRowByCartIdAndVariantId(
      @Param("cartId") Long cartId, @Param("variantId") Long variantId);

  @Modifying(flushAutomatically = true)
  @Query("update CartItem ci set ci.quantity = :quantity, ci.updatedAt = :updatedAt where ci.id = :id")
  int updateQuantityById(
      @Param("id") Long id, @Param("quantity") int quantity, @Param("updatedAt") Instant updatedAt);

  @Modifying(flushAutomatically = true)
  @Query("delete from CartItem ci where ci.id = :id")
  int deleteItemById(@Param("id") Long id);

  @Modifying(flushAutomatically = true)
  @Query("delete from CartItem ci where ci.cart.id = :cartId")
  int deleteAllByCartId(@Param("cartId") Long cartId);
}
