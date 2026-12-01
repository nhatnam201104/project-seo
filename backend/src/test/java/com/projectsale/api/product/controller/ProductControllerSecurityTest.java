package com.projectsale.api.product.controller;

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
import com.projectsale.api.product.dto.ProductResponse;
import com.projectsale.api.product.service.ProductService;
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
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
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
    controllers = ProductController.class,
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
class ProductControllerSecurityTest {

  private static final UUID CATEGORY_ID = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-000000000011");
  private static final UUID BRAND_ID = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-000000000001");

  @Autowired
  private MockMvc mvc;

  @MockitoBean
  private ProductService productService;
  @MockitoBean
  private JwtService jwtService;
  @MockitoBean
  private UserRepository userRepository;
  @MockitoBean
  private CustomOidcUserService oidcUserService;
  @MockitoBean
  private OAuth2LoginCodeService oauth2LoginCodeService;

  @Test
  void publicEndpointsWhitelistOnlyProductGetRoutesAndNeverAll() {
    assertThat(PublicEndpoints.PUBLIC_GET)
        .contains("/api/v1/products", "/api/v1/products/*", "/api/v1/products/id/*");
    assertThat(PublicEndpoints.all())
        .doesNotContain("/api/v1/products", "/api/v1/products/*", "/api/v1/products/id/*");
  }

