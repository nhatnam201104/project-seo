package com.projectsale.api.cart.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.projectsale.api.cart.dto.CartItemIssue;
import com.projectsale.api.cart.dto.CartRequest;
import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.api.cart.dto.SavedItemStatus;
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
import com.projectsale.api.promotion.repository.PromotionTargetRepository;
import com.projectsale.api.promotion.repository.PromotionUsageRepository;
import com.projectsale.api.user.repository.UserRepository;
import com.projectsale.api.wishlist.repository.WishlistRepository;
import com.projectsale.api.wishlist.repository.WishlistRepository.SavedItemHydrationRow;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Brand;
import com.projectsale.entity.Cart;
import com.projectsale.entity.CartItem;
import com.projectsale.entity.Category;
import com.projectsale.entity.Product;
import com.projectsale.entity.ProductVariant;
import com.projectsale.entity.Promotion;
import com.projectsale.entity.User;
import com.projectsale.entity.Wishlist;
import com.projectsale.enums.PromotionScopeTypeEnum;
import com.projectsale.enums.PromotionTypeEnum;
import com.projectsale.enums.PromotionUsageStatusEnum;
import com.projectsale.enums.StatusEnum;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.annotation.Transactional;

class CartServiceTest {

  private static final String GUEST_TOKEN = "550e8400-e29b-41d4-a716-446655440000";
  private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");

  private CartRepository cartRepository;
  private CartItemRepository cartItemRepository;
  private GuestCartRedisRepository guestCartRedisRepository;
  private ProductVariantRepository productVariantRepository;
  private ProductRepository productRepository;
  private PromotionRepository promotionRepository;
  private PromotionTargetRepository promotionTargetRepository;
  private PromotionUsageRepository promotionUsageRepository;
  private WishlistRepository wishlistRepository;
  private UserRepository userRepository;
  private CartService cartService;

  @BeforeEach
  void setUp() {
    cartRepository = mock(CartRepository.class);
    cartItemRepository = mock(CartItemRepository.class);
    guestCartRedisRepository = mock(GuestCartRedisRepository.class);
    productVariantRepository = mock(ProductVariantRepository.class);
    productRepository = mock(ProductRepository.class);
    promotionRepository = mock(PromotionRepository.class);
    promotionTargetRepository = mock(PromotionTargetRepository.class);
    promotionUsageRepository = mock(PromotionUsageRepository.class);
    wishlistRepository = mock(WishlistRepository.class);
    userRepository = mock(UserRepository.class);
    CartMapper mapper = new CartMapper();
    CartPromotionEvaluator evaluator =
        new CartPromotionEvaluator(Clock.fixed(NOW, ZoneOffset.UTC));
    cartService = new CartService(
        cartRepository,
        cartItemRepository,
        guestCartRedisRepository,
        productVariantRepository,
        productRepository,
        promotionRepository,
        wishlistRepository,
        userRepository,
        mapper,
        evaluator,
        promotionTargetRepository,
        promotionUsageRepository);
  }

  @Test
  void guestEmptyReadReturnsEmptyWithoutCreatingRedisKey() {
    when(guestCartRedisRepository.validateOptionalToken(null)).thenReturn(null);

    CartResponse.CartDetail detail = cartService.getCart(null, null);
    CartResponse.CartSummary summary = cartService.getSummary(null, null);

    assertThat(detail.cartToken()).isNull();
    assertThat(detail.items()).isEmpty();
    assertThat(detail.canCheckout()).isFalse();
    assertThat(summary.totalQuantity()).isZero();
    assertThat(summary.cartToken()).isNull();
    verify(guestCartRedisRepository, never()).save(any(), any());
  }

  @Test
  void guestAddItemGeneratesTokenAndHydratesLivePriceAndNormalizedSize() {
    UUID variantId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();
    VariantHydrationRow variant = stubVariant(
        10L, variantId, 100L, productId, "gong-kinh-tron", "Gọng kính tròn", "Atelier",
        "/landing/a.webp", "SKU-1", "Đen bóng", "48\u25A120", "Acetate", "Tròng xanh",
        new BigDecimal("1290000.00"), 10, "ACTIVE", 0, 0);

    when(productVariantRepository.findHydrationByPublicId(variantId.toString()))
        .thenReturn(Optional.of(variant));
    when(guestCartRedisRepository.validateOptionalToken(null)).thenReturn(null);
    when(guestCartRedisRepository.generateToken()).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.empty());
    when(productVariantRepository.findHydrationByPublicIds(anyCollection()))
        .thenReturn(List.of(variant));

    CartResponse.CartDetail result =
        cartService.addItem(null, null, new CartRequest.AddItem(variantId, 2));

