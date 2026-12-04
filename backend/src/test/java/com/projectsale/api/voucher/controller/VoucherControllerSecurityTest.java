package com.projectsale.api.voucher.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.projectsale.api.auth.security.JwtAuthenticationFilter;
import com.projectsale.api.auth.security.JwtService;
import com.projectsale.api.auth.security.RateLimitingFilter;
import com.projectsale.api.auth.security.dto.AccessTokenClaims;
import com.projectsale.api.auth.security.oauth2.OAuth2LoginFailureHandler;
import com.projectsale.api.auth.security.oauth2.OAuth2LoginProperties;
import com.projectsale.api.auth.security.oauth2.OAuth2LoginSuccessHandler;
import com.projectsale.api.auth.service.CustomOidcUserService;
import com.projectsale.api.auth.service.OAuth2LoginCodeService;
import com.projectsale.api.cart.controller.CartController;
import com.projectsale.api.user.repository.UserRepository;
import com.projectsale.api.voucher.dto.VoucherResponse;
import com.projectsale.api.voucher.service.VoucherService;
import com.projectsale.common.config.PublicEndpoints;
import com.projectsale.common.config.RestAuthenticationEntryPoint;
import com.projectsale.common.config.SecurityConfig;
import com.projectsale.common.exception.ApiExceptionHandler;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.common.exception.RateLimitExceededException;
import com.projectsale.common.rateLimit.RateLimit;
import com.projectsale.common.web.ClientRequestResolver;
import com.projectsale.common.web.ProxyProperties;
import com.projectsale.entity.User;
import com.projectsale.enums.RolesEnum;
import java.lang.reflect.Method;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.PostMapping;

