package com.projectsale.api.cart.service;

import com.projectsale.api.cart.dto.CartRequest;
import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.api.cart.mapper.CartMapper;
import com.projectsale.api.cart.redis.GuestCartData;
import com.projectsale.api.cart.redis.GuestCartData.GuestCartItem;
import com.projectsale.api.cart.redis.GuestCartRedisRepository;
import com.projectsale.api.cart.repository.CartItemRepository;
import com.projectsale.api.cart.repository.CartItemRepository.CartItemHydrationRow;
import com.projectsale.api.cart.repository.CartItemRepository.CartItemRow;
import com.projectsale.api.cart.repository.CartRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.api.product.repository.ProductVariantRepository;
import com.projectsale.api.product.repository.ProductVariantRepository.VariantHydrationRow;
import com.projectsale.api.promotion.repository.PromotionRepository;
import com.projectsale.api.user.repository.UserRepository;
import com.projectsale.api.wishlist.repository.WishlistRepository;
import com.projectsale.api.wishlist.repository.WishlistRepository.SavedItemHydrationRow;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Cart;
import com.projectsale.entity.CartItem;
import com.projectsale.entity.Product;
import com.projectsale.entity.ProductVariant;
import com.projectsale.entity.Promotion;
import com.projectsale.entity.User;
import com.projectsale.entity.Wishlist;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CartService {

  public static final int MIN_QUANTITY = 1;
  public static final int MAX_QUANTITY = 99;
  public static final int MAX_CART_ITEMS = 50;

  private final CartRepository cartRepository;
  private final CartItemRepository cartItemRepository;
  private final GuestCartRedisRepository guestCartRedisRepository;
  private final ProductVariantRepository productVariantRepository;
  private final ProductRepository productRepository;
  private final PromotionRepository promotionRepository;
  private final WishlistRepository wishlistRepository;
  private final UserRepository userRepository;
  private final CartMapper cartMapper;
  private final CartPromotionEvaluator promotionEvaluator;

  @Transactional(readOnly = true)
  public CartResponse.CartSummary getSummary(UUID userPublicId, String rawCartToken) {
    if (userPublicId != null) {
      CartResponse.CartDetail detail = getMemberCartDetail(userPublicId, false);
      return cartMapper.toSummary(detail);
    }
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      return cartMapper.emptySummary();
    }
    Optional<GuestCartData> guestOpt = guestCartRedisRepository.findAndTouch(validToken);
    if (guestOpt.isEmpty()) {
      return cartMapper.emptySummary();
    }
    CartResponse.CartDetail detail = hydrateGuestCart(validToken, guestOpt.get(), false);
    return cartMapper.toSummary(detail);
  }

  @Transactional
  public CartResponse.CartDetail getCart(UUID userPublicId, String rawCartToken) {
    if (userPublicId != null) {
      return getMemberCartDetail(userPublicId, true);
    }
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      return cartMapper.emptyDetail();
    }
    Optional<GuestCartData> guestOpt = guestCartRedisRepository.findAndTouch(validToken);
    if (guestOpt.isEmpty()) {
      return cartMapper.emptyDetail();
    }
    return hydrateGuestCart(validToken, guestOpt.get(), true);
  }

  @Transactional
  public CartResponse.CartDetail addItem(
      UUID userPublicId, String rawCartToken, CartRequest.AddItem request) {
    int quantity = validateQuantity(request.quantity());
    VariantHydrationRow variant = requireAvailableVariant(request.variantId());
    int availableStock = safeStock(variant.getStockQty());
    if (availableStock <= 0) {
      throw insufficientStock(0);
    }

    if (userPublicId != null) {
      return addMemberItem(userPublicId, variant, quantity, availableStock);
    }
    return addGuestItem(rawCartToken, variant, quantity, availableStock);
  }

  @Transactional
  public CartResponse.CartDetail updateItemQuantity(
      UUID userPublicId, String rawCartToken, UUID itemId, CartRequest.UpdateItem request) {
    int quantity = validateQuantity(request.quantity());
    if (userPublicId != null) {
      return updateMemberItemQuantity(userPublicId, itemId, quantity);
    }
    return updateGuestItemQuantity(rawCartToken, itemId, quantity);
  }

  @Transactional
  public CartResponse.CartDetail removeItem(UUID userPublicId, String rawCartToken, UUID itemId) {
    if (userPublicId != null) {
      return removeMemberItem(userPublicId, itemId);
    }
    return removeGuestItem(rawCartToken, itemId);
  }

  @Transactional
  public CartResponse.CartDetail clearCart(UUID userPublicId, String rawCartToken) {
    if (userPublicId != null) {
      User user = requireUserForUpdate(userPublicId);
      Optional<Cart> cartOpt = cartRepository.findWithPromotionByUserId(user.getId());
      if (cartOpt.isEmpty()) {
        return cartMapper.emptyDetail();
      }
      Cart cart = cartOpt.get();
      cartItemRepository.deleteAllByCartId(cart.getId());
      cart.applyPromotion(null);
      cartRepository.saveAndFlush(cart);
      return cartMapper.buildCartDetail(
          cart.getPublicId(), null, List.of(), null, null, cart.getUpdatedAt());
    }
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken != null) {
      guestCartRedisRepository.delete(validToken);
    }
    return cartMapper.emptyDetail();
  }

  @Transactional
  public CartResponse.CartDetail applyPromotion(
      UUID userPublicId, String rawCartToken, CartRequest.ApplyPromotion request) {
    String normalizedCode = request.code().trim();
    if (userPublicId != null) {
      return applyMemberPromotion(userPublicId, normalizedCode);
    }
    return applyGuestPromotion(rawCartToken, normalizedCode);
  }

  @Transactional
  public CartResponse.CartDetail removePromotion(UUID userPublicId, String rawCartToken) {
    if (userPublicId != null) {
      User user = requireUserForUpdate(userPublicId);
      Optional<Cart> cartOpt = cartRepository.findWithPromotionByUserId(user.getId());
      if (cartOpt.isEmpty()) {
        return cartMapper.emptyDetail();
      }
      Cart cart = cartOpt.get();
      cart.applyPromotion(null);
      cartRepository.saveAndFlush(cart);
      return hydrateMemberCart(cart);
    }
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      return cartMapper.emptyDetail();
    }
    Optional<GuestCartData> guestOpt = guestCartRedisRepository.findAndTouch(validToken);
    if (guestOpt.isEmpty()) {
      return cartMapper.emptyDetail();
    }
    GuestCartData existing = guestOpt.get();
    GuestCartData updated = new GuestCartData(null, Instant.now(), existing.items());
    guestCartRedisRepository.save(validToken, updated);
    return hydrateGuestCart(validToken, updated);
  }

  @Transactional
  public CartResponse.SaveForLaterResult saveForLater(UUID userPublicId, UUID itemId) {
    User user = requireUserForUpdate(userPublicId);
    Cart cart = cartRepository.findWithPromotionByUserId(user.getId())
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
    CartItemHydrationRow itemRow = cartItemRepository
        .findHydratedItemByCartIdAndPublicId(cart.getId(), itemId.toString())
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));

    Long targetVariantId = isDeleted(itemRow.getVariantDeleted()) ? null : itemRow.getVariantId();
    Optional<Long> existingWishlistId =
        wishlistRepository.findIdByUserIdAndProductId(user.getId(), itemRow.getProductId());
    if (existingWishlistId.isPresent()) {
      wishlistRepository.updateVariantById(
          existingWishlistId.get(), targetVariantId, Instant.now());
    } else {
      Product productRef = productRepository.getReferenceById(itemRow.getProductId());
      ProductVariant variantRef = targetVariantId != null
          ? productVariantRepository.getReferenceById(targetVariantId)
          : null;
      wishlistRepository.saveAndFlush(Wishlist.create(user, productRef, variantRef));
    }

    cartItemRepository.deleteItemById(itemRow.getCartItemId());
    cart.touch();
    cartRepository.saveAndFlush(cart);

    CartResponse.CartDetail cartDetail = hydrateMemberCart(cart);
    SavedItemHydrationRow savedRow = wishlistRepository
        .findHydratedByUserIdAndProductPublicId(user.getId(), itemRow.getProductPublicId())
        .orElseThrow(() -> new AppException(ErrorCode.SAVED_ITEM_NOT_FOUND));
    CartResponse.SavedItem savedItem = mapSingleSavedItem(savedRow);
    return new CartResponse.SaveForLaterResult(cartDetail, savedItem);
  }

  @Transactional(readOnly = true)
  public List<CartResponse.SavedItem> getSavedItems(UUID userPublicId) {
    User user = requireUser(userPublicId);
    return loadSavedItemsForUser(user.getId());
  }

  @Transactional
  public CartResponse.SavedItem saveProduct(
      UUID userPublicId, CartRequest.SaveProduct request) {
    User user = requireUserForUpdate(userPublicId);
    Product product = productRepository
        .findByPublicIdAndDeletedAtIsNull(request.productId())
        .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
    if (!isProductPubliclyVisible(product)) {
      throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
    }

    ProductVariant targetVariant = null;
    if (request.variantId() != null) {
      ProductVariant candidate = productVariantRepository
          .findByPublicId(request.variantId())
          .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_FOUND));
      if (candidate.getDeletedAt() != null
          || candidate.getProduct() == null
          || !Objects.equals(candidate.getProduct().getId(), product.getId())) {
        throw new AppException(ErrorCode.PRODUCT_VARIANT_NOT_FOUND);
      }
      targetVariant = candidate;
    }

    Instant now = Instant.now();
    Optional<Long> existingWishlistId =
        wishlistRepository.findIdByUserIdAndProductId(user.getId(), product.getId());
    if (existingWishlistId.isPresent()) {
      if (targetVariant != null) {
        wishlistRepository.updateVariantById(
            existingWishlistId.get(), targetVariant.getId(), now);
      } else {
        wishlistRepository.touchUpdatedAtById(existingWishlistId.get(), now);
      }
    } else {
      wishlistRepository.saveAndFlush(Wishlist.create(user, product, targetVariant));
    }

    SavedItemHydrationRow savedRow = wishlistRepository
        .findHydratedByUserIdAndProductPublicId(user.getId(), product.getPublicId().toString())
        .orElseThrow(() -> new AppException(ErrorCode.SAVED_ITEM_NOT_FOUND));
    return mapSingleSavedItem(savedRow);
  }

  private boolean isProductPubliclyVisible(Product product) {
    if (!product.visible()) {
      return false;
    }
    if (product.getBrand() == null || !product.getBrand().visible()) {
      return false;
    }
    if (product.getCategory() == null || !product.getCategory().visible()) {
      return false;
    }
    return !productRepository.hasHiddenCategoryAncestor(
        product.getCategory().getId(), product.getCategory().getPath());
  }

  @Transactional
  public CartResponse.MoveToCartResult moveSavedToCart(
      UUID userPublicId, UUID productPublicId, CartRequest.MoveToCart request) {
    int quantity = (request == null || request.quantity() == null)
        ? 1
        : validateQuantity(request.quantity());
    User user = requireUserForUpdate(userPublicId);
    SavedItemHydrationRow savedRow = wishlistRepository
        .findHydratedByUserIdAndProductPublicId(user.getId(), productPublicId.toString())
        .orElseThrow(() -> new AppException(ErrorCode.SAVED_ITEM_NOT_FOUND));

    if (isDeleted(savedRow.getProductDeleted()) || !"ACTIVE".equals(savedRow.getProductStatus())) {
      throw new AppException(ErrorCode.VARIANT_UNAVAILABLE);
    }

    VariantHydrationRow targetVariant = resolveMoveToCartVariant(savedRow, request);
    int availableStock = safeStock(targetVariant.getStockQty());
    if (availableStock <= 0) {
      throw insufficientStock(0);
    }

    Cart cart = getOrCreateMemberCart(user);
    Optional<CartItemRow> existingRow =
        cartItemRepository.findRowByCartIdAndVariantId(cart.getId(), targetVariant.getVariantId());
    if (existingRow.isPresent()) {
      int desiredQty = existingRow.get().getQuantity() + quantity;
      if (desiredQty > MAX_QUANTITY) {
        throw new AppException(ErrorCode.CART_QUANTITY_INVALID);
      }
      if (desiredQty > availableStock) {
        throw insufficientStock(availableStock);
      }
      cartItemRepository.updateQuantityById(existingRow.get().getId(), desiredQty, Instant.now());
    } else {
      if (cartItemRepository.countByCartId(cart.getId()) >= MAX_CART_ITEMS) {
        throw new AppException(ErrorCode.CART_ITEM_LIMIT_EXCEEDED);
      }
      if (quantity > availableStock) {
        throw insufficientStock(availableStock);
      }
      ProductVariant variantRef =
          productVariantRepository.getReferenceById(targetVariant.getVariantId());
      cartItemRepository.saveAndFlush(CartItem.create(cart, variantRef, quantity));
    }

    wishlistRepository.deleteWishlistById(savedRow.getWishlistId());
    cart.touch();
    cartRepository.saveAndFlush(cart);

    CartResponse.CartDetail cartDetail = hydrateMemberCart(cart);
    List<CartResponse.SavedItem> remainingSaved = loadSavedItemsForUser(user.getId());
    return new CartResponse.MoveToCartResult(cartDetail, remainingSaved);
  }

  @Transactional
  public void deleteSavedItem(UUID userPublicId, UUID productPublicId) {
    User user = requireUserForUpdate(userPublicId);
    SavedItemHydrationRow savedRow = wishlistRepository
        .findHydratedByUserIdAndProductPublicId(user.getId(), productPublicId.toString())
        .orElseThrow(() -> new AppException(ErrorCode.SAVED_ITEM_NOT_FOUND));
    wishlistRepository.deleteWishlistById(savedRow.getWishlistId());
  }

  @Transactional
  public CartResponse.MergeResult mergeGuestCart(UUID userPublicId, String rawCartToken) {
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      return new CartResponse.MergeResult(getMemberCartDetail(userPublicId), 0, 0, 0);
    }
    Optional<GuestCartData> guestOpt = guestCartRedisRepository.findAndTouch(validToken);
    if (guestOpt.isEmpty()) {
      return new CartResponse.MergeResult(getMemberCartDetail(userPublicId), 0, 0, 0);
    }
    GuestCartData guestData = guestOpt.get();
    boolean hasGuestItems = !guestData.items().isEmpty();
    boolean hasGuestPromo = guestData.appliedPromotionCode() != null
        && !guestData.appliedPromotionCode().isBlank();
    if (!hasGuestItems && !hasGuestPromo) {
      guestCartRedisRepository.delete(validToken);
      return new CartResponse.MergeResult(getMemberCartDetail(userPublicId), 0, 0, 0);
    }

    User user = requireUserForUpdate(userPublicId);
    Cart cart = cartRepository.findWithPromotionByUserId(user.getId()).orElse(null);

    Map<String, VariantHydrationRow> guestVariantsByPublicId = new HashMap<>();
    if (hasGuestItems) {
      Set<String> variantPublicIds = new LinkedHashSet<>();
      for (GuestCartItem item : guestData.items()) {
        if (item.variantId() != null) {
          variantPublicIds.add(item.variantId().toString());
        }
      }
      if (!variantPublicIds.isEmpty()) {
        for (VariantHydrationRow row :
            productVariantRepository.findHydrationByPublicIds(variantPublicIds)) {
          guestVariantsByPublicId.put(row.getVariantPublicId(), row);
        }
      }
    }

    Map<Long, ExistingMemberItem> existingByVariantId = new HashMap<>();
    int distinctCount = 0;
    if (cart != null) {
      List<CartItemHydrationRow> memberRows = cartItemRepository.findHydratedItemsByCartId(cart.getId());
      distinctCount = memberRows.size();
      for (CartItemHydrationRow row : memberRows) {
        existingByVariantId.put(
            row.getVariantId(), new ExistingMemberItem(row.getCartItemId(), row.getQuantity()));
      }
    }

    int mergedCount = 0;
    int adjustedCount = 0;
    int skippedCount = 0;

    for (GuestCartItem guestItem : guestData.items()) {
      VariantHydrationRow variant = guestItem.variantId() == null
          ? null
          : guestVariantsByPublicId.get(guestItem.variantId().toString());
      if (variant == null || isVariantUnavailable(variant) || safeStock(variant.getStockQty()) <= 0) {
        skippedCount++;
        continue;
      }
      int maxAllowed = Math.min(safeStock(variant.getStockQty()), MAX_QUANTITY);
      int guestQty = Math.max(MIN_QUANTITY, guestItem.quantity());
      ExistingMemberItem existing = existingByVariantId.get(variant.getVariantId());

      if (existing != null) {
        int combined = existing.quantity + guestQty;
        int target = Math.min(combined, maxAllowed);
        if (target < combined) {
          adjustedCount++;
        }
        cartItemRepository.updateQuantityById(existing.cartItemId, target, Instant.now());
        existing.quantity = target;
        mergedCount++;
      } else {
        if (distinctCount >= MAX_CART_ITEMS) {
          skippedCount++;
          continue;
        }
        if (cart == null) {
          cart = cartRepository.saveAndFlush(Cart.forUser(user));
        }
        int target = Math.min(guestQty, maxAllowed);
        if (target < guestQty) {
          adjustedCount++;
        }
        ProductVariant variantRef =
            productVariantRepository.getReferenceById(variant.getVariantId());
        CartItem savedItem = cartItemRepository.saveAndFlush(CartItem.create(cart, variantRef, target));
        existingByVariantId.put(
            variant.getVariantId(), new ExistingMemberItem(savedItem.getId(), target));
        distinctCount++;
        mergedCount++;
      }
    }

    if (cart == null) {
      guestCartRedisRepository.delete(validToken);
      return new CartResponse.MergeResult(
          cartMapper.emptyDetail(), mergedCount, adjustedCount, skippedCount);
    }

    List<CartResponse.CartItemView> hydratedItems = cartItemRepository
        .findHydratedItemsByCartId(cart.getId())
        .stream()
        .map(cartMapper::mapMemberItem)
        .toList();
    long postMergeSubtotal = hydratedItems.stream()
        .mapToLong(CartResponse.CartItemView::lineTotal)
        .sum();

    Promotion currentMemberPromo = cart.getAppliedPromotion();
    if (hydratedItems.isEmpty()) {
      cart.applyPromotion(null);
    } else if (currentMemberPromo != null && promotionEvaluator.isEligible(currentMemberPromo, postMergeSubtotal)) {
      cart.touch();
    } else {
      Promotion resolvedGuestPromo = null;
      if (hasGuestPromo) {
        resolvedGuestPromo = promotionRepository
            .findByCodeIgnoreCase(guestData.appliedPromotionCode().trim())
            .filter(candidate -> promotionEvaluator.isEligible(candidate, postMergeSubtotal))
            .orElse(null);
      }
      cart.applyPromotion(resolvedGuestPromo);
    }

    cartRepository.saveAndFlush(cart);
    guestCartRedisRepository.delete(validToken);

    CartResponse.CartDetail finalDetail = hydrateMemberCart(cart);
    return new CartResponse.MergeResult(finalDetail, mergedCount, adjustedCount, skippedCount);
  }

  private CartResponse.CartDetail getMemberCartDetail(UUID userPublicId) {
    return getMemberCartDetail(userPublicId, true);
  }

  private CartResponse.CartDetail getMemberCartDetail(UUID userPublicId, boolean persistAutoClear) {
    User user = requireUser(userPublicId);
    Optional<Cart> cartOpt = cartRepository.findWithPromotionByUserId(user.getId());
    if (cartOpt.isEmpty()) {
      return cartMapper.emptyDetail();
    }
    return hydrateMemberCart(cartOpt.get(), persistAutoClear);
  }

  private CartResponse.CartDetail addMemberItem(
      UUID userPublicId, VariantHydrationRow variant, int quantity, int availableStock) {
    User user = requireUserForUpdate(userPublicId);
    Cart cart = getOrCreateMemberCart(user);
    Optional<CartItemRow> existingRow =
        cartItemRepository.findRowByCartIdAndVariantId(cart.getId(), variant.getVariantId());

    if (existingRow.isPresent()) {
      int desiredQty = existingRow.get().getQuantity() + quantity;
      if (desiredQty > MAX_QUANTITY) {
        throw new AppException(ErrorCode.CART_QUANTITY_INVALID);
      }
      if (desiredQty > availableStock) {
        throw insufficientStock(availableStock);
      }
      cartItemRepository.updateQuantityById(existingRow.get().getId(), desiredQty, Instant.now());
    } else {
      if (cartItemRepository.countByCartId(cart.getId()) >= MAX_CART_ITEMS) {
        throw new AppException(ErrorCode.CART_ITEM_LIMIT_EXCEEDED);
      }
      if (quantity > availableStock) {
        throw insufficientStock(availableStock);
      }
      ProductVariant variantRef =
          productVariantRepository.getReferenceById(variant.getVariantId());
      cartItemRepository.saveAndFlush(CartItem.create(cart, variantRef, quantity));
    }

    cart.touch();
    cartRepository.saveAndFlush(cart);
    return hydrateMemberCart(cart);
  }

  private CartResponse.CartDetail addGuestItem(
      String rawCartToken, VariantHydrationRow variant, int quantity, int availableStock) {
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      validToken = guestCartRedisRepository.generateToken();
    }
    GuestCartData current = guestCartRedisRepository
        .findAndTouch(validToken)
        .orElseGet(() -> new GuestCartData(null, Instant.now(), List.of()));

    List<GuestCartItem> items = new ArrayList<>(current.items());
    UUID variantPublicId = UUID.fromString(variant.getVariantPublicId());
    int existingIndex = -1;
    for (int i = 0; i < items.size(); i++) {
      if (variantPublicId.equals(items.get(i).variantId())) {
        existingIndex = i;
        break;
      }
    }

    if (existingIndex >= 0) {
      GuestCartItem existing = items.get(existingIndex);
      int desiredQty = existing.quantity() + quantity;
      if (desiredQty > MAX_QUANTITY) {
        throw new AppException(ErrorCode.CART_QUANTITY_INVALID);
      }
      if (desiredQty > availableStock) {
        throw insufficientStock(availableStock);
      }
      items.set(
          existingIndex,
          new GuestCartItem(existing.itemId(), variantPublicId, desiredQty, existing.addedAt()));
    } else {
      if (items.size() >= MAX_CART_ITEMS) {
        throw new AppException(ErrorCode.CART_ITEM_LIMIT_EXCEEDED);
      }
      if (quantity > availableStock) {
        throw insufficientStock(availableStock);
      }
      items.add(new GuestCartItem(UUID.randomUUID(), variantPublicId, quantity, Instant.now()));
    }

    GuestCartData updated = new GuestCartData(current.appliedPromotionCode(), Instant.now(), items);
    guestCartRedisRepository.save(validToken, updated);
    return hydrateGuestCart(validToken, updated);
  }

  private CartResponse.CartDetail updateMemberItemQuantity(
      UUID userPublicId, UUID itemId, int quantity) {
    User user = requireUserForUpdate(userPublicId);
    Cart cart = cartRepository.findWithPromotionByUserId(user.getId())
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
    CartItemHydrationRow row = cartItemRepository
        .findHydratedItemByCartIdAndPublicId(cart.getId(), itemId.toString())
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));

    if (isDeleted(row.getVariantDeleted())
        || isDeleted(row.getProductDeleted())
        || !"ACTIVE".equals(row.getProductStatus())) {
      throw new AppException(ErrorCode.VARIANT_UNAVAILABLE);
    }
    int availableStock = safeStock(row.getStockQty());
    if (quantity > availableStock) {
      throw insufficientStock(availableStock);
    }

    cartItemRepository.updateQuantityById(row.getCartItemId(), quantity, Instant.now());
    cart.touch();
    cartRepository.saveAndFlush(cart);
    return hydrateMemberCart(cart);
  }

  private CartResponse.CartDetail updateGuestItemQuantity(
      String rawCartToken, UUID itemId, int quantity) {
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      throw new AppException(ErrorCode.CART_ITEM_NOT_FOUND);
    }
    GuestCartData current = guestCartRedisRepository
        .findAndTouch(validToken)
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));

    List<GuestCartItem> items = new ArrayList<>(current.items());
    int targetIndex = -1;
    for (int i = 0; i < items.size(); i++) {
      if (itemId.equals(items.get(i).itemId())) {
        targetIndex = i;
        break;
      }
    }
    if (targetIndex < 0) {
      throw new AppException(ErrorCode.CART_ITEM_NOT_FOUND);
    }

    GuestCartItem target = items.get(targetIndex);
    VariantHydrationRow variant = productVariantRepository
        .findHydrationByPublicId(target.variantId().toString())
        .orElseThrow(() -> new AppException(ErrorCode.VARIANT_UNAVAILABLE));
    if (isVariantUnavailable(variant)) {
      throw new AppException(ErrorCode.VARIANT_UNAVAILABLE);
    }
    int availableStock = safeStock(variant.getStockQty());
    if (quantity > availableStock) {
      throw insufficientStock(availableStock);
    }

    items.set(
        targetIndex,
        new GuestCartItem(target.itemId(), target.variantId(), quantity, target.addedAt()));
    GuestCartData updated = new GuestCartData(current.appliedPromotionCode(), Instant.now(), items);
    guestCartRedisRepository.save(validToken, updated);
    return hydrateGuestCart(validToken, updated);
  }

  private CartResponse.CartDetail removeMemberItem(UUID userPublicId, UUID itemId) {
    User user = requireUserForUpdate(userPublicId);
    Cart cart = cartRepository.findWithPromotionByUserId(user.getId())
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
    CartItemHydrationRow row = cartItemRepository
        .findHydratedItemByCartIdAndPublicId(cart.getId(), itemId.toString())
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));

    cartItemRepository.deleteItemById(row.getCartItemId());
    cart.touch();
    cartRepository.saveAndFlush(cart);
    return hydrateMemberCart(cart);
  }

  private CartResponse.CartDetail removeGuestItem(String rawCartToken, UUID itemId) {
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      throw new AppException(ErrorCode.CART_ITEM_NOT_FOUND);
    }
    GuestCartData current = guestCartRedisRepository
        .findAndTouch(validToken)
        .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));

    List<GuestCartItem> items = new ArrayList<>(current.items());
    boolean removed = items.removeIf(item -> itemId.equals(item.itemId()));
    if (!removed) {
      throw new AppException(ErrorCode.CART_ITEM_NOT_FOUND);
    }

    if (items.isEmpty()) {
      guestCartRedisRepository.delete(validToken);
      return cartMapper.emptyDetail();
    }

    GuestCartData updated = new GuestCartData(current.appliedPromotionCode(), Instant.now(), items);
    guestCartRedisRepository.save(validToken, updated);
    return hydrateGuestCart(validToken, updated);
  }

  private CartResponse.CartDetail applyMemberPromotion(UUID userPublicId, String normalizedCode) {
    User user = requireUserForUpdate(userPublicId);
    Cart cart = cartRepository.findWithPromotionByUserId(user.getId()).orElse(null);
    if (cart == null) {
      throw new AppException(ErrorCode.CART_EMPTY_FOR_PROMOTION);
    }
    List<CartResponse.CartItemView> items = cartItemRepository
        .findHydratedItemsByCartId(cart.getId())
        .stream()
        .map(cartMapper::mapMemberItem)
        .toList();
    if (items.isEmpty()) {
      throw new AppException(ErrorCode.CART_EMPTY_FOR_PROMOTION);
    }
    Promotion promotion = promotionRepository
        .findByCodeIgnoreCase(normalizedCode)
        .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND));
    long subtotal = items.stream().mapToLong(CartResponse.CartItemView::lineTotal).sum();
    CartResponse.AppliedPromotion applied = promotionEvaluator.validateForApply(promotion, subtotal);
    cart.applyPromotion(promotion);
    cartRepository.saveAndFlush(cart);
    return cartMapper.buildCartDetail(
        cart.getPublicId(), null, items, applied, null, cart.getUpdatedAt());
  }

  private CartResponse.CartDetail applyGuestPromotion(String rawCartToken, String normalizedCode) {
    String validToken = guestCartRedisRepository.validateOptionalToken(rawCartToken);
    if (validToken == null) {
      throw new AppException(ErrorCode.CART_EMPTY_FOR_PROMOTION);
    }
    GuestCartData current = guestCartRedisRepository
        .findAndTouch(validToken)
        .orElseThrow(() -> new AppException(ErrorCode.CART_EMPTY_FOR_PROMOTION));
    if (current.items().isEmpty()) {
      throw new AppException(ErrorCode.CART_EMPTY_FOR_PROMOTION);
    }
    List<CartResponse.CartItemView> items = hydrateGuestItems(current.items());
    Promotion promotion = promotionRepository
        .findByCodeIgnoreCase(normalizedCode)
        .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND));
    long subtotal = items.stream().mapToLong(CartResponse.CartItemView::lineTotal).sum();
    CartResponse.AppliedPromotion applied = promotionEvaluator.validateForApply(promotion, subtotal);
    Instant now = Instant.now();
    GuestCartData updated = new GuestCartData(promotion.getCode(), now, current.items());
    guestCartRedisRepository.save(validToken, updated);
    return cartMapper.buildCartDetail(null, validToken, items, applied, null, now);
  }

  private CartResponse.CartDetail hydrateMemberCart(Cart cart) {
    return hydrateMemberCart(cart, true);
  }

  private CartResponse.CartDetail hydrateMemberCart(Cart cart, boolean persistAutoClear) {
    List<CartResponse.CartItemView> items = cartItemRepository
        .findHydratedItemsByCartId(cart.getId())
        .stream()
        .map(cartMapper::mapMemberItem)
        .toList();

    if (items.isEmpty()) {
      if (persistAutoClear && cart.getAppliedPromotion() != null) {
        cart.applyPromotion(null);
        cartRepository.saveAndFlush(cart);
      }
      return cartMapper.buildCartDetail(
          cart.getPublicId(), null, items, null, null, cart.getUpdatedAt());
    }

    long subtotal = items.stream().mapToLong(CartResponse.CartItemView::lineTotal).sum();
    CartResponse.AppliedPromotion appliedPromotion = null;
    String promotionNotice = null;
    if (cart.getAppliedPromotion() != null) {
      CartPromotionEvaluator.EvaluationResult evaluation =
          promotionEvaluator.evaluateExisting(
              cart.getAppliedPromotion(), cart.getAppliedPromotion().getCode(), subtotal);
      appliedPromotion = evaluation.appliedPromotion();
      promotionNotice = evaluation.promotionNotice();
      if (persistAutoClear && evaluation.shouldClear()) {
        cart.applyPromotion(null);
        cartRepository.saveAndFlush(cart);
      }
    }

    return cartMapper.buildCartDetail(
        cart.getPublicId(), null, items, appliedPromotion, promotionNotice, cart.getUpdatedAt());
  }

  private CartResponse.CartDetail hydrateGuestCart(String validToken, GuestCartData data) {
    return hydrateGuestCart(validToken, data, true);
  }

  private CartResponse.CartDetail hydrateGuestCart(
      String validToken, GuestCartData data, boolean persistAutoClear) {
    List<CartResponse.CartItemView> items = hydrateGuestItems(data.items());
    if (items.isEmpty()) {
      if (persistAutoClear && data.appliedPromotionCode() != null) {
        guestCartRedisRepository.save(validToken, new GuestCartData(null, Instant.now(), List.of()));
      }
      return cartMapper.buildCartDetail(null, validToken, items, null, null, data.updatedAt());
    }

    long subtotal = items.stream().mapToLong(CartResponse.CartItemView::lineTotal).sum();
    CartResponse.AppliedPromotion appliedPromotion = null;
    String promotionNotice = null;
    if (data.appliedPromotionCode() != null && !data.appliedPromotionCode().isBlank()) {
      String storedCode = data.appliedPromotionCode().trim();
      Promotion promotion = promotionRepository.findByCodeIgnoreCase(storedCode).orElse(null);
      CartPromotionEvaluator.EvaluationResult evaluation =
          promotionEvaluator.evaluateExisting(promotion, storedCode, subtotal);
      appliedPromotion = evaluation.appliedPromotion();
      promotionNotice = evaluation.promotionNotice();
      if (persistAutoClear && evaluation.shouldClear()) {
        guestCartRedisRepository.save(
            validToken, new GuestCartData(null, Instant.now(), data.items()));
      }
    }

    return cartMapper.buildCartDetail(
        null, validToken, items, appliedPromotion, promotionNotice, data.updatedAt());
  }

  private List<CartResponse.CartItemView> hydrateGuestItems(List<GuestCartItem> guestItems) {
    if (guestItems.isEmpty()) {
      return List.of();
    }
    Set<String> variantPublicIds = new LinkedHashSet<>();
    for (GuestCartItem item : guestItems) {
      if (item.variantId() != null) {
        variantPublicIds.add(item.variantId().toString());
      }
    }
    Map<String, VariantHydrationRow> byPublicId = new HashMap<>();
    if (!variantPublicIds.isEmpty()) {
      for (VariantHydrationRow row :
          productVariantRepository.findHydrationByPublicIds(variantPublicIds)) {
        byPublicId.put(row.getVariantPublicId(), row);
      }
    }
    List<CartResponse.CartItemView> views = new ArrayList<>(guestItems.size());
    for (GuestCartItem item : guestItems) {
      VariantHydrationRow row = item.variantId() == null
          ? null
          : byPublicId.get(item.variantId().toString());
      views.add(cartMapper.mapGuestItem(item.itemId(), item.variantId(), item.quantity(), row));
    }
    return views;
  }

  private List<CartResponse.SavedItem> loadSavedItemsForUser(Long userId) {
    List<SavedItemHydrationRow> rows = wishlistRepository.findHydratedByUserId(userId);
    if (rows.isEmpty()) {
      return List.of();
    }
    Set<Long> productIdsNeedingFallback = new LinkedHashSet<>();
    for (SavedItemHydrationRow row : rows) {
      boolean productActive =
          !isDeleted(row.getProductDeleted()) && "ACTIVE".equals(row.getProductStatus());
      boolean needsFallback = row.getVariantId() == null || isDeleted(row.getVariantDeleted());
      if (productActive && needsFallback) {
        productIdsNeedingFallback.add(row.getProductId());
      }
    }

    Map<Long, VariantHydrationRow> fallbackByProductId = new HashMap<>();
    if (!productIdsNeedingFallback.isEmpty()) {
      for (VariantHydrationRow candidate :
          productVariantRepository.findFallbackVariantsByProductIds(productIdsNeedingFallback)) {
        fallbackByProductId.putIfAbsent(candidate.getProductId(), candidate);
      }
    }

    List<CartResponse.SavedItem> result = new ArrayList<>(rows.size());
    for (SavedItemHydrationRow row : rows) {
      result.add(cartMapper.mapSavedItem(row, fallbackByProductId.get(row.getProductId())));
    }
    return result;
  }

  private CartResponse.SavedItem mapSingleSavedItem(SavedItemHydrationRow row) {
    VariantHydrationRow fallback = null;
    boolean productActive =
        !isDeleted(row.getProductDeleted()) && "ACTIVE".equals(row.getProductStatus());
    boolean needsFallback = row.getVariantId() == null || isDeleted(row.getVariantDeleted());
    if (productActive && needsFallback) {
      List<VariantHydrationRow> candidates =
          productVariantRepository.findFallbackVariantsByProductIds(List.of(row.getProductId()));
      if (!candidates.isEmpty()) {
        fallback = candidates.get(0);
      }
    }
    return cartMapper.mapSavedItem(row, fallback);
  }

  private VariantHydrationRow resolveMoveToCartVariant(
      SavedItemHydrationRow savedRow, CartRequest.MoveToCart request) {
    if (request != null && request.variantId() != null) {
      VariantHydrationRow requested = productVariantRepository
          .findHydrationByPublicId(request.variantId().toString())
          .orElseThrow(() -> new AppException(ErrorCode.VARIANT_UNAVAILABLE));
      if (!Objects.equals(requested.getProductId(), savedRow.getProductId())
          || isVariantUnavailable(requested)) {
        throw new AppException(ErrorCode.VARIANT_UNAVAILABLE);
      }
      return requested;
    }
    if (savedRow.getVariantId() != null && !isDeleted(savedRow.getVariantDeleted())) {
      VariantHydrationRow savedVariant = productVariantRepository
          .findHydrationByPublicId(savedRow.getVariantPublicId())
          .orElseThrow(() -> new AppException(ErrorCode.VARIANT_UNAVAILABLE));
      if (isVariantUnavailable(savedVariant)) {
        throw new AppException(ErrorCode.VARIANT_UNAVAILABLE);
      }
      return savedVariant;
    }
    List<VariantHydrationRow> fallbacks =
        productVariantRepository.findFallbackVariantsByProductIds(List.of(savedRow.getProductId()));
    for (VariantHydrationRow candidate : fallbacks) {
      if (!isVariantUnavailable(candidate) && safeStock(candidate.getStockQty()) > 0) {
        return candidate;
      }
    }
    throw insufficientStock(0);
  }

  private VariantHydrationRow requireAvailableVariant(UUID variantPublicId) {
    VariantHydrationRow variant = productVariantRepository
        .findHydrationByPublicId(variantPublicId.toString())
        .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_FOUND));
    if (isVariantUnavailable(variant)) {
      throw new AppException(ErrorCode.VARIANT_UNAVAILABLE);
    }
    return variant;
  }

  private Cart getOrCreateMemberCart(User user) {
    return cartRepository
        .findWithPromotionByUserId(user.getId())
        .orElseGet(() -> cartRepository.saveAndFlush(Cart.forUser(user)));
  }

  private User requireUser(UUID userPublicId) {
    return userRepository
        .findByPublicId(userPublicId)
        .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
  }

  private User requireUserForUpdate(UUID userPublicId) {
    return userRepository
        .findByPublicIdForUpdate(userPublicId)
        .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
  }

  private static int validateQuantity(Integer quantity) {
    if (quantity == null || quantity < MIN_QUANTITY || quantity > MAX_QUANTITY) {
      throw new AppException(ErrorCode.CART_QUANTITY_INVALID);
    }
    return quantity;
  }

  private static boolean isDeleted(Integer flag) {
    return flag != null && flag != 0;
  }

  private static boolean isVariantUnavailable(VariantHydrationRow row) {
    return isDeleted(row.getVariantDeleted())
        || isDeleted(row.getProductDeleted())
        || !"ACTIVE".equals(row.getProductStatus());
  }

  private static int safeStock(Integer stockQty) {
    return stockQty == null ? 0 : Math.max(0, stockQty);
  }

  private static AppException insufficientStock(int availableStock) {
    return new AppException(
        ErrorCode.INSUFFICIENT_STOCK,
        ErrorCode.INSUFFICIENT_STOCK.defaultMessage(),
        "available_stock=" + availableStock);
  }

  private static final class ExistingMemberItem {
    private final Long cartItemId;
    private int quantity;

    private ExistingMemberItem(Long cartItemId, int quantity) {
      this.cartItemId = cartItemId;
      this.quantity = quantity;
    }
  }
}
