package com.projectsale.api.cart.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.projectsale.api.auth.security.JwtAuthenticationFilter;
import com.projectsale.api.auth.security.JwtService;
import com.projectsale.api.auth.security.RateLimitingFilter;
import com.projectsale.api.auth.security.dto.AccessTokenClaims;
import com.projectsale.api.auth.security.oauth2.OAuth2LoginFailureHandler;
import com.projectsale.api.auth.security.oauth2.OAuth2LoginProperties;
import com.projectsale.api.auth.security.oauth2.OAuth2LoginSuccessHandler;
import com.projectsale.api.auth.service.CustomOidcUserService;
import com.projectsale.api.auth.service.OAuth2LoginCodeService;
import com.projectsale.api.cart.dto.CartResponse;
import com.projectsale.api.cart.dto.SavedItemStatus;
import com.projectsale.api.cart.service.CartService;
import com.projectsale.api.user.repository.UserRepository;
import com.projectsale.common.config.PublicEndpoints;
import com.projectsale.common.config.RestAuthenticationEntryPoint;
import com.projectsale.common.config.SecurityConfig;
import com.projectsale.common.exception.ApiExceptionHandler;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.common.exception.RateLimitExceededException;
import com.projectsale.common.rateLimit.RateLimit;
import com.projectsale.common.web.ClientRequestResolver;
import com.projectsale.common.web.ProxyProperties;
import com.projectsale.entity.User;
import com.projectsale.enums.RolesEnum;
import java.lang.reflect.Method;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(
    controllers = CartController.class,
    properties = {
        "spring.config.import=",
        "spring.security.oauth2.client.registration.google.client-id=test-client-id",
        "spring.security.oauth2.client.registration.google.client-secret=test-client-secret",
        "app.oauth2.frontend-base-url=http://localhost:5173"
    },
    excludeAutoConfiguration =
        org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class)
@Import({
    SecurityConfig.class,
    JwtAuthenticationFilter.class,
    RateLimitingFilter.class,
    ClientRequestResolver.class,
    RestAuthenticationEntryPoint.class,
    OAuth2LoginSuccessHandler.class,
    OAuth2LoginFailureHandler.class,
    ApiExceptionHandler.class
})
@EnableConfigurationProperties({ProxyProperties.class, OAuth2LoginProperties.class})
class CartControllerSecurityTest {

  private static final String VALID_GUEST_TOKEN = "550e8400-e29b-41d4-a716-446655440000";

  @Autowired
  private MockMvc mvc;

  @MockitoBean
  private CartService cartService;
  @MockitoBean
  private JwtService jwtService;
  @MockitoBean
  private UserRepository userRepository;
  @MockitoBean
  private CustomOidcUserService oidcUserService;
  @MockitoBean
  private OAuth2LoginCodeService oauth2LoginCodeService;

  @Test
  void publicEndpointsWhitelistOnlySpecificCartMethodsAndNeverWildcardOrMemberRoutes() {
    assertThat(PublicEndpoints.PUBLIC_CART_GET)
        .containsExactly("/api/v1/cart", "/api/v1/cart/summary");
    assertThat(PublicEndpoints.PUBLIC_CART_POST)
        .containsExactly("/api/v1/cart/items", "/api/v1/cart/promotion");
    assertThat(PublicEndpoints.PUBLIC_CART_PATCH)
        .containsExactly("/api/v1/cart/items/*");
    assertThat(PublicEndpoints.PUBLIC_CART_DELETE)
        .containsExactly("/api/v1/cart", "/api/v1/cart/items/*", "/api/v1/cart/promotion");
    assertThat(PublicEndpoints.all())
        .doesNotContain("/api/v1/cart/**", "/api/v1/cart/merge", "/api/v1/cart/saved");
  }

  @Test
  void anonymousAccessToProtectedMemberCartRoutesReturnsUnauthorized() throws Exception {
    UUID itemId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();

    mvc.perform(post("/api/v1/cart/merge").contentType(MediaType.APPLICATION_JSON).content("{}"))
        .andExpect(status().isUnauthorized());

    mvc.perform(get("/api/v1/cart/saved"))
        .andExpect(status().isUnauthorized());

    mvc.perform(post("/api/v1/cart/saved")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"product_id\":\"" + productId + "\"}"))
        .andExpect(status().isUnauthorized());

    mvc.perform(post("/api/v1/cart/items/{itemId}/save-for-later", itemId))
        .andExpect(status().isUnauthorized());

    mvc.perform(post("/api/v1/cart/saved/{productId}/move-to-cart", productId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isUnauthorized());

    mvc.perform(delete("/api/v1/cart/saved/{productId}", productId))
        .andExpect(status().isUnauthorized());

    verifyNoInteractions(cartService);
  }