    assertThat(result.cartToken()).isEqualTo(GUEST_TOKEN);
    assertThat(result.itemCount()).isEqualTo(1);
    assertThat(result.totalQuantity()).isEqualTo(2);
    assertThat(result.subtotal()).isEqualTo(2580000L);
    assertThat(result.estimatedTotal()).isEqualTo(2580000L);
    assertThat(result.canCheckout()).isTrue();
    assertThat(result.items().get(0).size()).isEqualTo("48\u201320");
    assertThat(result.items().get(0).variantLabel())
        .isEqualTo("Đen bóng / 48\u201320 / Tròng xanh");
    verify(guestCartRedisRepository).save(eq(GUEST_TOKEN), any(GuestCartData.class));
  }

  @Test
  void addItemRejectsInvalidQuantityStockOverflowAndFiftyItemLimit() {
    UUID variantId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();
    UUID userPublicId = UUID.randomUUID();

    assertThatThrownBy(() -> cartService.addItem(null, null, new CartRequest.AddItem(variantId, 0)))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.CART_QUANTITY_INVALID));

    assertThatThrownBy(() -> cartService.addItem(null, null, new CartRequest.AddItem(variantId, 100)))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.CART_QUANTITY_INVALID));

    VariantHydrationRow limited = stubVariant(
        10L, variantId, 100L, productId, "slug", "Name", "Brand", "/img.webp", "SKU-1",
        "Đen", "48-20", "Acetate", null, new BigDecimal("1290000.00"), 3, "ACTIVE", 0, 0);
    when(productVariantRepository.findHydrationByPublicId(variantId.toString()))
        .thenReturn(Optional.of(limited));
    when(guestCartRedisRepository.validateOptionalToken(null)).thenReturn(null);
    when(guestCartRedisRepository.generateToken()).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> cartService.addItem(null, null, new CartRequest.AddItem(variantId, 4)))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> {
              assertThat(ex.errorCode()).isEqualTo(ErrorCode.INSUFFICIENT_STOCK);
              assertThat(ex.detailMessage()).isEqualTo("available_stock=3");
            });

    User user = stubUser(1L, userPublicId);
    Cart cart = stubCart(11L, UUID.randomUUID(), null);
    when(userRepository.findByPublicIdForUpdate(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findRowByCartIdAndVariantId(11L, 10L)).thenReturn(Optional.empty());
    when(cartItemRepository.countByCartId(11L)).thenReturn(50L);

    assertThatThrownBy(
        () -> cartService.addItem(userPublicId, null, new CartRequest.AddItem(variantId, 1)))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.CART_ITEM_LIMIT_EXCEEDED));
  }

  @Test
  void memberCartHydratesExceedsStockOutOfStockAndSoftDeletedIssuesAndDisablesCheckout() {
    UUID userPublicId = UUID.randomUUID();
    UUID cartPublicId = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Cart cart = stubCart(11L, cartPublicId, null);

    CartItemHydrationRow exceeds = stubMemberItemRow(
        1L, UUID.randomUUID(), 5, 10L, UUID.randomUUID(), 100L, UUID.randomUUID(),
        "p-1", "Kính A", "Brand", "/a.webp", "S1", "Đen", "48\u25A120", "Acetate", null,
        new BigDecimal("1000000"), 2, "ACTIVE", 0, 0);
    CartItemHydrationRow outOfStock = stubMemberItemRow(
        2L, UUID.randomUUID(), 1, 11L, UUID.randomUUID(), 101L, UUID.randomUUID(),
        "p-2", "Kính B", "Brand", "/b.webp", "S2", "Nâu", "50\u25A120", "Titan", null,
        new BigDecimal("1500000"), 0, "ACTIVE", 0, 0);
    CartItemHydrationRow softDeleted = stubMemberItemRow(
        3L, UUID.randomUUID(), 1, 12L, UUID.randomUUID(), 102L, UUID.randomUUID(),
        "p-3", "Kính C", "Brand", "/c.webp", "S3", "Xám", "52\u25A120", "Titan", null,
        new BigDecimal("900000"), 5, "ACTIVE", 1, 0);

    when(userRepository.findByPublicId(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findHydratedItemsByCartId(11L))
        .thenReturn(List.of(exceeds, outOfStock, softDeleted));

    CartResponse.CartDetail detail = cartService.getCart(userPublicId, null);

    assertThat(detail.id()).isEqualTo(cartPublicId);
    assertThat(detail.cartToken()).isNull();
    assertThat(detail.hasIssues()).isTrue();
    assertThat(detail.canCheckout()).isFalse();
    assertThat(detail.items()).hasSize(3);
    assertThat(detail.items().get(0).issue()).isEqualTo(CartItemIssue.EXCEEDS_STOCK);
    assertThat(detail.items().get(0).availableStock()).isEqualTo(2);
    assertThat(detail.items().get(0).issueMessage()).contains("2");
    assertThat(detail.items().get(1).issue()).isEqualTo(CartItemIssue.OUT_OF_STOCK);
    assertThat(detail.items().get(1).availableStock()).isZero();
    assertThat(detail.items().get(2).issue()).isEqualTo(CartItemIssue.UNAVAILABLE);
    assertThat(detail.items().get(2).availableStock()).isZero();
  }

  @Test
  void memberCartAutoRemovesPromotionWhenSubtotalDropsBelowMinimum() {
    UUID userPublicId = UUID.randomUUID();
    UUID cartPublicId = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Promotion promo = stubPromotion(
        "SALE10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("1000000.00"));
    Cart cart = stubCart(11L, cartPublicId, promo);
    CartItemHydrationRow row = stubMemberItemRow(
        1L, UUID.randomUUID(), 1, 10L, UUID.randomUUID(), 100L, UUID.randomUUID(),
        "p-1", "Kính A", "Brand", "/a.webp", "S1", "Đen", "48-20", "Acetate", null,
        new BigDecimal("800000"), 5, "ACTIVE", 0, 0);

    when(userRepository.findByPublicId(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findHydratedItemsByCartId(11L)).thenReturn(List.of(row));

    CartResponse.CartDetail detail = cartService.getCart(userPublicId, null);

    assertThat(detail.appliedPromotion()).isNull();
    assertThat(detail.discountAmount()).isZero();
    assertThat(detail.estimatedTotal()).isEqualTo(800000L);
    assertThat(detail.promotionNotice()).contains("SALE10").contains("1.000.000 ₫");
    verify(cart).applyPromotion(null);
    verify(cartRepository).saveAndFlush(cart);
  }

  @Test
  void memberSummaryDoesNotClearIneligiblePromotionSoGetCartPreservesNotice() throws Exception {
    Method getSummaryMethod = CartService.class.getMethod("getSummary", UUID.class, String.class);
    Transactional transactional = getSummaryMethod.getAnnotation(Transactional.class);
    assertThat(transactional).isNotNull();
    assertThat(transactional.readOnly()).isTrue();

    UUID userPublicId = UUID.randomUUID();
    UUID cartPublicId = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Promotion promo = stubPromotion(
        "SALE10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("1000000.00"));
    Cart cart = stubCart(11L, cartPublicId, promo);
    CartItemHydrationRow row = stubMemberItemRow(
        1L, UUID.randomUUID(), 1, 10L, UUID.randomUUID(), 100L, UUID.randomUUID(),
        "p-1", "Kính A", "Brand", "/a.webp", "S1", "Đen", "48-20", "Acetate", null,
        new BigDecimal("800000"), 5, "ACTIVE", 0, 0);

    when(userRepository.findByPublicId(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findHydratedItemsByCartId(11L)).thenReturn(List.of(row));

    CartResponse.CartSummary summary = cartService.getSummary(userPublicId, null);

    assertThat(summary.cartToken()).isNull();
    assertThat(summary.itemCount()).isEqualTo(1);
    assertThat(summary.totalQuantity()).isEqualTo(1);
    assertThat(summary.estimatedTotal()).isEqualTo(800000L);
    assertThat(summary.canCheckout()).isTrue();
    verify(cart, never()).applyPromotion(nullable(Promotion.class));
    verify(cartRepository, never()).saveAndFlush(any());

    CartResponse.CartDetail detail = cartService.getCart(userPublicId, null);

    assertThat(detail.appliedPromotion()).isNull();
    assertThat(detail.discountAmount()).isZero();
    assertThat(detail.estimatedTotal()).isEqualTo(800000L);
    assertThat(detail.promotionNotice()).contains("SALE10").contains("1.000.000 ₫");
    verify(cart).applyPromotion(null);
    verify(cartRepository).saveAndFlush(cart);
  }

  @Test
  void guestSummaryDoesNotClearIneligiblePromotionSoGetCartPreservesNotice() {
    UUID itemId = UUID.randomUUID();
    UUID variantId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();
    Promotion promo = stubPromotion(
        "SALE10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("1000000.00"));
    GuestCartData guestData = new GuestCartData(
        "SALE10",
        NOW,
        List.of(new GuestCartItem(itemId, variantId, 1, NOW)));
    VariantHydrationRow variant = stubVariant(
        10L, variantId, 100L, productId, "p-1", "Kính A", "Brand", "/a.webp", "S1",
        "Đen", "48-20", "Acetate", null, new BigDecimal("800000"), 5, "ACTIVE", 0, 0);

    when(guestCartRedisRepository.validateOptionalToken(GUEST_TOKEN)).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.of(guestData));
    when(productVariantRepository.findHydrationByPublicIds(anyCollection()))
        .thenReturn(List.of(variant));
    when(promotionRepository.findByCodeIgnoreCaseAndDeletedAtIsNull("SALE10"))
        .thenReturn(Optional.of(promo));

    CartResponse.CartSummary summary = cartService.getSummary(null, GUEST_TOKEN);

    assertThat(summary.cartToken()).isEqualTo(GUEST_TOKEN);
    assertThat(summary.itemCount()).isEqualTo(1);
    assertThat(summary.totalQuantity()).isEqualTo(1);
    assertThat(summary.estimatedTotal()).isEqualTo(800000L);
    assertThat(summary.canCheckout()).isTrue();
    verify(guestCartRedisRepository, never()).save(any(), any());

    CartResponse.CartDetail detail = cartService.getCart(null, GUEST_TOKEN);

    assertThat(detail.appliedPromotion()).isNull();
    assertThat(detail.discountAmount()).isZero();
    assertThat(detail.estimatedTotal()).isEqualTo(800000L);
    assertThat(detail.promotionNotice()).contains("SALE10").contains("1.000.000 ₫");
    ArgumentCaptor<GuestCartData> savedCaptor = ArgumentCaptor.forClass(GuestCartData.class);
    verify(guestCartRedisRepository).save(eq(GUEST_TOKEN), savedCaptor.capture());
    assertThat(savedCaptor.getValue().appliedPromotionCode()).isNull();
  }

  @Test
  void summaryWithEmptyItemsDoesNotPersistAutoClearForMemberOrGuest() {
    UUID userPublicId = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Promotion promo = stubPromotion(
        "SALE10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("1000000.00"));
    Cart cart = stubCart(11L, UUID.randomUUID(), promo);

    when(userRepository.findByPublicId(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findHydratedItemsByCartId(11L)).thenReturn(List.of());

    CartResponse.CartSummary memberSummary = cartService.getSummary(userPublicId, null);
    assertThat(memberSummary.itemCount()).isZero();
    assertThat(memberSummary.estimatedTotal()).isZero();
    verify(cart, never()).applyPromotion(nullable(Promotion.class));
    verify(cartRepository, never()).saveAndFlush(any());

    GuestCartData emptyGuestWithPromo = new GuestCartData("SALE10", NOW, List.of());
    when(guestCartRedisRepository.validateOptionalToken(GUEST_TOKEN)).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN))
        .thenReturn(Optional.of(emptyGuestWithPromo));

    CartResponse.CartSummary guestSummary = cartService.getSummary(null, GUEST_TOKEN);
    assertThat(guestSummary.itemCount()).isZero();
    assertThat(guestSummary.estimatedTotal()).isZero();
    verify(guestCartRedisRepository, never()).save(any(), any());
  }

  @Test
  void mergeGuestCartCombinesCapsSkipsPreservesMemberPromoAndDeletesRedisKey() {
    UUID userPublicId = UUID.randomUUID();
    UUID cartPublicId = UUID.randomUUID();
    UUID varA = UUID.randomUUID();
    UUID varB = UUID.randomUUID();
    UUID varC = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Promotion guestPromo = stubPromotion(
        "GUEST10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("1000000.00"));
    Cart cart = stubCart(11L, cartPublicId, null);

    GuestCartData guestData = new GuestCartData(
        "GUEST10",
        NOW,
        List.of(
            new GuestCartItem(UUID.randomUUID(), varA, 2, NOW),
            new GuestCartItem(UUID.randomUUID(), varB, 4, NOW),
            new GuestCartItem(UUID.randomUUID(), varC, 1, NOW)));

    VariantHydrationRow rowA = stubVariant(
        101L, varA, 10L, UUID.randomUUID(), "a", "A", "B", "/a.webp", "SA", "Đen", "48-20",
        "Ac", null, new BigDecimal("500000"), 3, "ACTIVE", 0, 0);
    VariantHydrationRow rowB = stubVariant(
        102L, varB, 11L, UUID.randomUUID(), "b", "B", "B", "/b.webp", "SB", "Nâu", "50-20",
        "Ac", null, new BigDecimal("600000"), 3, "ACTIVE", 0, 0);
    VariantHydrationRow rowC = stubVariant(
        103L, varC, 12L, UUID.randomUUID(), "c", "C", "B", "/c.webp", "SC", "Xám", "52-20",
        "Ac", null, new BigDecimal("700000"), 0, "ACTIVE", 0, 0);

    CartItemHydrationRow existingMemberA = stubMemberItemRow(
        501L, UUID.randomUUID(), 2, 101L, varA, 10L, UUID.randomUUID(), "a", "A", "B",
        "/a.webp", "SA", "Đen", "48-20", "Ac", null, new BigDecimal("500000"), 3, "ACTIVE", 0, 0);
    CartItemHydrationRow mergedMemberA = stubMemberItemRow(
        501L, UUID.randomUUID(), 3, 101L, varA, 10L, UUID.randomUUID(), "a", "A", "B",
        "/a.webp", "SA", "Đen", "48-20", "Ac", null, new BigDecimal("500000"), 3, "ACTIVE", 0, 0);
    CartItemHydrationRow mergedMemberB = stubMemberItemRow(
        502L, UUID.randomUUID(), 3, 102L, varB, 11L, UUID.randomUUID(), "b", "B", "B",
        "/b.webp", "SB", "Nâu", "50-20", "Ac", null, new BigDecimal("600000"), 3, "ACTIVE", 0, 0);

    when(guestCartRedisRepository.validateOptionalToken(GUEST_TOKEN)).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.of(guestData));
    when(userRepository.findByPublicIdForUpdate(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(productVariantRepository.findHydrationByPublicIds(anyCollection()))
        .thenReturn(List.of(rowA, rowB, rowC));
    when(cartItemRepository.findHydratedItemsByCartId(11L))
        .thenReturn(List.of(existingMemberA))
        .thenReturn(List.of(mergedMemberA, mergedMemberB))
        .thenReturn(List.of(mergedMemberA, mergedMemberB));
    ProductVariant variantBRef = mock(ProductVariant.class);
    when(productVariantRepository.getReferenceById(102L)).thenReturn(variantBRef);
    CartItem savedB = mock(CartItem.class);
    when(savedB.getId()).thenReturn(502L);
    when(cartItemRepository.saveAndFlush(any(CartItem.class))).thenReturn(savedB);
    when(promotionRepository.findByCodeIgnoreCaseAndDeletedAtIsNull("GUEST10"))
        .thenReturn(Optional.of(guestPromo));

    CartResponse.MergeResult result = cartService.mergeGuestCart(userPublicId, GUEST_TOKEN);

    assertThat(result.mergedItemsCount()).isEqualTo(2);
    assertThat(result.adjustedItemsCount()).isEqualTo(2);
    assertThat(result.skippedItemsCount()).isEqualTo(1);
    verify(cartItemRepository).updateQuantityById(eq(501L), eq(3), any(Instant.class));
    ArgumentCaptor<CartItem> createdCaptor = ArgumentCaptor.forClass(CartItem.class);
    verify(cartItemRepository).saveAndFlush(createdCaptor.capture());
    assertThat(createdCaptor.getValue().getQuantity()).isEqualTo(3);
    verify(cart).applyPromotion(guestPromo);
    verify(guestCartRedisRepository).delete(GUEST_TOKEN);
  }

  @Test
  void saveForLaterMoveToCartAndFallbackSavedItemsHandleStockAndNullVariant() {
    UUID userPublicId = UUID.randomUUID();
    UUID itemPublicId = UUID.randomUUID();
    UUID productPublicId = UUID.randomUUID();
    UUID variantPublicId = UUID.randomUUID();
    UUID wishlistPublicId = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Cart cart = stubCart(11L, UUID.randomUUID(), null);

    CartItemHydrationRow itemRow = stubMemberItemRow(
        50L, itemPublicId, 1, 100L, variantPublicId, 200L, productPublicId,
        "gong-a", "Gọng A", "Brand", "/a.webp", "SA", "Đen", "48\u25A120", "Ac", "Tròng",
        new BigDecimal("1200000"), 5, "ACTIVE", 0, 0);
    SavedItemHydrationRow savedRowWithNullVariant = stubSavedRow(
        70L, wishlistPublicId, 200L, productPublicId, "gong-a", "Gọng A", "Brand", "/a.webp",
        new BigDecimal("1100000"), "ACTIVE", 0, null, null, null, null, null, null, null, null, 0,
        NOW);
    VariantHydrationRow fallbackVariant = stubVariant(
        101L, variantPublicId, 200L, productPublicId, "gong-a", "Gọng A", "Brand", "/a.webp",
        "SA-LOW", "Nâu", "50\u25A120", "Ac", null, new BigDecimal("1100000"), 4, "ACTIVE", 0, 0);

    when(userRepository.findByPublicIdForUpdate(userPublicId)).thenReturn(Optional.of(user));
    when(userRepository.findByPublicId(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findHydratedItemByCartIdAndPublicId(11L, itemPublicId.toString()))
        .thenReturn(Optional.of(itemRow));
    when(wishlistRepository.findIdByUserIdAndProductId(1L, 200L)).thenReturn(Optional.empty());
    when(productRepository.getReferenceById(200L)).thenReturn(mock(Product.class));
    when(productVariantRepository.getReferenceById(100L)).thenReturn(mock(ProductVariant.class));
    when(cartItemRepository.findHydratedItemsByCartId(11L)).thenReturn(List.of());
    when(wishlistRepository.findHydratedByUserIdAndProductPublicId(1L, productPublicId.toString()))
        .thenReturn(Optional.of(savedRowWithNullVariant));
    when(wishlistRepository.findHydratedByUserId(1L)).thenReturn(List.of(savedRowWithNullVariant));
    when(productVariantRepository.findFallbackVariantsByProductIds(anyCollection()))
        .thenReturn(List.of(fallbackVariant));

    CartResponse.SaveForLaterResult savedResult = cartService.saveForLater(userPublicId, itemPublicId);
    assertThat(savedResult.cart().items()).isEmpty();
    assertThat(savedResult.savedItem().status()).isEqualTo(SavedItemStatus.AVAILABLE);
    assertThat(savedResult.savedItem().variantId()).isEqualTo(variantPublicId);
    assertThat(savedResult.savedItem().size()).isEqualTo("50\u201320");
    verify(wishlistRepository).saveAndFlush(any(Wishlist.class));
    verify(cartItemRepository).deleteItemById(50L);

    List<CartResponse.SavedItem> savedList = cartService.getSavedItems(userPublicId);
    assertThat(savedList).hasSize(1);
    assertThat(savedList.get(0).unitPrice()).isEqualTo(1100000L);

    VariantHydrationRow outOfStockVariant = stubVariant(
        101L, variantPublicId, 200L, productPublicId, "gong-a", "Gọng A", "Brand", "/a.webp",
        "SA-LOW", "Nâu", "50-20", "Ac", null, new BigDecimal("1100000"), 0, "ACTIVE", 0, 0);
    when(productVariantRepository.findFallbackVariantsByProductIds(anyCollection()))
        .thenReturn(List.of(outOfStockVariant));

    assertThatThrownBy(() -> cartService.moveSavedToCart(userPublicId, productPublicId, null))
        .isInstanceOfSatisfying(
            AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.INSUFFICIENT_STOCK));
    verify(wishlistRepository, never()).deleteWishlistById(70L);

    when(productVariantRepository.findFallbackVariantsByProductIds(anyCollection()))
        .thenReturn(List.of(fallbackVariant));
    when(cartItemRepository.findRowByCartIdAndVariantId(11L, 101L)).thenReturn(Optional.empty());
    when(cartItemRepository.countByCartId(11L)).thenReturn(0L);
    when(productVariantRepository.getReferenceById(101L)).thenReturn(mock(ProductVariant.class));
    when(wishlistRepository.findHydratedByUserId(1L)).thenReturn(List.of());

    CartResponse.MoveToCartResult moved =
        cartService.moveSavedToCart(userPublicId, productPublicId, new CartRequest.MoveToCart(null, 2));
    assertThat(moved.savedItems()).isEmpty();
    verify(wishlistRepository).deleteWishlistById(70L);
    verify(cartItemRepository, never()).updateQuantityById(any(), anyInt(), any());
  }

  private static User stubUser(Long id, UUID publicId) {
    User user = mock(User.class);
    when(user.getId()).thenReturn(id);
    when(user.getPublicId()).thenReturn(publicId);
    return user;
  }

  private static Cart stubCart(Long id, UUID publicId, Promotion promo) {
    Cart cart = mock(Cart.class);
    when(cart.getId()).thenReturn(id);
    when(cart.getPublicId()).thenReturn(publicId);
    when(cart.getAppliedPromotion()).thenReturn(promo);
    when(cart.getUpdatedAt()).thenReturn(NOW);
    return cart;
  }

  private static Promotion stubPromotion(
      String code, PromotionTypeEnum type, BigDecimal value, BigDecimal minValue) {
    Promotion promo = mock(Promotion.class);
    when(promo.getId()).thenReturn(901L);
    when(promo.getCode()).thenReturn(code);
    when(promo.getName()).thenReturn("Promo " + code);
    when(promo.getType()).thenReturn(type);
    when(promo.getValue()).thenReturn(value);
    when(promo.getMaxDiscount()).thenReturn(null);
    when(promo.getMinValue()).thenReturn(minValue);
    when(promo.getStatus()).thenReturn(StatusEnum.ACTIVE);
    when(promo.getUsageLimit()).thenReturn(null);
    when(promo.getUsedCount()).thenReturn(0);
    when(promo.getPerUserLimit()).thenReturn(null);
    when(promo.getScopeType()).thenReturn(PromotionScopeTypeEnum.ALL);
    when(promo.getDeletedAt()).thenReturn(null);
    return promo;
  }

  private static VariantHydrationRow stubVariant(
      Long variantId,
      UUID variantPublicId,
      Long productId,
      UUID productPublicId,
      String slug,
      String name,
      String brandName,
      String thumbnailUrl,
      String sku,
      String color,
      String size,
      String material,
      String lensOption,
      BigDecimal price,
      Integer stockQty,
      String productStatus,
      Integer variantDeleted,
      Integer productDeleted) {
    VariantHydrationRow row = mock(VariantHydrationRow.class);
    when(row.getVariantId()).thenReturn(variantId);
    when(row.getVariantPublicId()).thenReturn(variantPublicId.toString());
    when(row.getProductId()).thenReturn(productId);
    when(row.getProductPublicId()).thenReturn(productPublicId.toString());
    when(row.getProductSlug()).thenReturn(slug);
    when(row.getProductName()).thenReturn(name);
    when(row.getBrandName()).thenReturn(brandName);
    when(row.getThumbnailUrl()).thenReturn(thumbnailUrl);
    when(row.getSku()).thenReturn(sku);
    when(row.getColor()).thenReturn(color);
    when(row.getSize()).thenReturn(size);
    when(row.getMaterial()).thenReturn(material);
    when(row.getLensOption()).thenReturn(lensOption);
    when(row.getPrice()).thenReturn(price);
    when(row.getStockQty()).thenReturn(stockQty);
    when(row.getProductStatus()).thenReturn(productStatus);
    when(row.getVariantDeleted()).thenReturn(variantDeleted);
    when(row.getProductDeleted()).thenReturn(productDeleted);
    return row;
  }

  private static CartItemHydrationRow stubMemberItemRow(
      Long cartItemId,
      UUID itemPublicId,
      Integer quantity,
      Long variantId,
      UUID variantPublicId,
      Long productId,
      UUID productPublicId,
      String slug,
      String name,
      String brandName,
      String thumbnailUrl,
      String sku,
      String color,
      String size,
      String material,
      String lensOption,
      BigDecimal price,
      Integer stockQty,
      String productStatus,
      Integer variantDeleted,
      Integer productDeleted) {
    CartItemHydrationRow row = mock(CartItemHydrationRow.class);
    when(row.getCartItemId()).thenReturn(cartItemId);
    when(row.getItemPublicId()).thenReturn(itemPublicId.toString());
    when(row.getQuantity()).thenReturn(quantity);
    when(row.getVariantId()).thenReturn(variantId);
    when(row.getVariantPublicId()).thenReturn(variantPublicId.toString());
    when(row.getProductId()).thenReturn(productId);
    when(row.getProductPublicId()).thenReturn(productPublicId.toString());
    when(row.getProductSlug()).thenReturn(slug);
    when(row.getProductName()).thenReturn(name);
    when(row.getBrandName()).thenReturn(brandName);
    when(row.getThumbnailUrl()).thenReturn(thumbnailUrl);
    when(row.getSku()).thenReturn(sku);
    when(row.getColor()).thenReturn(color);
    when(row.getSize()).thenReturn(size);
    when(row.getMaterial()).thenReturn(material);
    when(row.getLensOption()).thenReturn(lensOption);
    when(row.getPrice()).thenReturn(price);
    when(row.getStockQty()).thenReturn(stockQty);
    when(row.getProductStatus()).thenReturn(productStatus);
    when(row.getVariantDeleted()).thenReturn(variantDeleted);
    when(row.getProductDeleted()).thenReturn(productDeleted);
    return row;
  }

  @Test
  void saveProductCreatesAndUpsertsWishlistIdempotentlyAndValidatesProductAndVariant() {
    UUID userPublicId = UUID.randomUUID();
    User user = new User();
    user.setId(50L);
    user.setPublicId(userPublicId);
    when(userRepository.findByPublicIdForUpdate(userPublicId)).thenReturn(Optional.of(user));

    Brand activeBrand = new Brand();
    activeBrand.setId(1L);
    activeBrand.setStatus(StatusEnum.ACTIVE);
    Category activeCategory = new Category();
    activeCategory.setId(2L);
    activeCategory.setPath("/1/2/");
    activeCategory.setStatus(StatusEnum.ACTIVE);

    UUID productPublicId = UUID.randomUUID();
    Product activeProduct = new Product();
    activeProduct.setId(100L);
    activeProduct.setPublicId(productPublicId);
    activeProduct.setStatus(StatusEnum.ACTIVE);
    activeProduct.setBrand(activeBrand);
    activeProduct.setCategory(activeCategory);

    UUID variantPublicId = UUID.randomUUID();
    ProductVariant matchingVariant = new ProductVariant();
    matchingVariant.setId(300L);
    matchingVariant.setPublicId(variantPublicId);
    matchingVariant.setProduct(activeProduct);

    when(productRepository.findByPublicIdAndDeletedAtIsNull(productPublicId))
        .thenReturn(Optional.of(activeProduct));
    when(productRepository.hasHiddenCategoryAncestor(2L, "/1/2/")).thenReturn(false);
    when(productVariantRepository.findByPublicId(variantPublicId))
        .thenReturn(Optional.of(matchingVariant));

    UUID wishlistPublicId = UUID.randomUUID();
    SavedItemHydrationRow hydrated = stubSavedRow(
        900L, wishlistPublicId, 100L, productPublicId, "gong-kinh-tron", "Gọng kính tròn",
        "Atelier Mira", "/landing/a.webp", BigDecimal.valueOf(1290000L), "ACTIVE", 0,
        300L, variantPublicId, "PS-1", "Đen", "48\u25A120", "Chỉ gọng",
        BigDecimal.valueOf(1290000L), 8, 0, NOW);
    when(wishlistRepository.findIdByUserIdAndProductId(50L, 100L)).thenReturn(Optional.empty());
    when(wishlistRepository.findHydratedByUserIdAndProductPublicId(50L, productPublicId.toString()))
        .thenReturn(Optional.of(hydrated));

    CartResponse.SavedItem created = cartService.saveProduct(
        userPublicId, new CartRequest.SaveProduct(productPublicId, variantPublicId));
    assertThat(created.id()).isEqualTo(wishlistPublicId);
    assertThat(created.productId()).isEqualTo(productPublicId);
    assertThat(created.variantId()).isEqualTo(variantPublicId);
    assertThat(created.status()).isEqualTo(SavedItemStatus.AVAILABLE);
    verify(wishlistRepository).saveAndFlush(any(Wishlist.class));

    when(wishlistRepository.findIdByUserIdAndProductId(50L, 100L)).thenReturn(Optional.of(900L));
    cartService.saveProduct(userPublicId, new CartRequest.SaveProduct(productPublicId, variantPublicId));
    verify(wishlistRepository).updateVariantById(eq(900L), eq(300L), any(Instant.class));

    cartService.saveProduct(userPublicId, new CartRequest.SaveProduct(productPublicId, null));
    verify(wishlistRepository).touchUpdatedAtById(eq(900L), any(Instant.class));

    Product otherProduct = new Product();
    otherProduct.setId(999L);
    UUID foreignVariantId = UUID.randomUUID();
    ProductVariant foreignVariant = new ProductVariant();
    foreignVariant.setId(301L);
    foreignVariant.setPublicId(foreignVariantId);
    foreignVariant.setProduct(otherProduct);
    when(productVariantRepository.findByPublicId(foreignVariantId))
        .thenReturn(Optional.of(foreignVariant));

    assertThatThrownBy(() -> cartService.saveProduct(
        userPublicId, new CartRequest.SaveProduct(productPublicId, foreignVariantId)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.PRODUCT_VARIANT_NOT_FOUND);

    activeProduct.setStatus(StatusEnum.INACTIVE);
    assertThatThrownBy(() -> cartService.saveProduct(
        userPublicId, new CartRequest.SaveProduct(productPublicId, null)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.PRODUCT_NOT_FOUND);
  }

  private static SavedItemHydrationRow stubSavedRow(
      Long wishlistId,
      UUID wishlistPublicId,
      Long productId,
      UUID productPublicId,
      String slug,
      String name,
      String brandName,
      String thumbnailUrl,
      BigDecimal productMinPrice,
      String productStatus,
      Integer productDeleted,
      Long variantId,
      UUID variantPublicId,
      String sku,
      String color,
      String size,
      String lensOption,
      BigDecimal variantPrice,
      Integer variantStockQty,
      Integer variantDeleted,
      Object savedAt) {
    SavedItemHydrationRow row = mock(SavedItemHydrationRow.class);
    when(row.getWishlistId()).thenReturn(wishlistId);
    when(row.getWishlistPublicId()).thenReturn(wishlistPublicId.toString());
    when(row.getProductId()).thenReturn(productId);
    when(row.getProductPublicId()).thenReturn(productPublicId.toString());
    when(row.getProductSlug()).thenReturn(slug);
    when(row.getProductName()).thenReturn(name);
    when(row.getBrandName()).thenReturn(brandName);
    when(row.getThumbnailUrl()).thenReturn(thumbnailUrl);
    when(row.getProductMinPrice()).thenReturn(productMinPrice);
    when(row.getProductStatus()).thenReturn(productStatus);
    when(row.getProductDeleted()).thenReturn(productDeleted);
    when(row.getVariantId()).thenReturn(variantId);
    when(row.getVariantPublicId()).thenReturn(variantPublicId != null ? variantPublicId.toString() : null);
    when(row.getSku()).thenReturn(sku);
    when(row.getColor()).thenReturn(color);
    when(row.getSize()).thenReturn(size);
    when(row.getLensOption()).thenReturn(lensOption);
    when(row.getVariantPrice()).thenReturn(variantPrice);
    when(row.getVariantStockQty()).thenReturn(variantStockQty);
    when(row.getVariantDeleted()).thenReturn(variantDeleted);
    when(row.getSavedAt()).thenReturn(savedAt);
    return row;
  }

  @Test
  void applyPromotionCapsAtMaxDiscountAndRejectsGuestOrExhaustedMemberPerUserLimit() {
    UUID userPublicId = UUID.randomUUID();
    UUID cartPublicId = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Promotion sale10 = stubPromotion(
        "SALE10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("500000.00"));
    when(sale10.getId()).thenReturn(1L);
    when(sale10.getMaxDiscount()).thenReturn(200000L);
    when(sale10.getPerUserLimit()).thenReturn(1);

    Cart cart = stubCart(11L, cartPublicId, null);
    CartItemHydrationRow row = stubMemberItemRow(
        1L, UUID.randomUUID(), 2, 10L, UUID.randomUUID(), 100L, UUID.randomUUID(),
        "p-1", "Kính A", "Brand", "/a.webp", "S1", "Đen", "48-20", "Acetate", null,
        new BigDecimal("1440000"), 5, "ACTIVE", 0, 0);

    when(userRepository.findByPublicIdForUpdate(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(cartItemRepository.findHydratedItemsByCartId(11L)).thenReturn(List.of(row));
    when(promotionRepository.findByCodeIgnoreCaseAndDeletedAtIsNull("SALE10"))
        .thenReturn(Optional.of(sale10));
    when(promotionUsageRepository.countByPromotionIdAndUserIdAndStatusIn(
        eq(1L), eq(1L), eq(Set.of(PromotionUsageStatusEnum.RESERVED, PromotionUsageStatusEnum.USED))))
        .thenReturn(0L);

    CartResponse.CartDetail applied = cartService.applyPromotion(
        userPublicId, null, new CartRequest.ApplyPromotion("sale10"));
    assertThat(applied.discountAmount()).isEqualTo(200000L);
    assertThat(applied.appliedPromotion()).isNotNull();
    assertThat(applied.appliedPromotion().maxDiscount()).isEqualTo(200000L);
    assertThat(applied.appliedPromotion().scopeType()).isEqualTo(PromotionScopeTypeEnum.ALL);
    assertThat(applied.appliedPromotion().eligibleSubtotal()).isEqualTo(2880000L);

    when(promotionUsageRepository.countByPromotionIdAndUserIdAndStatusIn(
        eq(1L), eq(1L), anyCollection())).thenReturn(1L);
    assertThatThrownBy(() -> cartService.applyPromotion(
        userPublicId, null, new CartRequest.ApplyPromotion("SALE10")))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_USER_LIMIT_REACHED));

    UUID variantId = UUID.randomUUID();
    VariantHydrationRow guestVariant = stubVariant(
        10L, variantId, 100L, UUID.randomUUID(), "p-1", "Kính A", "Brand", "/a.webp", "S1",
        "Đen", "48-20", "Acetate", null, new BigDecimal("1440000"), 5, "ACTIVE", 0, 0);
    when(guestCartRedisRepository.validateOptionalToken(GUEST_TOKEN)).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.of(
        new GuestCartData(null, NOW, List.of(new GuestCartItem(UUID.randomUUID(), variantId, 2, NOW)))));
    when(productVariantRepository.findHydrationByPublicIds(anyCollection()))
        .thenReturn(List.of(guestVariant));

    assertThatThrownBy(() -> cartService.applyPromotion(
        null, GUEST_TOKEN, new CartRequest.ApplyPromotion("SALE10")))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_LOGIN_REQUIRED));

    when(promotionRepository.findByCodeIgnoreCaseAndDeletedAtIsNull("DELETED10"))
        .thenReturn(Optional.empty());
    assertThatThrownBy(() -> cartService.applyPromotion(
        userPublicId, null, new CartRequest.ApplyPromotion("DELETED10")))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_NOT_FOUND));

    Promotion emptyScopePromo = stubPromotion(
        "ONLYPROD", PromotionTypeEnum.AMOUNT, new BigDecimal("50000"), BigDecimal.ZERO);
    when(emptyScopePromo.getId()).thenReturn(2L);
    when(emptyScopePromo.getScopeType()).thenReturn(PromotionScopeTypeEnum.PRODUCT);
    when(promotionRepository.findByCodeIgnoreCaseAndDeletedAtIsNull("ONLYPROD"))
        .thenReturn(Optional.of(emptyScopePromo));
    when(promotionTargetRepository.findAllByPromotionId(2L)).thenReturn(List.of());

    assertThatThrownBy(() -> cartService.applyPromotion(
        userPublicId, null, new CartRequest.ApplyPromotion("ONLYPROD")))
        .isInstanceOfSatisfying(AppException.class,
            ex -> assertThat(ex.errorCode()).isEqualTo(ErrorCode.PROMOTION_SCOPE_NOT_MET));
  }

  @Test
  void mergeGuestCartChecksPerUserLimitForMemberBeforeApplyingGuestPromotion() {
    UUID userPublicId = UUID.randomUUID();
    UUID varA = UUID.randomUUID();
    User user = stubUser(1L, userPublicId);
    Promotion guestPromo = stubPromotion(
        "SALE10", PromotionTypeEnum.PERCENT, BigDecimal.TEN, new BigDecimal("500000.00"));
    when(guestPromo.getId()).thenReturn(1L);
    when(guestPromo.getMaxDiscount()).thenReturn(200000L);
    when(guestPromo.getPerUserLimit()).thenReturn(1);

    Cart cart = stubCart(11L, UUID.randomUUID(), null);
    GuestCartData guestData = new GuestCartData(
        "SALE10", NOW, List.of(new GuestCartItem(UUID.randomUUID(), varA, 2, NOW)));
    VariantHydrationRow rowA = stubVariant(
        101L, varA, 10L, UUID.randomUUID(), "a", "A", "B", "/a.webp", "SA", "Đen", "48-20",
        "Ac", null, new BigDecimal("1000000"), 5, "ACTIVE", 0, 0);
    CartItemHydrationRow existingMemberA = stubMemberItemRow(
        501L, UUID.randomUUID(), 2, 101L, varA, 10L, UUID.randomUUID(), "a", "A", "B",
        "/a.webp", "SA", "Đen", "48-20", "Ac", null, new BigDecimal("1000000"), 5, "ACTIVE", 0, 0);

    when(guestCartRedisRepository.validateOptionalToken(GUEST_TOKEN)).thenReturn(GUEST_TOKEN);
    when(guestCartRedisRepository.findAndTouch(GUEST_TOKEN)).thenReturn(Optional.of(guestData));
    when(userRepository.findByPublicIdForUpdate(userPublicId)).thenReturn(Optional.of(user));
    when(cartRepository.findWithPromotionByUserId(1L)).thenReturn(Optional.of(cart));
    when(productVariantRepository.findHydrationByPublicIds(anyCollection()))
        .thenReturn(List.of(rowA));
    when(cartItemRepository.findHydratedItemsByCartId(11L))
        .thenReturn(List.of(existingMemberA))
        .thenReturn(List.of(existingMemberA))
        .thenReturn(List.of(existingMemberA));
    when(promotionRepository.findByCodeIgnoreCaseAndDeletedAtIsNull("SALE10"))
        .thenReturn(Optional.of(guestPromo));
    when(promotionUsageRepository.countByPromotionIdAndUserIdAndStatusIn(
        eq(1L), eq(1L), eq(Set.of(PromotionUsageStatusEnum.RESERVED, PromotionUsageStatusEnum.USED))))
        .thenReturn(1L);

    cartService.mergeGuestCart(userPublicId, GUEST_TOKEN);

    verify(cart, never()).applyPromotion(guestPromo);
  }
}
