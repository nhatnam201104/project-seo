package com.projectsale.api.promotion.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import com.projectsale.api.promotion.dto.PromotionResponse;
import com.projectsale.api.promotion.service.PromotionService;
import com.projectsale.api.user.repository.UserRepository;
import com.projectsale.common.config.PublicEndpoints;
import com.projectsale.common.config.RestAuthenticationEntryPoint;
import com.projectsale.common.config.SecurityConfig;
import com.projectsale.common.exception.ApiExceptionHandler;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.common.web.ClientRequestResolver;
import com.projectsale.common.web.ProxyProperties;
import com.projectsale.entity.User;
import com.projectsale.enums.RolesEnum;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(
    controllers = PromotionController.class,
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
class PromotionControllerSecurityTest {

  @Autowired
  private MockMvc mvc;

  @Autowired
  private ObjectMapper objectMapper;

  @MockitoBean
  private PromotionService promotionService;
  @MockitoBean
  private JwtService jwtService;
  @MockitoBean
  private UserRepository userRepository;
  @MockitoBean
  private CustomOidcUserService oidcUserService;
  @MockitoBean
  private OAuth2LoginCodeService oauth2LoginCodeService;

  @Test
  void adminPromotionEndpointsAreNeverInPublicWhitelist() {
    assertThat(PublicEndpoints.all())
        .noneMatch(path -> path.startsWith("/api/v1/promotions"));
    assertThat(PublicEndpoints.PUBLIC_GET)
        .noneMatch(path -> path.startsWith("/api/v1/promotions"));
    assertThat(PublicEndpoints.PUBLIC_CART_GET)
        .noneMatch(path -> path.startsWith("/api/v1/promotions"));
  }

  @Test
  void anonymousAndRoleUserRequestsAreRejectedAcrossAllSixAdminPromotionEndpoints() throws Exception {
    UUID id = UUID.randomUUID();
    String saveBody = validCreateJson(UUID.randomUUID());

    mvc.perform(get("/api/v1/promotions")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/v1/promotions/{id}", id)).andExpect(status().isUnauthorized());
    mvc.perform(post("/api/v1/promotions").contentType(MediaType.APPLICATION_JSON).content(saveBody))
        .andExpect(status().isUnauthorized());
    mvc.perform(put("/api/v1/promotions/{id}", id).contentType(MediaType.APPLICATION_JSON).content(saveBody))
        .andExpect(status().isUnauthorized());
    mvc.perform(patch("/api/v1/promotions/{id}/status")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"INACTIVE\"}"))
        .andExpect(status().isUnauthorized());
    mvc.perform(delete("/api/v1/promotions/{id}", id)).andExpect(status().isUnauthorized());

    stubAuthenticatedToken("user-token", RolesEnum.USER);

    mvc.perform(get("/api/v1/promotions").header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));
    mvc.perform(get("/api/v1/promotions/{id}", id).header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));
    mvc.perform(post("/api/v1/promotions")
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(saveBody))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));
    mvc.perform(put("/api/v1/promotions/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(saveBody))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));
    mvc.perform(patch("/api/v1/promotions/{id}/status", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"INACTIVE\"}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));
    mvc.perform(delete("/api/v1/promotions/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));

    verifyNoInteractions(promotionService);
  }

  @Test
  void roleAdminCrudListStatusAndErrorEnvelopeReturnSnakeCaseContract() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID promoId = UUID.randomUUID();
    UUID categoryId = UUID.randomUUID();
    PromotionResponse.Item item = sampleItem(promoId);
    PromotionResponse.Detail detail = sampleDetail(promoId, categoryId);

    when(promotionService.list("sale", "SCHEDULED", "PERCENT", "PUBLIC", "created_at,desc", 0, 20))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 20), 1));
    when(promotionService.getById(promoId)).thenReturn(detail);
    when(promotionService.create(any())).thenReturn(detail);
    when(promotionService.update(eq(promoId), any())).thenReturn(detail);
    when(promotionService.updateStatus(eq(promoId), any())).thenReturn(detail);
    doNothing().when(promotionService).delete(promoId);

    mvc.perform(get("/api/v1/promotions")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .param("q", "sale")
            .param("status", "SCHEDULED")
            .param("type", "PERCENT")
            .param("visibility", "PUBLIC")
            .param("sort", "created_at,desc")
            .param("page", "0")
            .param("size", "20"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].id").value(promoId.toString()))
        .andExpect(jsonPath("$.data[0].code").value("TITAN15"))
        .andExpect(jsonPath("$.data[0].max_discount").value(200000))
        .andExpect(jsonPath("$.data[0].min_value").value(500000))
        .andExpect(jsonPath("$.data[0].usage_limit").value(100))
        .andExpect(jsonPath("$.data[0].used_count").value(0))
        .andExpect(jsonPath("$.data[0].per_user_limit").value(1))
        .andExpect(jsonPath("$.data[0].effective_status").value("ACTIVE"))
        .andExpect(jsonPath("$.data[0].scope_type").value("CATEGORY"))
        .andExpect(jsonPath("$.data[0].target_count").value(1))
        .andExpect(jsonPath("$.data[0].version").value(0))
        .andExpect(jsonPath("$.pagination.page").value(0))
        .andExpect(jsonPath("$.pagination.size").value(20))
        .andExpect(jsonPath("$.pagination.totalElements").value(1))
        .andExpect(jsonPath("$.pagination.totalPages").value(1));

    mvc.perform(get("/api/v1/promotions/{id}", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value(promoId.toString()))
        .andExpect(jsonPath("$.data.targets[0].id").value(categoryId.toString()))
        .andExpect(jsonPath("$.data.targets[0].type").value("CATEGORY"))
        .andExpect(jsonPath("$.data.targets[0].slug").value("gong-kinh"));

    mvc.perform(post("/api/v1/promotions")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(validCreateJson(categoryId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.data.code").value("TITAN15"))
        .andExpect(jsonPath("$.data.version").value(0))
        .andExpect(jsonPath("$.data.targets[0].type").value("CATEGORY"));

    mvc.perform(put("/api/v1/promotions/{id}", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(validCreateJson(categoryId)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value(promoId.toString()));

    mvc.perform(patch("/api/v1/promotions/{id}/status", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"INACTIVE\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value(promoId.toString()));

    mvc.perform(delete("/api/v1/promotions/{id}", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data").doesNotExist());

    verify(promotionService).delete(promoId);
  }

  @Test
  void roleAdminErrorResponsesPreserveHttpStatusAndExactVietnameseMessagesWithoutCodeField()
      throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID promoId = UUID.randomUUID();

    doThrow(new AppException(ErrorCode.PROMOTION_IN_USE))
        .when(promotionService)
        .delete(promoId);

    mvc.perform(delete("/api/v1/promotions/{id}", promoId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error.message")
            .value("Không thể xóa voucher đang gắn với đơn hàng đang xử lý"))
        .andExpect(jsonPath("$.error.code").doesNotExist());

    when(promotionService.list(null, "FOO", null, null, null, 0, 20))
        .thenThrow(new AppException(ErrorCode.VALIDATION_ERROR));

    mvc.perform(get("/api/v1/promotions")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .param("status", "FOO"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").value("Dữ liệu không hợp lệ"));

    mvc.perform(get("/api/v1/promotions/not-a-uuid")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
  }

  private void stubAuthenticatedToken(String token, RolesEnum role) {
    UUID userId = UUID.randomUUID();
    when(jwtService.verifyAccessToken(token))
        .thenReturn(new AccessTokenClaims(
            userId, role.name(), UUID.randomUUID(), UUID.randomUUID(), Instant.now().plusSeconds(900)));
    User user = mock(User.class);
    when(user.getPublicId()).thenReturn(userId);
    when(user.isActive()).thenReturn(true);
    when(user.getRole()).thenReturn(role);
    when(userRepository.findByPublicId(userId)).thenReturn(Optional.of(user));
  }

  private PromotionResponse.Item sampleItem(UUID id) throws Exception {
    String json = """
        {
          "id": "%s",
          "code": "TITAN15",
          "name": "Ưu đãi gọng Titan",
          "description": "Giảm 15%% gọng kính",
          "type": "PERCENT",
          "value": 15,
          "max_discount": 200000,
          "min_value": 500000,
          "usage_limit": 100,
          "used_count": 0,
          "per_user_limit": 1,
          "start_at": "2026-12-01T00:00:00Z",
          "end_at": "2026-12-31T23:59:59Z",
          "status": "ACTIVE",
          "effective_status": "ACTIVE",
          "visibility": "PUBLIC",
          "scope_type": "CATEGORY",
          "target_count": 1,
          "version": 0,
          "created_at": "2026-12-01T00:00:00Z",
          "updated_at": "2026-12-01T00:00:00Z"
        }
        """.formatted(id);
    return objectMapper.readValue(json, PromotionResponse.Item.class);
  }

  private PromotionResponse.Detail sampleDetail(UUID id, UUID categoryId) throws Exception {
    String json = """
        {
          "id": "%s",
          "code": "TITAN15",
          "name": "Ưu đãi gọng Titan",
          "description": "Giảm 15%% gọng kính",
          "type": "PERCENT",
          "value": 15,
          "max_discount": 200000,
          "min_value": 500000,
          "usage_limit": 100,
          "used_count": 0,
          "per_user_limit": 1,
          "start_at": "2026-12-01T00:00:00Z",
          "end_at": "2026-12-31T23:59:59Z",
          "status": "ACTIVE",
          "effective_status": "ACTIVE",
          "visibility": "PUBLIC",
          "scope_type": "CATEGORY",
          "target_count": 1,
          "version": 0,
          "created_at": "2026-12-01T00:00:00Z",
          "updated_at": "2026-12-01T00:00:00Z",
          "targets": [
            {
              "id": "%s",
              "type": "CATEGORY",
              "name": "Gọng kính",
              "slug": "gong-kinh"
            }
          ]
        }
        """.formatted(id, categoryId);
    return objectMapper.readValue(json, PromotionResponse.Detail.class);
  }

  private static String validCreateJson(UUID categoryId) {
    return """
        {
          "code": " titan15 ",
          "name": "Ưu đãi gọng Titan",
          "description": "Giảm 15%% gọng kính",
          "type": "PERCENT",
          "value": 15,
          "max_discount": 200000,
          "min_value": 500000,
          "usage_limit": 100,
          "per_user_limit": 1,
          "start_at": "2026-12-01T00:00:00Z",
          "end_at": "2026-12-31T23:59:59Z",
          "status": "ACTIVE",
          "visibility": "PUBLIC",
          "scope_type": "CATEGORY",
          "target_ids": ["%s"],
          "version": 0
        }
        """.formatted(categoryId);
  }
}