  @Test
  void expiredOrInvalidBearerTokenOnPublicCartRoutesReturnsUnauthorizedInsteadOfGuestFallback()
      throws Exception {
    when(jwtService.verifyAccessToken("expired-token"))
        .thenThrow(new JwtService.InvalidJwtException());

    mvc.perform(get("/api/v1/cart")
            .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.UNAUTHORIZED.defaultMessage()));

    mvc.perform(get("/api/v1/cart/summary")
            .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token"))
        .andExpect(status().isUnauthorized());

    mvc.perform(post("/api/v1/cart/items")
            .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"variant_id\":\"" + UUID.randomUUID() + "\",\"quantity\":1}"))
        .andExpect(status().isUnauthorized());

    verifyNoInteractions(cartService);
  }

  @Test
  void guestCartEndpointsReturnSnakeCaseJsonAndCartTokenHeader() throws Exception {
    UUID variantId = UUID.randomUUID();
    UUID itemId = UUID.randomUUID();
    CartResponse.CartDetail guestDetail = new CartResponse.CartDetail(
        null,
        VALID_GUEST_TOKEN,
        "VND",
        List.of(),
        0,
        0,
        0L,
        0L,
        0L,
        null,
        null,
        false,
        false,
        Instant.parse("2026-12-01T10:35:00Z"));
    CartResponse.CartSummary guestSummary =
        new CartResponse.CartSummary(VALID_GUEST_TOKEN, 1, 2, 2580000L, false, true);

    when(cartService.getSummary(isNull(), eq(VALID_GUEST_TOKEN))).thenReturn(guestSummary);
    when(cartService.addItem(isNull(), isNull(), any())).thenReturn(guestDetail);
    when(cartService.updateItemQuantity(isNull(), eq(VALID_GUEST_TOKEN), eq(itemId), any()))
        .thenReturn(guestDetail);
    when(cartService.getCart(isNull(), eq("invalid-token")))
        .thenThrow(new AppException(ErrorCode.INVALID_CART_TOKEN));

    mvc.perform(get("/api/v1/cart/summary")
            .header(CartController.CART_TOKEN_HEADER, VALID_GUEST_TOKEN))
        .andExpect(status().isOk())
        .andExpect(header().string(CartController.CART_TOKEN_HEADER, VALID_GUEST_TOKEN))
        .andExpect(jsonPath("$.data.cart_token").value(VALID_GUEST_TOKEN))
        .andExpect(jsonPath("$.data.total_quantity").value(2))
        .andExpect(jsonPath("$.data.estimated_total").value(2580000))
        .andExpect(jsonPath("$.data.can_checkout").value(true));

    mvc.perform(post("/api/v1/cart/items")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"variant_id\":\"" + variantId + "\",\"quantity\":1}"))
        .andExpect(status().isOk())
        .andExpect(header().string(CartController.CART_TOKEN_HEADER, VALID_GUEST_TOKEN))
        .andExpect(jsonPath("$.data.cart_token").value(VALID_GUEST_TOKEN))
        .andExpect(jsonPath("$.data.currency").value("VND"));

    mvc.perform(patch("/api/v1/cart/items/{itemId}", itemId)
            .header(CartController.CART_TOKEN_HEADER, VALID_GUEST_TOKEN)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"quantity\":3}"))
        .andExpect(status().isOk());

    mvc.perform(get("/api/v1/cart")
            .header(CartController.CART_TOKEN_HEADER, "invalid-token"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.INVALID_CART_TOKEN.defaultMessage()));
  }

  @Test
  void authenticatedMemberCanMergeAndRateLimitReturnsTooManyRequestsWithRetryAfter()
      throws Exception {
    UUID userId = stubAuthenticatedMember("member-token");
    CartResponse.CartDetail memberDetail = new CartResponse.CartDetail(
        UUID.randomUUID(), null, "VND", List.of(), 0, 0, 0L, 0L, 0L, null, null, false, false,
        Instant.now());
    when(cartService.mergeGuestCart(userId, VALID_GUEST_TOKEN))
        .thenReturn(new CartResponse.MergeResult(memberDetail, 2, 1, 0));

    mvc.perform(post("/api/v1/cart/merge")
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token")
            .header(CartController.CART_TOKEN_HEADER, VALID_GUEST_TOKEN))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.merged_items_count").value(2))
        .andExpect(jsonPath("$.data.adjusted_items_count").value(1))
        .andExpect(jsonPath("$.data.skipped_items_count").value(0));

    verify(cartService).mergeGuestCart(userId, VALID_GUEST_TOKEN);

    when(cartService.applyPromotion(eq(userId), isNull(), any()))
        .thenThrow(new RateLimitExceededException(45));
    mvc.perform(post("/api/v1/cart/promotion")
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"code\":\"SALE10\"}"))
        .andExpect(status().isTooManyRequests())
        .andExpect(header().string(HttpHeaders.RETRY_AFTER, "45"))
        .andExpect(jsonPath("$.error.message").value(ErrorCode.TOO_MANY_REQUESTS.defaultMessage()));
  }

  @Test
  void cartMutationEndpointsDeclareIpRateLimitAnnotations() throws Exception {
    Method addItem = CartController.class.getMethod(
        "addItem", String.class, com.projectsale.api.cart.dto.CartRequest.AddItem.class,
        jakarta.servlet.http.HttpServletRequest.class);
    RateLimit addLimit = addItem.getAnnotation(RateLimit.class);
    assertThat(addLimit).isNotNull();
    assertThat(addLimit.limit()).isEqualTo(30);
    assertThat(addLimit.duration()).isEqualTo(1);
    assertThat(addLimit.keyType()).isEqualTo(RateLimit.KeyType.IP_ADDRESS);

    Method applyPromo = CartController.class.getMethod(
        "applyPromotion", String.class,
        com.projectsale.api.cart.dto.CartRequest.ApplyPromotion.class,
        jakarta.servlet.http.HttpServletRequest.class);
    RateLimit promoLimit = applyPromo.getAnnotation(RateLimit.class);
    assertThat(promoLimit).isNotNull();
    assertThat(promoLimit.limit()).isEqualTo(20);
    assertThat(promoLimit.duration()).isEqualTo(1);
    assertThat(promoLimit.keyType()).isEqualTo(RateLimit.KeyType.IP_ADDRESS);

    Method mergeCart = CartController.class.getMethod(
        "mergeCart", String.class, com.projectsale.api.cart.dto.CartRequest.MergeCart.class,
        jakarta.servlet.http.HttpServletRequest.class);
    RateLimit mergeLimit = mergeCart.getAnnotation(RateLimit.class);
    assertThat(mergeLimit).isNotNull();
    assertThat(mergeLimit.limit()).isEqualTo(20);
    assertThat(mergeLimit.duration()).isEqualTo(1);
    assertThat(mergeLimit.keyType()).isEqualTo(RateLimit.KeyType.IP_ADDRESS);
  }

  @Test
  void authenticatedMemberCanSaveProductDirectlyAndInvalidPayloadReturnsBadRequest()
      throws Exception {
    UUID userId = stubAuthenticatedMember("member-save-token");
    UUID wishlistId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();
    UUID variantId = UUID.randomUUID();
    CartResponse.SavedItem savedItem = new CartResponse.SavedItem(
        wishlistId,
        productId,
        "gong-kinh-tron-acetate-titanium",
        "Gọng kính tròn Acetate – Titanium",
        "Atelier Mira",
        "/landing/panel-shell-800.webp",
        variantId,
        "PS-SEED-001",
        "Đen hổ phách",
        "48–20",
        "Chỉ gọng",
        "Đen hổ phách / 48–20 / Chỉ gọng",
        1290000L,
        true,
        10,
        SavedItemStatus.AVAILABLE,
        Instant.parse("2026-12-01T10:35:00Z"));
    when(cartService.saveProduct(eq(userId), any())).thenReturn(savedItem);

    mvc.perform(post("/api/v1/cart/saved")
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-save-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"product_id\":\"" + productId + "\",\"variant_id\":\"" + variantId + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data.id").value(wishlistId.toString()))
        .andExpect(jsonPath("$.data.product_id").value(productId.toString()))
        .andExpect(jsonPath("$.data.variant_id").value(variantId.toString()))
        .andExpect(jsonPath("$.data.status").value("AVAILABLE"));

    mvc.perform(post("/api/v1/cart/saved")
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-save-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
  }

  private UUID stubAuthenticatedMember(String token) {
    UUID userId = UUID.randomUUID();
    when(jwtService.verifyAccessToken(token))
        .thenReturn(new AccessTokenClaims(
            userId, "USER", UUID.randomUUID(), UUID.randomUUID(), Instant.now().plusSeconds(900)));
    User user = mock(User.class);
    when(user.getPublicId()).thenReturn(userId);
    when(user.isActive()).thenReturn(true);
    when(user.getRole()).thenReturn(RolesEnum.USER);
    when(userRepository.findByPublicId(userId)).thenReturn(Optional.of(user));
    return userId;
  }
}