@WebMvcTest(
    controllers = VoucherController.class,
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
class VoucherControllerSecurityTest {

  private static final String VALID_GUEST_TOKEN = "550e8400-e29b-41d4-a716-446655440000";

  @Autowired
  private MockMvc mvc;

  @Autowired
  private ObjectMapper objectMapper;

  @MockitoBean
  private VoucherService voucherService;
  @MockitoBean
  private JwtService jwtService;
  @MockitoBean
  private UserRepository userRepository;
  @MockitoBean
  private CustomOidcUserService oidcUserService;
  @MockitoBean
  private OAuth2LoginCodeService oauth2LoginCodeService;

  @Test
  void publicEndpointsWhitelistOnlyPublicAndEligibleVoucherRoutes() {
    assertThat(PublicEndpoints.PUBLIC_GET).contains("/api/v1/vouchers/public");
    assertThat(PublicEndpoints.PUBLIC_CART_GET).contains("/api/v1/vouchers/eligible");
    assertThat(PublicEndpoints.all())
        .doesNotContain("/api/v1/vouchers/**", "/api/v1/vouchers/wallet", "/api/v1/vouchers/*/save");
    assertThat(PublicEndpoints.PUBLIC_GET)
        .doesNotContain("/api/v1/vouchers/**", "/api/v1/vouchers/wallet", "/api/v1/vouchers/*/save");
  }

  @Test
  void anonymousCanReadPublicAndEligibleWhileWalletAndSaveReturnUnauthorized() throws Exception {
    UUID promoId = UUID.randomUUID();
    VoucherResponse.Card card = sampleCard(promoId, false);
    VoucherResponse.EligibilityResult eligibilityResult = sampleEligibility(promoId);

    when(voucherService.listPublic(isNull())).thenReturn(List.of(card));
    when(voucherService.evaluateEligible(isNull(), eq(VALID_GUEST_TOKEN)))
        .thenReturn(eligibilityResult);

    mvc.perform(get("/api/v1/vouchers/public"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].id").value(promoId.toString()))
        .andExpect(jsonPath("$.data[0].code").value("SALE10"))
        .andExpect(jsonPath("$.data[0].max_discount").value(200000))
        .andExpect(jsonPath("$.data[0].min_value").value(500000))
        .andExpect(jsonPath("$.data[0].scope_type").value("ALL"))
        .andExpect(jsonPath("$.data[0].scope_label").value("Toàn sàn"))
        .andExpect(jsonPath("$.data[0].usage_remaining").value(486))
        .andExpect(jsonPath("$.data[0].per_user_limit").value(1))
        .andExpect(jsonPath("$.data[0].saved").value(false));

    mvc.perform(get("/api/v1/vouchers/eligible")
            .header(CartController.CART_TOKEN_HEADER, VALID_GUEST_TOKEN))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.subtotal").value(2880000))
        .andExpect(jsonPath("$.data.eligible[0].code").value("SALE10"))
        .andExpect(jsonPath("$.data.eligible[0].eligible_subtotal").value(2880000))
        .andExpect(jsonPath("$.data.eligible[0].estimated_discount").value(200000))
        .andExpect(jsonPath("$.data.ineligible[0].ineligible_reason").value("MIN_ORDER_NOT_MET"))
        .andExpect(jsonPath("$.data.ineligible[0].missing_amount").value(1120000));

    mvc.perform(get("/api/v1/vouchers/wallet")).andExpect(status().isUnauthorized());
    mvc.perform(post("/api/v1/vouchers/{id}/save", promoId)).andExpect(status().isUnauthorized());
    mvc.perform(delete("/api/v1/vouchers/{id}/save", promoId)).andExpect(status().isUnauthorized());
  }

  @Test
  void invalidBearerTokenOnPublicVoucherRoutesReturnsUnauthorizedInsteadOfAnonymousFallback()
      throws Exception {
    when(jwtService.verifyAccessToken("expired-token"))
        .thenThrow(new JwtService.InvalidJwtException());

    mvc.perform(get("/api/v1/vouchers/public")
            .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.UNAUTHORIZED.defaultMessage()));

    mvc.perform(get("/api/v1/vouchers/eligible")
            .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token"))
        .andExpect(status().isUnauthorized());

    verifyNoInteractions(voucherService);
  }

  @Test
  void authenticatedMemberCanReadWalletSaveUnsaveAndRateLimitReturns429() throws Exception {
    UUID userId = stubAuthenticatedMember("member-token");
    UUID promoId = UUID.randomUUID();
    VoucherResponse.WalletItem walletItem = sampleWalletItem(promoId);

    when(voucherService.getWallet(userId)).thenReturn(List.of(walletItem));
    when(voucherService.save(userId, promoId)).thenReturn(walletItem);
    doNothing().when(voucherService).unsave(userId, promoId);

    mvc.perform(get("/api/v1/vouchers/wallet")
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[0].id").value(promoId.toString()))
        .andExpect(jsonPath("$.data[0].code").value("SALE10"))
        .andExpect(jsonPath("$.data[0].saved").value(true))
        .andExpect(jsonPath("$.data[0].wallet_status").value("USABLE"))
        .andExpect(jsonPath("$.data[0].expiring_soon").value(false))
        .andExpect(jsonPath("$.data[0].user_used_count").value(0))
        .andExpect(jsonPath("$.data[0].remaining_user_uses").value(1));

    mvc.perform(post("/api/v1/vouchers/{id}/save", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.code").value("SALE10"))
        .andExpect(jsonPath("$.data.wallet_status").value("USABLE"));

    mvc.perform(delete("/api/v1/vouchers/{id}/save", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data").doesNotExist());

    verify(voucherService).unsave(userId, promoId);

    when(voucherService.save(userId, promoId)).thenThrow(new RateLimitExceededException(30));
    mvc.perform(post("/api/v1/vouchers/{id}/save", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token"))
        .andExpect(status().isTooManyRequests())
        .andExpect(header().string(HttpHeaders.RETRY_AFTER, "30"))
        .andExpect(jsonPath("$.error.message").value(ErrorCode.TOO_MANY_REQUESTS.defaultMessage()));
  }

  @Test
  void saveVoucherEndpointDeclaresIpRateLimitAnnotation() {
    Method saveMethod = Arrays.stream(VoucherController.class.getDeclaredMethods())
        .filter(method -> {
          PostMapping mapping = method.getAnnotation(PostMapping.class);
          return mapping != null && Arrays.asList(mapping.value()).contains("/{id}/save");
        })
        .findFirst()
        .orElseThrow();

    RateLimit rateLimit = saveMethod.getAnnotation(RateLimit.class);
    assertThat(rateLimit).isNotNull();
    assertThat(rateLimit.limit()).isEqualTo(20);
    assertThat(rateLimit.duration()).isEqualTo(1);
    assertThat(rateLimit.keyType()).isEqualTo(RateLimit.KeyType.IP_ADDRESS);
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

  private VoucherResponse.Card sampleCard(UUID promoId, boolean saved) throws Exception {
    String json = """
        {
          "id": "%s",
          "code": "SALE10",
          "name": "Giảm 10%%",
          "description": "Ưu đãi toàn sàn",
          "type": "PERCENT",
          "value": 10,
          "max_discount": 200000,
          "min_value": 500000,
          "scope_type": "ALL",
          "scope_label": "Toàn sàn",
          "start_at": "2026-01-01T00:00:00Z",
          "end_at": "2099-12-31T16:59:59Z",
          "usage_remaining": 486,
          "per_user_limit": 1,
          "saved": %s
        }
        """.formatted(promoId, saved);
    return objectMapper.readValue(json, VoucherResponse.Card.class);
  }

  private VoucherResponse.EligibilityResult sampleEligibility(UUID promoId) throws Exception {
    String json = """
        {
          "subtotal": 2880000,
          "applied_code": null,
          "eligible": [
            {
              "id": "%s",
              "code": "SALE10",
              "name": "Giảm 10%%",
              "description": "Ưu đãi toàn sàn",
              "type": "PERCENT",
              "value": 10,
              "max_discount": 200000,
              "min_value": 500000,
              "scope_type": "ALL",
              "scope_label": "Toàn sàn",
              "start_at": "2026-01-01T00:00:00Z",
              "end_at": "2099-12-31T16:59:59Z",
              "usage_remaining": 486,
              "per_user_limit": 1,
              "saved": false,
              "eligible_subtotal": 2880000,
              "estimated_discount": 200000,
              "ineligible_reason": null,
              "missing_amount": null
            }
          ],
          "ineligible": [
            {
              "id": "%s",
              "code": "LUX500",
              "name": "Giảm 500k",
              "description": null,
              "type": "AMOUNT",
              "value": 500000,
              "max_discount": null,
              "min_value": 4000000,
              "scope_type": "ALL",
              "scope_label": "Toàn sàn",
              "start_at": "2026-01-01T00:00:00Z",
              "end_at": "2099-12-31T16:59:59Z",
              "usage_remaining": 50,
              "per_user_limit": null,
              "saved": false,
              "eligible_subtotal": 2880000,
              "estimated_discount": 0,
              "ineligible_reason": "MIN_ORDER_NOT_MET",
              "missing_amount": 1120000
            }
          ]
        }
        """.formatted(promoId, UUID.randomUUID());
    return objectMapper.readValue(json, VoucherResponse.EligibilityResult.class);
  }

  private VoucherResponse.WalletItem sampleWalletItem(UUID promoId) throws Exception {
    String json = """
        {
          "id": "%s",
          "code": "SALE10",
          "name": "Giảm 10%%",
          "description": "Ưu đãi toàn sàn",
          "type": "PERCENT",
          "value": 10,
          "max_discount": 200000,
          "min_value": 500000,
          "scope_type": "ALL",
          "scope_label": "Toàn sàn",
          "start_at": "2026-01-01T00:00:00Z",
          "end_at": "2099-12-31T16:59:59Z",
          "usage_remaining": 486,
          "per_user_limit": 1,
          "saved": true,
          "saved_at": "2026-12-01T10:00:00Z",
          "wallet_status": "USABLE",
          "expiring_soon": false,
          "user_used_count": 0,
          "remaining_user_uses": 1
        }
        """.formatted(promoId);
    return objectMapper.readValue(json, VoucherResponse.WalletItem.class);
  }
}
