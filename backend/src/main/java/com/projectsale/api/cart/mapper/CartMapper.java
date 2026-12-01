package com.projectsale.api.cart.mapper;

import com.projectsale.api.cart.dto.CartItemIssue;
import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.api.cart.dto.SavedItemStatus;
import com.projectsale.api.cart.repository.CartItemRepository.CartItemHydrationRow;
import com.projectsale.api.product.repository.ProductVariantRepository.VariantHydrationRow;
import com.projectsale.api.wishlist.repository.WishlistRepository.SavedItemHydrationRow;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class CartMapper {

  public static final String CURRENCY_VND = "VND";
  public static final String MSG_UNAVAILABLE =
      "Sản phẩm hiện ngừng kinh doanh. Vui lòng xóa khỏi giỏ hàng.";
  public static final String MSG_OUT_OF_STOCK =
      "Sản phẩm tạm hết hàng. Vui lòng xóa hoặc lưu lại sau.";

  public String normalizeSize(String rawSize) {
    if (rawSize == null || rawSize.isBlank()) {
      return null;
    }
    return rawSize.replaceAll("\\s*\u25A1\\s*", "\u2013").trim();
  }

  public String buildVariantLabel(String color, String normalizedSize, String lensOption) {
    List<String> parts = new ArrayList<>(3);
    if (color != null && !color.isBlank()) {
      parts.add(color.trim());
    }
    if (normalizedSize != null && !normalizedSize.isBlank()) {
      parts.add(normalizedSize.trim());
    }
    if (lensOption != null && !lensOption.isBlank()) {
      parts.add(lensOption.trim());
    }
    return parts.isEmpty() ? null : String.join(" / ", parts);
  }

  public long toVndLong(BigDecimal amount) {
    if (amount == null) {
      return 0L;
    }
    return Math.max(0L, amount.setScale(0, RoundingMode.HALF_UP).longValue());
  }

  public Instant toInstant(Object value) {
    if (value == null) {
      return null;
    }
    if (value instanceof Instant instant) {
      return instant;
    }
    if (value instanceof Timestamp timestamp) {
      return timestamp.toInstant();
    }
    if (value instanceof LocalDateTime localDateTime) {
      return localDateTime.toInstant(ZoneOffset.UTC);
    }
    if (value instanceof OffsetDateTime offsetDateTime) {
      return offsetDateTime.toInstant();
    }
    return Instant.parse(value.toString());
  }

  public CartResponse.CartItemView mapMemberItem(CartItemHydrationRow row) {
    UUID itemId = UUID.fromString(row.getItemPublicId());
    UUID productId = UUID.fromString(row.getProductPublicId());
    UUID variantId = UUID.fromString(row.getVariantPublicId());
    int quantity = row.getQuantity() == null ? 0 : row.getQuantity();
    boolean unavailable = isUnavailable(
        row.getVariantDeleted(), row.getProductDeleted(), row.getProductStatus());
    return buildItemView(
        itemId,
        productId,
        row.getProductSlug(),
        row.getProductName(),
        row.getBrandName(),
        row.getThumbnailUrl(),
        variantId,
        row.getSku(),
        row.getColor(),
        row.getSize(),
        row.getMaterial(),
        row.getLensOption(),
        quantity,
        row.getPrice(),
        row.getStockQty(),
        unavailable);
  }

  public CartResponse.CartItemView mapGuestItem(
      UUID itemId, UUID variantId, int quantity, VariantHydrationRow row) {
    if (row == null) {
      return new CartResponse.CartItemView(
          itemId,
          null,
          null,
          null,
          null,
          null,
          variantId,
          null,
          null,
          null,
          null,
          null,
          null,
          quantity,
          0L,
          0L,
          0,
          CartItemIssue.UNAVAILABLE,
          MSG_UNAVAILABLE);
    }
    UUID productId = UUID.fromString(row.getProductPublicId());
    boolean unavailable = isUnavailable(
        row.getVariantDeleted(), row.getProductDeleted(), row.getProductStatus());
    return buildItemView(
        itemId,
        productId,
        row.getProductSlug(),
        row.getProductName(),
        row.getBrandName(),
        row.getThumbnailUrl(),
        variantId,
        row.getSku(),
        row.getColor(),
        row.getSize(),
        row.getMaterial(),
        row.getLensOption(),
        quantity,
        row.getPrice(),
        row.getStockQty(),
        unavailable);
  }

  public CartResponse.SavedItem mapSavedItem(
      SavedItemHydrationRow row, VariantHydrationRow fallbackVariant) {
    UUID wishlistId = UUID.fromString(row.getWishlistPublicId());
    UUID productId = UUID.fromString(row.getProductPublicId());
    Instant savedAt = toInstant(row.getSavedAt());
    boolean productUnavailable =
        (row.getProductDeleted() != null && row.getProductDeleted() != 0)
            || !"ACTIVE".equals(row.getProductStatus());

    if (productUnavailable) {
      String normalizedSize = normalizeSize(row.getSize());
      return new CartResponse.SavedItem(
          wishlistId,
          productId,
          row.getProductSlug(),
          row.getProductName(),
          row.getBrandName(),
          row.getThumbnailUrl(),
          row.getVariantPublicId() != null ? UUID.fromString(row.getVariantPublicId()) : null,
          row.getSku(),
          row.getColor(),
          normalizedSize,
          row.getLensOption(),
          buildVariantLabel(row.getColor(), normalizedSize, row.getLensOption()),
          toVndLong(row.getVariantPrice() != null ? row.getVariantPrice() : row.getProductMinPrice()),
          false,
          0,
          SavedItemStatus.UNAVAILABLE,
          savedAt);
    }

    boolean hasActiveSavedVariant =
        row.getVariantId() != null
            && (row.getVariantDeleted() == null || row.getVariantDeleted() == 0);
    if (hasActiveSavedVariant) {
      int stock = row.getVariantStockQty() == null ? 0 : Math.max(0, row.getVariantStockQty());
      boolean inStock = stock > 0;
      String normalizedSize = normalizeSize(row.getSize());
      return new CartResponse.SavedItem(
          wishlistId,
          productId,
          row.getProductSlug(),
          row.getProductName(),
          row.getBrandName(),
          row.getThumbnailUrl(),
          UUID.fromString(row.getVariantPublicId()),
          row.getSku(),
          row.getColor(),
          normalizedSize,
          row.getLensOption(),
          buildVariantLabel(row.getColor(), normalizedSize, row.getLensOption()),
          toVndLong(row.getVariantPrice()),
          inStock,
          stock,
          inStock ? SavedItemStatus.AVAILABLE : SavedItemStatus.OUT_OF_STOCK,
          savedAt);
    }

    if (fallbackVariant != null
        && fallbackVariant.getStockQty() != null
        && fallbackVariant.getStockQty() > 0) {
      int stock = fallbackVariant.getStockQty();
      String normalizedSize = normalizeSize(fallbackVariant.getSize());
      return new CartResponse.SavedItem(
          wishlistId,
          productId,
          row.getProductSlug(),
          row.getProductName(),
          row.getBrandName(),
          row.getThumbnailUrl(),
          UUID.fromString(fallbackVariant.getVariantPublicId()),
          fallbackVariant.getSku(),
          fallbackVariant.getColor(),
          normalizedSize,
          fallbackVariant.getLensOption(),
          buildVariantLabel(
              fallbackVariant.getColor(), normalizedSize, fallbackVariant.getLensOption()),
          toVndLong(fallbackVariant.getPrice()),
          true,
          stock,
          SavedItemStatus.AVAILABLE,
          savedAt);
    }

    return new CartResponse.SavedItem(
        wishlistId,
        productId,
        row.getProductSlug(),
        row.getProductName(),
        row.getBrandName(),
        row.getThumbnailUrl(),
        null,
        null,
        null,
        null,
        null,
        null,
        toVndLong(row.getProductMinPrice()),
        false,
        0,
        SavedItemStatus.OUT_OF_STOCK,
        savedAt);
  }

  public CartResponse.CartDetail buildCartDetail(
      UUID cartId,
      String cartToken,
      List<CartResponse.CartItemView> items,
      CartResponse.AppliedPromotion appliedPromotion,
      String promotionNotice,
      Instant updatedAt) {
    int itemCount = items.size();
    int totalQuantity = items.stream().mapToInt(CartResponse.CartItemView::quantity).sum();
    long subtotal = items.stream().mapToLong(CartResponse.CartItemView::lineTotal).sum();
    long discountAmount = appliedPromotion != null ? appliedPromotion.discountAmount() : 0L;
    long estimatedTotal = Math.max(0L, subtotal - discountAmount);
    boolean hasIssues = items.stream().anyMatch(item -> item.issue() != null);
    boolean canCheckout = !items.isEmpty() && !hasIssues;

    return new CartResponse.CartDetail(
        cartId,
        cartToken,
        CURRENCY_VND,
        items,
        itemCount,
        totalQuantity,
        subtotal,
        discountAmount,
        estimatedTotal,
        appliedPromotion,
        promotionNotice,
        hasIssues,
        canCheckout,
        updatedAt);
  }

  public CartResponse.CartDetail emptyDetail() {
    return buildCartDetail(null, null, List.of(), null, null, null);
  }

  public CartResponse.CartSummary toSummary(CartResponse.CartDetail detail) {
    return new CartResponse.CartSummary(
        detail.cartToken(),
        detail.itemCount(),
        detail.totalQuantity(),
        detail.estimatedTotal(),
        detail.hasIssues(),
        detail.canCheckout());
  }

  public CartResponse.CartSummary emptySummary() {
    return new CartResponse.CartSummary(null, 0, 0, 0L, false, false);
  }

  private CartResponse.CartItemView buildItemView(
      UUID itemId,
      UUID productId,
      String productSlug,
      String productName,
      String brandName,
      String thumbnailUrl,
      UUID variantId,
      String sku,
      String color,
      String rawSize,
      String material,
      String lensOption,
      int quantity,
      BigDecimal rawPrice,
      Integer rawStock,
      boolean unavailable) {
    String normalizedSize = normalizeSize(rawSize);
    String variantLabel = buildVariantLabel(color, normalizedSize, lensOption);
    long unitPrice = toVndLong(rawPrice);
    long lineTotal = unitPrice * quantity;
    int stock = rawStock == null ? 0 : Math.max(0, rawStock);

    CartItemIssue issue;
    String issueMessage;
    int availableStock;

    if (unavailable) {
      issue = CartItemIssue.UNAVAILABLE;
      issueMessage = MSG_UNAVAILABLE;
      availableStock = 0;
    } else if (stock == 0) {
      issue = CartItemIssue.OUT_OF_STOCK;
      issueMessage = MSG_OUT_OF_STOCK;
      availableStock = 0;
    } else if (stock < quantity) {
      issue = CartItemIssue.EXCEEDS_STOCK;
      issueMessage = "Chỉ còn " + stock + " sản phẩm trong kho.";
      availableStock = stock;
    } else {
      issue = null;
      issueMessage = null;
      availableStock = stock;
    }

    return new CartResponse.CartItemView(
        itemId,
        productId,
        productSlug,
        productName,
        brandName,
        thumbnailUrl,
        variantId,
        sku,
        color,
        normalizedSize,
        material,
        lensOption,
        variantLabel,
        quantity,
        unitPrice,
        lineTotal,
        availableStock,
        issue,
        issueMessage);
  }

  private static boolean isUnavailable(
      Integer variantDeleted, Integer productDeleted, String productStatus) {
    boolean isVariantDeleted = variantDeleted != null && variantDeleted != 0;
    boolean isProductDeleted = productDeleted != null && productDeleted != 0;
    boolean isProductActive = "ACTIVE".equals(productStatus);
    return isVariantDeleted || isProductDeleted || !isProductActive;
  }
}
