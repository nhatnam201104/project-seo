package com.projectsale.api.brand.controller;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
class BrandControllerEdgeCaseTest {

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
  void invalidNumericQueryParamsAndValidationExceptionsReturnStructuredBadRequest() throws Exception {
    mvc.perform(get("/api/v1/brands").param("page", "not-an-int"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    mvc.perform(get("/api/v1/brands").param("size", "abc"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    verifyNoInteractions(brandService);

    String longCategory = "a".repeat(151);
    when(brandService.list(null, null, longCategory, null, false, 0, 20))
        .thenThrow(AppException.validation("Slug danh mục tối đa 150 ký tự"));

    mvc.perform(get("/api/v1/brands").param("category", longCategory))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.data").doesNotExist())
        .andExpect(jsonPath("$.error.message").value("Slug danh mục tối đa 150 ký tự"));
  }

  @Test
  void roleUserGetSupportsPreviewSerializationWithNullImageZeroPriceAndOutOfStockWithoutLeakingRating()
      throws Exception {
    stubAuthenticatedToken("member-token", RolesEnum.USER);
    UUID brandId = UUID.randomUUID();
    UUID prodId = UUID.randomUUID();

    BrandResponse.Item item = new BrandResponse.Item(
        brandId,
        "Sora Eyewear",
        "sora-eyewear",
        null,
        null,
        null,
        null,
        StatusEnum.ACTIVE,
        0L,
        Instant.parse("2026-11-30T10:15:00Z"),
        Instant.parse("2026-11-30T11:20:00Z"),
        List.of(new BrandResponse.CategoryLine("trong-kinh", "Tròng kính")),
        List.of(new BrandResponse.PreviewProduct(
            prodId,
            "trong-kinh-chong-anh-sang-xanh",
            "Tròng kính chống ánh sáng xanh — Đặc biệt",
            null,
            0L,
            false)));

    when(brandService.list("   ", "INACTIVE", "   ", "productCount,desc", true, 0, 12))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 12), 1));

    mvc.perform(get("/api/v1/brands")
            .header(HttpHeaders.AUTHORIZATION, "Bearer member-token")
            .param("q", "   ")
            .param("status", "INACTIVE")
            .param("category", "   ")
            .param("sort", "productCount,desc")
            .param("includePreview", "true")
            .param("page", "0")
            .param("size", "12"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[0].slug").value("sora-eyewear"))
        .andExpect(jsonPath("$.data[0].category_lines[0].slug").value("trong-kinh"))
        .andExpect(jsonPath("$.data[0].category_lines[0].name").value("Tròng kính"))
        .andExpect(jsonPath("$.data[0].preview_products[0].id").value(prodId.toString()))
        .andExpect(jsonPath("$.data[0].preview_products[0].name").value("Tròng kính chống ánh sáng xanh — Đặc biệt"))
        .andExpect(jsonPath("$.data[0].preview_products[0].primary_image_url").value(nullValue()))
        .andExpect(jsonPath("$.data[0].preview_products[0].min_price").value(0))
        .andExpect(jsonPath("$.data[0].preview_products[0].in_stock").value(false))
        .andExpect(jsonPath("$.data[0].preview_products[0].rating_avg").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].review_count").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].stock_qty").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].total_stock").doesNotExist());

    verify(brandService).list("   ", "INACTIVE", "   ", "productCount,desc", true, 0, 12);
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
}
