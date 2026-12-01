package com.projectsale.api.cart.controller;

import com.projectsale.api.cart.dto.CartRequest;
import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.api.cart.service.CartService;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.common.rateLimit.RateLimit;
import com.projectsale.common.rateLimit.RateLimit.KeyType;
import com.projectsale.common.response.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/cart")
@RequiredArgsConstructor
public class CartController {

  public static final String CART_TOKEN_HEADER = "X-Cart-Token";

  private final CartService cartService;

  @GetMapping("/summary")
  public ResponseEntity<ApiResponse<CartResponse.CartSummary>> getSummary(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartSummary summary = cartService.getSummary(userId, cartToken);
    return toSummaryResponse(summary);
  }

  @GetMapping
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> getCart(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.getCart(userId, cartToken);
    return toCartResponse(detail);
  }

  @DeleteMapping
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> clearCart(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.clearCart(userId, cartToken);
    return toCartResponse(detail);
  }

  @RateLimit(limit = 30, duration = 1, keyType = KeyType.IP_ADDRESS)
  @PostMapping("/items")
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> addItem(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      @Valid @RequestBody CartRequest.AddItem body,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.addItem(userId, cartToken, body);
    return toCartResponse(detail);
  }

  @PatchMapping("/items/{itemId}")
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> updateItem(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      @PathVariable UUID itemId,
      @Valid @RequestBody CartRequest.UpdateItem body,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.updateItemQuantity(userId, cartToken, itemId, body);
    return toCartResponse(detail);
  }

  @DeleteMapping("/items/{itemId}")
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> removeItem(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      @PathVariable UUID itemId,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.removeItem(userId, cartToken, itemId);
    return toCartResponse(detail);
  }

  @RateLimit(limit = 20, duration = 1, keyType = KeyType.IP_ADDRESS)
  @PostMapping("/promotion")
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> applyPromotion(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      @Valid @RequestBody CartRequest.ApplyPromotion body,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.applyPromotion(userId, cartToken, body);
    return toCartResponse(detail);
  }

  @DeleteMapping("/promotion")
  public ResponseEntity<ApiResponse<CartResponse.CartDetail>> removePromotion(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String cartToken,
      HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    CartResponse.CartDetail detail = cartService.removePromotion(userId, cartToken);
    return toCartResponse(detail);
  }

  @PostMapping("/items/{itemId}/save-for-later")
  public ApiResponse<CartResponse.SaveForLaterResult> saveForLater(
      @PathVariable UUID itemId, HttpServletRequest request) {
    UUID userId = requireMemberUserId(request);
    return ApiResponse.ok(cartService.saveForLater(userId, itemId));
  }

  @GetMapping("/saved")
  public ApiResponse<List<CartResponse.SavedItem>> getSavedItems(HttpServletRequest request) {
    UUID userId = requireMemberUserId(request);
    return ApiResponse.ok(cartService.getSavedItems(userId));
  }

  @PostMapping("/saved")
  public ApiResponse<CartResponse.SavedItem> saveProduct(
      @Valid @RequestBody CartRequest.SaveProduct body, HttpServletRequest request) {
    UUID userId = requireMemberUserId(request);
    return ApiResponse.ok(cartService.saveProduct(userId, body));
  }

  @PostMapping("/saved/{productId}/move-to-cart")
  public ApiResponse<CartResponse.MoveToCartResult> moveSavedToCart(
      @PathVariable UUID productId,
      @RequestBody(required = false) CartRequest.MoveToCart body,
      HttpServletRequest request) {
    UUID userId = requireMemberUserId(request);
    return ApiResponse.ok(cartService.moveSavedToCart(userId, productId, body));
  }

  @DeleteMapping("/saved/{productId}")
  public ApiResponse<Void> deleteSavedItem(
      @PathVariable UUID productId, HttpServletRequest request) {
    UUID userId = requireMemberUserId(request);
    cartService.deleteSavedItem(userId, productId);
    return ApiResponse.ok(null);
  }

  @RateLimit(limit = 20, duration = 1, keyType = KeyType.IP_ADDRESS)
  @PostMapping("/merge")
  public ApiResponse<CartResponse.MergeResult> mergeCart(
      @RequestHeader(name = CART_TOKEN_HEADER, required = false) String headerCartToken,
      @RequestBody(required = false) CartRequest.MergeCart body,
      HttpServletRequest request) {
    UUID userId = requireMemberUserId(request);
    String token = (headerCartToken != null && !headerCartToken.isBlank())
        ? headerCartToken
        : (body != null ? body.cartToken() : null);
    return ApiResponse.ok(cartService.mergeGuestCart(userId, token));
  }

  private static UUID resolveMemberUserId(HttpServletRequest request) {
    Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
    UUID authenticatedUserId = null;
    if (authentication != null
        && authentication.isAuthenticated()
        && authentication.getPrincipal() instanceof UUID userId) {
      authenticatedUserId = userId;
    }
    String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
    if (hasBearerHeader(authHeader) && authenticatedUserId == null) {
      throw new AppException(ErrorCode.UNAUTHORIZED);
    }
    return authenticatedUserId;
  }

  private static UUID requireMemberUserId(HttpServletRequest request) {
    UUID userId = resolveMemberUserId(request);
    if (userId == null) {
      throw new AppException(ErrorCode.UNAUTHORIZED);
    }
    return userId;
  }

  private static boolean hasBearerHeader(String authHeader) {
    if (authHeader == null || authHeader.isBlank()) {
      return false;
    }
    return authHeader.regionMatches(true, 0, "Bearer ", 0, 7)
        || authHeader.trim().equalsIgnoreCase("Bearer");
  }

  private static ResponseEntity<ApiResponse<CartResponse.CartDetail>> toCartResponse(
      CartResponse.CartDetail detail) {
    ResponseEntity.BodyBuilder builder = ResponseEntity.ok();
    if (detail.cartToken() != null) {
      builder.header(CART_TOKEN_HEADER, detail.cartToken());
    }
    return builder.body(ApiResponse.ok(detail));
  }

  private static ResponseEntity<ApiResponse<CartResponse.CartSummary>> toSummaryResponse(
      CartResponse.CartSummary summary) {
    ResponseEntity.BodyBuilder builder = ResponseEntity.ok();
    if (summary.cartToken() != null) {
      builder.header(CART_TOKEN_HEADER, summary.cartToken());
    }
    return builder.body(ApiResponse.ok(summary));
  }
}