  @Test
  void anonymousCanReadPublicProductsWithoutExposingStockFields() throws Exception {
    UUID id = UUID.randomUUID();
    ProductResponse.Item publicItem = sampleItem(id, null);
    ProductResponse.Detail publicDetail = sampleDetail(id, null);

    when(productService.list(null, null, null, null, null, null, null, null, 0, 20))
        .thenReturn(new PageImpl<>(List.of(publicItem), PageRequest.of(0, 20), 1));
    when(productService.getBySlug("gong-kinh-tron-acetate-titanium")).thenReturn(publicDetail);
    when(productService.getById(id)).thenReturn(publicDetail);

    String listJson = mvc.perform(get("/api/v1/products"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].id").value(id.toString()))
        .andExpect(jsonPath("$.data[0].min_price").value(1290000))
        .andExpect(jsonPath("$.data[0].has_lens").value(false))
        .andExpect(jsonPath("$.data[0].warranty_months").value(12))
        .andExpect(jsonPath("$.data[0].in_stock").value(true))
        .andExpect(jsonPath("$.data[0].variant_count").value(2))
        .andExpect(jsonPath("$.data[0].total_stock").doesNotExist())
        .andExpect(jsonPath("$.pagination.totalElements").value(1))
        .andReturn()
        .getResponse()
        .getContentAsString();
    assertThat(listJson).doesNotContain("\"total_stock\"");

    String detailJson = mvc.perform(get("/api/v1/products/gong-kinh-tron-acetate-titanium"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.slug").value("gong-kinh-tron-acetate-titanium"))
        .andExpect(jsonPath("$.data.options.lens_option[0]").value("Chỉ gọng"))
        .andExpect(jsonPath("$.data.variants[0].in_stock").value(true))
        .andExpect(jsonPath("$.data.variants[0].stock_qty").doesNotExist())
        .andReturn()
        .getResponse()
        .getContentAsString();
    assertThat(detailJson).doesNotContain("\"stock_qty\"");

    String byIdJson = mvc.perform(get("/api/v1/products/id/{id}", id))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value(id.toString()))
        .andExpect(jsonPath("$.data.variants[0].stock_qty").doesNotExist())
        .andReturn()
        .getResponse()
        .getContentAsString();
    assertThat(byIdJson).doesNotContain("\"stock_qty\"");
  }

  @Test
  void anonymousAndRoleUserAreRejectedOnProductMutations() throws Exception {
    UUID id = UUID.randomUUID();
    String payload = validCreatePayload();

    mvc.perform(post("/api/v1/products")
            .contentType(MediaType.APPLICATION_JSON)
            .content(payload))
        .andExpect(status().isUnauthorized());

    mvc.perform(put("/api/v1/products/{id}", id)
            .contentType(MediaType.APPLICATION_JSON)
            .content(payload))
        .andExpect(status().isUnauthorized());

    mvc.perform(delete("/api/v1/products/{id}", id))
        .andExpect(status().isUnauthorized());

    stubAuthenticatedToken("user-token", RolesEnum.USER);

    mvc.perform(post("/api/v1/products")
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(payload))
        .andExpect(status().isForbidden());

    mvc.perform(put("/api/v1/products/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(payload))
        .andExpect(status().isForbidden());

    mvc.perform(delete("/api/v1/products/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
        .andExpect(status().isForbidden());

    verifyNoInteractions(productService);
  }

  @Test
  void roleAdminCanCreateUpdateDeleteAndReceivesStockQtyAndProperErrorEnvelopes() throws Exception {
    stubAuthenticatedToken("admin-token", RolesEnum.ADMIN);
    UUID id = UUID.randomUUID();
    ProductResponse.Detail adminDetail = sampleDetail(id, 12);

    when(productService.create(any())).thenReturn(adminDetail);
    when(productService.update(eq(id), any())).thenReturn(adminDetail);
    doNothing().when(productService).delete(id);

    mvc.perform(post("/api/v1/products")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(validCreatePayload()))
        .andExpect(status().isCreated())
        .andExpect(header().string(HttpHeaders.LOCATION, "/api/v1/products/id/" + id))
        .andExpect(jsonPath("$.data.id").value(id.toString()))
        .andExpect(jsonPath("$.data.variants[0].stock_qty").value(12));

    mvc.perform(put("/api/v1/products/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(validCreatePayload()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.slug").value("gong-kinh-tron-acetate-titanium"));

    mvc.perform(delete("/api/v1/products/{id}", id)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data").doesNotExist());

    verify(productService).delete(id);

    UUID missingId = UUID.randomUUID();
    doThrow(new AppException(ErrorCode.PRODUCT_SKU_CONFLICT,
        ErrorCode.PRODUCT_SKU_CONFLICT.defaultMessage(),
        "SKU trùng lặp: PS-DUP"))
        .when(productService)
        .create(any());
    doThrow(new AppException(ErrorCode.PRODUCT_NOT_FOUND))
        .when(productService)
        .delete(missingId);

    mvc.perform(post("/api/v1/products")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content(validCreatePayload()))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.PRODUCT_SKU_CONFLICT.defaultMessage()))
        .andExpect(jsonPath("$.error.detailMessage").value("SKU trùng lặp: PS-DUP"));

    mvc.perform(delete("/api/v1/products/{id}", missingId)
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.error.message").value(ErrorCode.PRODUCT_NOT_FOUND.defaultMessage()));

    mvc.perform(post("/api/v1/products")
            .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\":\"\",\"category_id\":\"" + CATEGORY_ID + "\",\"brand_id\":\"" + BRAND_ID + "\",\"variants\":[]}"))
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

  private static String validCreatePayload() {
    return """
        {
          "name": "Gọng kính tròn Acetate – Titanium",
          "category_id": "%s",
          "brand_id": "%s",
          "description": "Mô tả chi tiết",
          "thumbnail_url": "/landing/panel-shell-800.webp",
          "warranty_months": 12,
          "gender": "UNISEX",
          "has_lens": false,
          "face_tags": ["Mặt vuông"],
          "status": "ACTIVE",
          "images": [
            {
              "url": "/landing/panel-shell-800.webp",
              "alt": "Ảnh chính",
              "sort_order": 0
            }
          ],
          "variants": [
            {
              "sku": "PS-TEST-001",
              "color": "Đen",
              "size": "48□20",
              "material": "Acetate",
              "lens_option": "Chỉ gọng",
              "price": 1290000,
              "stock_qty": 12
            }
          ]
        }
        """.formatted(CATEGORY_ID, BRAND_ID);
  }

  private static ProductResponse.Item sampleItem(UUID id, Long totalStock) {
    return new ProductResponse.Item(
        id,
        "gong-kinh-tron-acetate-titanium",
        "Gọng kính tròn Acetate – Titanium",
        "/landing/panel-shell-800.webp",
        1290000L,
        "UNISEX",
        false,
        12,
        BigDecimal.valueOf(4.8),
        0,
        true,
        2L,
        totalStock,
        StatusEnum.ACTIVE,
        new ProductResponse.BrandSummary(BRAND_ID, "Atelier Mira", "atelier-mira"),
        new ProductResponse.CategorySummary(CATEGORY_ID, "Gọng kính tròn", "gong-kinh-tron"),
        Instant.parse("2026-11-20T12:00:00Z"),
        Instant.parse("2026-11-20T12:00:00Z"));
  }

  private static ProductResponse.Detail sampleDetail(UUID id, Integer stockQty) {
    return new ProductResponse.Detail(
        id,
        "gong-kinh-tron-acetate-titanium",
        "Gọng kính tròn Acetate – Titanium",
        "Mô tả chi tiết",
        1290000L,
        "UNISEX",
        false,
        12,
        BigDecimal.valueOf(4.8),
        0,
        "/landing/panel-shell-800.webp",
        List.of("Mặt vuông"),
        "Gọng kính tròn Acetate – Titanium — ProjectSale",
        "Mô tả SEO",
        "/landing/panel-shell-800.webp",
        StatusEnum.ACTIVE,
        new ProductResponse.BrandSummary(BRAND_ID, "Atelier Mira", "atelier-mira"),
        new ProductResponse.CategoryDetail(
            CATEGORY_ID,
            "Gọng kính tròn",
            "gong-kinh-tron",
            List.of(
                new ProductResponse.CategoryCrumb(UUID.randomUUID(), "Gọng kính", "gong-kinh"),
                new ProductResponse.CategoryCrumb(CATEGORY_ID, "Gọng kính tròn", "gong-kinh-tron"))),
        new ProductResponse.Options(
            List.of("Đen"),
            List.of("48□20"),
            List.of("Acetate"),
            List.of("Chỉ gọng")),
        List.of(new ProductResponse.ImageItem(
            UUID.randomUUID(), "/landing/panel-shell-800.webp", "Ảnh chính", 0)),
        List.of(new ProductResponse.VariantItem(
            UUID.randomUUID(),
            "PS-TEST-001",
            "Đen",
            "48□20",
            "Acetate",
            "Chỉ gọng",
            1290000L,
            true,
            stockQty)),
        Instant.parse("2026-11-20T12:00:00Z"),
        Instant.parse("2026-11-20T12:00:00Z"));
  }
}
