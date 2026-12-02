package com.projectsale.api.brand.controller;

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.service.BrandService;
import com.projectsale.api.user.repository.UserRepository;
import com.projectsale.common.config.RestAuthenticationEntryPoint;
import com.projectsale.common.config.SecurityConfig;
import com.projectsale.common.exception.ApiExceptionHandler;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.common.web.ClientRequestResolver;
import com.projectsale.common.web.ProxyProperties;
import com.projectsale.entity.User;
import com.projectsale.enums.RolesEnum;
import com.projectsale.enums.StatusEnum;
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
    controllers = BrandController.class,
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
class BrandControllerSecurityTest {

  @Autowired
  private MockMvc mvc;

  @MockitoBean
  private BrandService brandService;
  @MockitoBean
  private JwtService jwtService;
  @MockitoBean
  private UserRepository userRepository;
  @MockitoBean
  private CustomOidcUserService oidcUserService;
  @MockitoBean
  private OAuth2LoginCodeService oauth2LoginCodeService;

  @Test
  void anonymousCanReadPublicBrandEndpointsWithSnakeCaseContract() throws Exception {
    UUID id = UUID.randomUUID();
    BrandResponse.Item item = sampleItem(id);
    when(brandService.list(null, null, null, null, false, 0, 20))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 20), 1));
    when(brandService.getBySlug("ray-ban")).thenReturn(item);
    when(brandService.getById(id)).thenReturn(item);

    mvc.perform(get("/api/v1/brands"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].id").value(id.toString()))
        .andExpect(jsonPath("$.data[0].logo_url").value("https://cdn.projectsale.vn/ray-ban.webp"))
        .andExpect(jsonPath("$.data[0].meta_title").value("Ray-Ban"))
        .andExpect(jsonPath("$.data[0].meta_description").value("Ray-Ban desc"))
        .andExpect(jsonPath("$.data[0].product_count").value(12))
        .andExpect(jsonPath("$.data[0].created_at").value("2026-11-30T10:15:00Z"))
        .andExpect(jsonPath("$.data[0].updated_at").value("2026-11-30T11:20:00Z"))
        .andExpect(jsonPath("$.data[0].category_lines").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products").doesNotExist())
        .andExpect(jsonPath("$.pagination.page").value(0))
        .andExpect(jsonPath("$.pagination.size").value(20))
        .andExpect(jsonPath("$.pagination.totalElements").value(1))
        .andExpect(jsonPath("$.pagination.totalPages").value(1));

    mvc.perform(get("/api/v1/brands/ray-ban"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.slug").value("ray-ban"))
        .andExpect(jsonPath("$.data.category_lines").doesNotExist())
        .andExpect(jsonPath("$.data.preview_products").doesNotExist());

    mvc.perform(get("/api/v1/brands/id/{id}", id))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value(id.toString()));
  }

  @Test
  void anonymousListSupportsCategorySortProductCountAndIncludePreviewWithoutLeakingRatingOrStock() throws Exception {
    UUID brandId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();
    BrandResponse.Item item = new BrandResponse.Item(
        brandId,
        "Atelier Mira",
        "atelier-mira",
        "/landing/panel-shell-800.webp",
        "Gọng kính thủ công",
        "Atelier Mira",
        "Atelier Mira desc",
        StatusEnum.ACTIVE,
        4L,
        Instant.parse("2026-11-01T08:00:00Z"),
        Instant.parse("2026-11-01T08:00:00Z"),
        List.of(new BrandResponse.CategoryLine("gong-kinh", "Gọng kính")),
        List.of(new BrandResponse.PreviewProduct(
            productId,
            "gong-kinh-tron-acetate-titanium",
            "Gọng kính tròn Acetate – Titanium",
            "/landing/panel-shell-800.webp",
            1290000L,
            true)));
    when(brandService.list("atelier", null, "kinh-mat", "productCount,desc", true, 0, 12))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 12), 1));

    mvc.perform(get("/api/v1/brands")
            .param("q", "atelier")
            .param("category", "kinh-mat")
            .param("sort", "productCount,desc")
            .param("includePreview", "true")
            .param("page", "0")
            .param("size", "12"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[0].slug").value("atelier-mira"))
        .andExpect(jsonPath("$.data[0].category_lines[0].slug").value("gong-kinh"))
        .andExpect(jsonPath("$.data[0].category_lines[0].name").value("Gọng kính"))
        .andExpect(jsonPath("$.data[0].preview_products[0].id").value(productId.toString()))
        .andExpect(jsonPath("$.data[0].preview_products[0].slug").value("gong-kinh-tron-acetate-titanium"))
        .andExpect(jsonPath("$.data[0].preview_products[0].name").value("Gọng kính tròn Acetate – Titanium"))
        .andExpect(jsonPath("$.data[0].preview_products[0].primary_image_url").value("/landing/panel-shell-800.webp"))
        .andExpect(jsonPath("$.data[0].preview_products[0].min_price").value(1290000))
        .andExpect(jsonPath("$.data[0].preview_products[0].in_stock").value(true))
        .andExpect(jsonPath("$.data[0].preview_products[0].rating_avg").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].review_count").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].stock_qty").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].total_stock").doesNotExist());

    verify(brandService).list("atelier", null, "kinh-mat", "productCount,desc", true, 0, 12);
  }

  @Test
  void anonymousListWithIncludePreviewTrueSerializesEmptyArraysWhenBrandHasNoProducts() throws Exception {
    UUID brandId = UUID.randomUUID();
    BrandResponse.Item emptyPreviewItem = new BrandResponse.Item(
        brandId,
        "Minimal Lab",
        "minimal-lab",
        null,
        null,
        null,
        null,
        StatusEnum.ACTIVE,
        0L,
        Instant.parse("2026-11-01T08:00:00Z"),
        Instant.parse("2026-11-01T08:00:00Z"),
        List.of(),
        List.of());
    when(brandService.list(null, null, null, null, true, 0, 20))
        .thenReturn(new PageImpl<>(List.of(emptyPreviewItem), PageRequest.of(0, 20), 1));

    mvc.perform(get("/api/v1/brands").param("includePreview", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[0].category_lines").isArray())
        .andExpect(jsonPath("$.data[0].category_lines").isEmpty())
        .andExpect(jsonPath("$.data[0].preview_products").isArray())
        .andExpect(jsonPath("$.data[0].preview_products").isEmpty());
  }

  @Test
  void listRejectsInvalidIncludePreviewAndUnknownSlugReturnsNotFound() throws Exception {
    mvc.perform(get("/api/v1/brands").param("includePreview", "abc"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
    verifyNoInteractions(brandService);

    when(brandService.getBySlug("archive-lab-hidden"))
        .thenThrow(new AppException(ErrorCode.BRAND_NOT_FOUND, "Không tìm thấy thương hiệu"));

    mvc.perform(get("/api/v1/brands/archive-lab-hidden"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
  }

  @Test
  void getByInvalidUuidReturnsBadRequest() throws Exception {
    mvc.perform(get("/api/v1/brands/id/not-a-uuid"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
    verifyNoInteractions(brandService);
  }

  @Test
  void anonymousWriteRequestsReturnUnauthorized() throws Exception {
    UUID id = UUID.randomUUID();
    String body = """
        {"name":"Ray-Ban","status":"ACTIVE"}
        """;

    mvc.perform(post("/api/v1/brands").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    mvc.perform(put("/api/v1/brands/{id}", id).contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    mvc.perform(delete("/api/v1/brands/{id}", id))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    verifyNoInteractions(brandService);
  }

  @Test
  void roleUserWriteRequestsReturnForbiddenEnvelope() throws Exception {
    stubAuthenticatedToken("user-token", RolesEnum.USER);
    UUID id = UUID.randomUUID();
    String body = """
        {"name":"Ray-Ban","status":"ACTIVE"}
        """;

    mvc.perform(post("/api/v1/brands")
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()))
        .andExpect(jsonPath("$.data").doesNotExist());

    mvc.perform(put("/api/v1/brands/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));

    mvc.perform(delete("/api/v1/brands/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));

    verifyNoInteractions(brandService);
  }

  @Test
  void roleAdminCanCreateUpdateAndDeleteBrand() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID id = UUID.randomUUID();
    BrandResponse.Item item = sampleItem(id);
    when(brandService.create(any())).thenReturn(item);
    when(brandService.update(eq(id), any())).thenReturn(item);
    doNothing().when(brandService).delete(id);

    mvc.perform(post("/api/v1/brands")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Ray-Ban","logo_url":"https://cdn.projectsale.vn/ray-ban.webp","status":"ACTIVE"}
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string(HttpHeaders.LOCATION, "/api/v1/brands/id/" + id))
        .andExpect(jsonPath("$.data.id").value(id.toString()));

    mvc.perform(put("/api/v1/brands/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Ray-Ban Official","slug":"tampered-slug","status":"ACTIVE"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.slug").value("ray-ban"));

    mvc.perform(delete("/api/v1/brands/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data").doesNotExist());

    verify(brandService).delete(id);
  }

  @Test
  void roleAdminCreateRejectsInvalidNameLogoUrlAndStatus() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);

    for (String payload : List.of(
        """
            {"name":"   ","status":"ACTIVE"}
            """,
        """
            {"name":"Ray-Ban","logo_url":"javascript:alert(1)","status":"ACTIVE"}
            """,
        """
            {"name":"Ray-Ban","logo_url":"data:image/png;base64,abc","status":"ACTIVE"}
            """,
        """
            {"name":"Ray-Ban","status":"PENDING"}
            """,
        """
            {"name":"Ray-Ban","status":"UNACTIVE"}
            """)) {
      mvc.perform(post("/api/v1/brands")
              .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
              .contentType(MediaType.APPLICATION_JSON)
              .content(payload))
          .andExpect(status().isBadRequest())
          .andExpect(jsonPath("$.error.message").isNotEmpty());
    }

    verifyNoInteractions(brandService);
  }

  @Test
  void roleAdminDeleteReturnsConflictWhenBrandIsInUse() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID id = UUID.randomUUID();
    doThrow(new AppException(ErrorCode.BRAND_IN_USE, "Không thể xóa thương hiệu vì vẫn còn 2 sản phẩm đang liên kết"))
        .when(brandService)
        .delete(id);

    mvc.perform(delete("/api/v1/brands/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error.message").value("Không thể xóa thương hiệu vì vẫn còn 2 sản phẩm đang liên kết"));
  }

  @Test
  void healthEndpointsRemainPublicWhileActuatorEnvRemainsProtected() throws Exception {
    for (String path : List.of("/actuator/health", "/actuator/health/readiness")) {
      int statusCode = mvc.perform(get(path)).andReturn().getResponse().getStatus();
      assertThat(statusCode).as(path).isNotIn(401, 403);
    }
    mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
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

  private static BrandResponse.Item sampleItem(UUID id) {
    return new BrandResponse.Item(
        id,
        "Ray-Ban",
        "ray-ban",
        "https://cdn.projectsale.vn/ray-ban.webp",
        "Eyewear icon",
        "Ray-Ban",
        "Ray-Ban desc",
        StatusEnum.ACTIVE,
        12L,
        Instant.parse("2026-11-30T10:15:00Z"),
        Instant.parse("2026-11-30T11:20:00Z"));
  }
}
