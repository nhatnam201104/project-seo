package com.projectsale.api.brand.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.projectsale.api.auth.security.JwtAuthenticationFilter;
import com.projectsale.api.auth.security.JwtService;
import com.projectsale.api.auth.security.RateLimitingFilter;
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
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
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
class BrandPublicContractTest {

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
  void listWithCategorySortAndIncludePreviewSerializesSafeSnakeCasePayload() throws Exception {
    UUID brandId = UUID.randomUUID();
    UUID productId = UUID.randomUUID();
    BrandResponse.Item item = new BrandResponse.Item(
        brandId,
        "Atelier Mira",
        "atelier-mira",
        "/landing/panel-shell-800.webp",
        "Thương hiệu thiết kế tinh giản",
        "Atelier Mira",
        "Mô tả SEO Atelier Mira",
        StatusEnum.ACTIVE,
        4L,
        Instant.parse("2026-11-01T08:00:00Z"),
        Instant.parse("2026-11-01T08:00:00Z"),
        List.of(new BrandResponse.CategoryLine("gong-kinh", "Gọng kính")),
        List.of(new BrandResponse.PreviewProduct(
            productId,
            "gong-kinh-tron-acetate-titanium",
            "Gọng kính tròn Acetate Titanium",
            "/landing/panel-shell-800.webp",
            1850000L,
            true)));

    when(brandService.list(null, null, "gong-kinh", "productCount,desc", true, 0, 12))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 12), 1));

    mvc.perform(get("/api/v1/brands")
            .param("category", "gong-kinh")
            .param("sort", "productCount,desc")
            .param("includePreview", "true")
            .param("page", "0")
            .param("size", "12"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].id").value(brandId.toString()))
        .andExpect(jsonPath("$.data[0].slug").value("atelier-mira"))
        .andExpect(jsonPath("$.data[0].product_count").value(4))
        .andExpect(jsonPath("$.data[0].category_lines[0].slug").value("gong-kinh"))
        .andExpect(jsonPath("$.data[0].category_lines[0].name").value("Gọng kính"))
        .andExpect(jsonPath("$.data[0].preview_products[0].id").value(productId.toString()))
        .andExpect(jsonPath("$.data[0].preview_products[0].slug").value("gong-kinh-tron-acetate-titanium"))
        .andExpect(jsonPath("$.data[0].preview_products[0].name").value("Gọng kính tròn Acetate Titanium"))
        .andExpect(jsonPath("$.data[0].preview_products[0].primary_image_url").value("/landing/panel-shell-800.webp"))
        .andExpect(jsonPath("$.data[0].preview_products[0].min_price").value(1850000))
        .andExpect(jsonPath("$.data[0].preview_products[0].in_stock").value(true))
        .andExpect(jsonPath("$.data[0].preview_products[0].rating_avg").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].review_count").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].stock_qty").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products[0].total_stock").doesNotExist())
        .andExpect(jsonPath("$.pagination.page").value(0))
        .andExpect(jsonPath("$.pagination.size").value(12))
        .andExpect(jsonPath("$.pagination.totalElements").value(1))
        .andExpect(jsonPath("$.pagination.totalPages").value(1));

    verify(brandService).list(null, null, "gong-kinh", "productCount,desc", true, 0, 12);
  }

  @Test
  void listDefaultOmitsCategoryLinesAndPreviewProductsAndSupportsProductCountSort() throws Exception {
    UUID brandId = UUID.randomUUID();
    BrandResponse.Item item = new BrandResponse.Item(
        brandId,
        "Kuro Optics",
        "kuro-optics",
        "/landing/kuro.webp",
        "Titanium tối giản",
        null,
        null,
        StatusEnum.ACTIVE,
        5L,
        Instant.parse("2026-11-01T08:00:00Z"),
        Instant.parse("2026-11-01T08:00:00Z"));

    when(brandService.list(null, null, "productCount,desc", 0, 20))
        .thenReturn(new PageImpl<>(List.of(item), PageRequest.of(0, 20), 1));

    mvc.perform(get("/api/v1/brands").param("sort", "productCount,desc"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[0].slug").value("kuro-optics"))
        .andExpect(jsonPath("$.data[0].product_count").value(5))
        .andExpect(jsonPath("$.data[0].category_lines").doesNotExist())
        .andExpect(jsonPath("$.data[0].preview_products").doesNotExist());

    verify(brandService).list(null, null, "productCount,desc", 0, 20);
  }

  @Test
  void listPropagatesBadRequestAndGetBySlugPropagatesNotFoundEnvelope() throws Exception {
    when(brandService.list(null, null, "gong-kinh", "ratingAvg,desc", false, 0, 20))
        .thenThrow(new AppException(ErrorCode.VALIDATION_ERROR, "Tham số sort không hợp lệ"));
    when(brandService.getBySlug("thuong-hieu-khong-ton-tai"))
        .thenThrow(new AppException(ErrorCode.BRAND_NOT_FOUND));

    mvc.perform(get("/api/v1/brands")
            .param("category", "gong-kinh")
            .param("sort", "ratingAvg,desc"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").value("Tham số sort không hợp lệ"))
        .andExpect(jsonPath("$.data").doesNotExist())
        .andExpect(jsonPath("$.pagination").doesNotExist());

    mvc.perform(get("/api/v1/brands/thuong-hieu-khong-ton-tai"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.error.message").isNotEmpty())
        .andExpect(jsonPath("$.data").doesNotExist());
  }
}
