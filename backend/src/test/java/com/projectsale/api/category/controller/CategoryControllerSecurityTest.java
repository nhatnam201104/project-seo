package com.projectsale.api.category.controller;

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
import com.projectsale.api.category.dto.CategoryResponse;
import com.projectsale.api.category.service.CategoryService;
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
    controllers = CategoryController.class,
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
class CategoryControllerSecurityTest {

  @Autowired
  private MockMvc mvc;

  @MockitoBean
  private CategoryService categoryService;
  @MockitoBean
  private JwtService jwtService;
  @MockitoBean
  private UserRepository userRepository;
  @MockitoBean
  private CustomOidcUserService oidcUserService;
  @MockitoBean
  private OAuth2LoginCodeService oauth2LoginCodeService;

  @Test
  void anonymousCanReadAllPublicCategoryEndpointsWithSnakeCaseContract() throws Exception {
    UUID parentId = UUID.randomUUID();
    UUID id = UUID.randomUUID();
    CategoryResponse.Item item = sampleItem(id, parentId);
    CategoryResponse.TreeNode treeNode = sampleTreeNode(id, parentId);
    CategoryResponse.Detail detail = sampleDetail(id, parentId);

    when(categoryService.list(null, null, null, 0, 20))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 20), 1));
    when(categoryService.tree(null)).thenReturn(List.of(treeNode));
    when(categoryService.getBySlug("kinh-ram")).thenReturn(detail);
    when(categoryService.getById(id)).thenReturn(item);

    mvc.perform(get("/api/v1/categories"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].id").value(id.toString()))
        .andExpect(jsonPath("$.data[0].parent_id").value(parentId.toString()))
        .andExpect(jsonPath("$.data[0].path").value("/1/5/"))
        .andExpect(jsonPath("$.data[0].depth").value(2))
        .andExpect(jsonPath("$.data[0].image_url").value("/images/categories/kinh-ram.webp"))
        .andExpect(jsonPath("$.data[0].meta_title").value("Kính râm"))
        .andExpect(jsonPath("$.data[0].meta_description").value("Mô tả kính râm"))
        .andExpect(jsonPath("$.data[0].product_count").value(8))
        .andExpect(jsonPath("$.data[0].created_at").value("2026-12-01T02:00:00Z"))
        .andExpect(jsonPath("$.data[0].updated_at").value("2026-12-01T02:30:00Z"))
        .andExpect(jsonPath("$.pagination.page").value(0))
        .andExpect(jsonPath("$.pagination.size").value(20))
        .andExpect(jsonPath("$.pagination.totalElements").value(1))
        .andExpect(jsonPath("$.pagination.totalPages").value(1));

    mvc.perform(get("/api/v1/categories/tree"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.pagination").doesNotExist())
        .andExpect(jsonPath("$.data[0].slug").value("kinh-ram"))
        .andExpect(jsonPath("$.data[0].children").isArray());

    mvc.perform(get("/api/v1/categories/kinh-ram"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.slug").value("kinh-ram"))
        .andExpect(jsonPath("$.data.breadcrumb[0].slug").value("mat-kinh"))
        .andExpect(jsonPath("$.data.breadcrumb[1].slug").value("kinh-ram"))
        .andExpect(jsonPath("$.data.children").isArray());

    mvc.perform(get("/api/v1/categories/id/{id}", id))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value(id.toString()));
  }

  @Test
  void getByInvalidUuidReturnsBadRequest() throws Exception {
    mvc.perform(get("/api/v1/categories/id/not-a-uuid"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
    verifyNoInteractions(categoryService);
  }

  @Test
  void anonymousWriteRequestsReturnUnauthorized() throws Exception {
    UUID id = UUID.randomUUID();
    String body = """
        {"name":"Kính râm","status":"ACTIVE"}
        """;

    mvc.perform(post("/api/v1/categories").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    mvc.perform(put("/api/v1/categories/{id}", id).contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    mvc.perform(delete("/api/v1/categories/{id}", id))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    verifyNoInteractions(categoryService);
  }

  @Test
  void roleUserWriteRequestsReturnForbiddenEnvelope() throws Exception {
    stubAuthenticatedToken("user-token", RolesEnum.USER);
    UUID id = UUID.randomUUID();
    String body = """
        {"name":"Kính râm","status":"ACTIVE"}
        """;

    mvc.perform(post("/api/v1/categories")
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()))
        .andExpect(jsonPath("$.data").doesNotExist());

    mvc.perform(put("/api/v1/categories/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));

    mvc.perform(delete("/api/v1/categories/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.FORBIDDEN.defaultMessage()));

    verifyNoInteractions(categoryService);
  }

  @Test
  void roleAdminCanCreateUpdateAndDeleteCategory() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID parentId = UUID.randomUUID();
    UUID id = UUID.randomUUID();
    CategoryResponse.Item item = sampleItem(id, parentId);
    when(categoryService.create(any())).thenReturn(item);
    when(categoryService.update(eq(id), any())).thenReturn(item);
    doNothing().when(categoryService).delete(id);

    mvc.perform(post("/api/v1/categories")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Kính râm","image_url":"/images/categories/kinh-ram.webp","status":"ACTIVE"}
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string(HttpHeaders.LOCATION, "/api/v1/categories/id/" + id))
        .andExpect(jsonPath("$.data.id").value(id.toString()));

    mvc.perform(put("/api/v1/categories/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Kính râm mới","slug":"tampered-slug","status":"ACTIVE"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.slug").value("kinh-ram"));

    mvc.perform(delete("/api/v1/categories/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data").doesNotExist());

    verify(categoryService).delete(id);
  }

  @Test
  void roleAdminCreateRejectsInvalidNameImageUrlStatusAndParentId() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);

    for (String payload : List.of(
        """
            {"name":"   ","status":"ACTIVE"}
            """,
        """
            {"name":"Kính râm","image_url":"javascript:alert(1)","status":"ACTIVE"}
            """,
        """
            {"name":"Kính râm","image_url":"data:image/png;base64,abc","status":"ACTIVE"}
            """,
        """
            {"name":"Kính râm","status":"PENDING"}
            """,
        """
            {"name":"Kính râm","status":"UNACTIVE"}
            """,
        """
            {"name":"Kính râm","parent_id":"not-a-uuid","status":"ACTIVE"}
            """)) {
      mvc.perform(post("/api/v1/categories")
              .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
              .contentType(MediaType.APPLICATION_JSON)
              .content(payload))
          .andExpect(status().isBadRequest())
          .andExpect(jsonPath("$.error.message").isNotEmpty());
    }

    verifyNoInteractions(categoryService);
  }

  @Test
  void roleAdminDeleteReturnsConflictWhenCategoryHasChildrenOrProducts() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID idWithChildren = UUID.randomUUID();
    UUID idInUse = UUID.randomUUID();
    doThrow(new AppException(ErrorCode.CATEGORY_HAS_CHILDREN))
        .when(categoryService)
        .delete(idWithChildren);
    doThrow(new AppException(
        ErrorCode.CATEGORY_IN_USE,
        "Không thể xóa danh mục vì vẫn còn 2 sản phẩm đang liên kết"))
        .when(categoryService)
        .delete(idInUse);

    mvc.perform(delete("/api/v1/categories/{id}", idWithChildren)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.CATEGORY_HAS_CHILDREN.defaultMessage()));

    mvc.perform(delete("/api/v1/categories/{id}", idInUse)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error.message")
            .value("Không thể xóa danh mục vì vẫn còn 2 sản phẩm đang liên kết"));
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

  private static CategoryResponse.Item sampleItem(UUID id, UUID parentId) {
    return new CategoryResponse.Item(
        id,
        "Kính râm",
        "kinh-ram",
        parentId,
        "/1/5/",
        2,
        "/images/categories/kinh-ram.webp",
        "Kính râm",
        "Mô tả kính râm",
        StatusEnum.ACTIVE,
        8L,
        Instant.parse("2026-12-01T02:00:00Z"),
        Instant.parse("2026-12-01T02:30:00Z"));
  }

  private static CategoryResponse.TreeNode sampleTreeNode(UUID id, UUID parentId) {
    return new CategoryResponse.TreeNode(
        id,
        "Kính râm",
        "kinh-ram",
        parentId,
        "/1/5/",
        2,
        "/images/categories/kinh-ram.webp",
        "Kính râm",
        "Mô tả kính râm",
        StatusEnum.ACTIVE,
        8L,
        Instant.parse("2026-12-01T02:00:00Z"),
        Instant.parse("2026-12-01T02:30:00Z"),
        List.of());
  }

  private static CategoryResponse.Detail sampleDetail(UUID id, UUID parentId) {
    return new CategoryResponse.Detail(
        id,
        "Kính râm",
        "kinh-ram",
        parentId,
        "/1/5/",
        2,
        "/images/categories/kinh-ram.webp",
        "Kính râm",
        "Mô tả kính râm",
        StatusEnum.ACTIVE,
        8L,
        Instant.parse("2026-12-01T02:00:00Z"),
        Instant.parse("2026-12-01T02:30:00Z"),
        List.of(
            new CategoryResponse.Crumb(parentId, "Mắt kính", "mat-kinh"),
            new CategoryResponse.Crumb(id, "Kính râm", "kinh-ram")),
        List.of());
  }
}
