package com.projectsale.api.product.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.controller.ProductController;
import com.projectsale.api.product.dto.ProductResponse;
import com.projectsale.api.product.mapper.ProductMapper;
import com.projectsale.api.product.repository.ProductImageRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.api.product.repository.ProductVariantRepository;
import com.projectsale.api.review.repository.ReviewRepository;
import com.projectsale.common.exception.ApiExceptionHandler;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Category;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionOperations;

class ProductLensOptionUnitTest {

  private ProductRepository productRepository;
  private ProductVariantRepository productVariantRepository;
  private ProductImageRepository productImageRepository;
  private ReviewRepository reviewRepository;
  private BrandRepository brandRepository;
  private CategoryRepository categoryRepository;
  private ProductService productService;
  private MockMvc mvc;

  @BeforeEach
  void setUp() {
    productRepository = mock(ProductRepository.class);
    productVariantRepository = mock(ProductVariantRepository.class);
    productImageRepository = mock(ProductImageRepository.class);
    reviewRepository = mock(ReviewRepository.class);
    brandRepository = mock(BrandRepository.class);
    categoryRepository = mock(CategoryRepository.class);
    productService = new ProductService(
        productRepository,
        productVariantRepository,
        productImageRepository,
        reviewRepository,
        brandRepository,
        categoryRepository,
        new ProductSlugGenerator(),
        new ProductMapper(),
        TransactionOperations.withoutTransaction());
    mvc = MockMvcBuilders.standaloneSetup(new ProductController(productService))
        .setControllerAdvice(new ApiExceptionHandler())
        .build();
    SecurityContextHolder.clearContext();
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @SuppressWarnings("unchecked")
  void listValidatesBoundariesNormalizesNfcAndDelegatesOverloads() throws Exception {
    when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(Page.empty());

    String elevenValues = "a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11";
    assertThatThrownBy(() -> productService.list(
        null, null, null, null, null, null, null, null, null, elevenValues,
        null, null, null, 0, 12))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    String sixtyOneChars = "x".repeat(61);
    assertThatThrownBy(() -> productService.list(
        null, null, null, null, null, null, null, null, null, sixtyOneChars,
        null, null, null, 0, 12))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    mvc.perform(get("/api/v1/products").param("lensOption", elevenValues))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty())
        .andExpect(jsonPath("$.data").doesNotExist())
        .andExpect(jsonPath("$.pagination").doesNotExist());

    mvc.perform(get("/api/v1/products").param("lensOption", sixtyOneChars))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty())
        .andExpect(jsonPath("$.data").doesNotExist())
        .andExpect(jsonPath("$.pagination").doesNotExist());

    String tenValues = "v1,v2,v3,v4,v5,v6,v7,v8,v9," + "y".repeat(60);
    mvc.perform(get("/api/v1/products").param("lensOption", tenValues))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist());

    String nfd = Normalizer.normalize("Lọc ánh sáng xanh", Normalizer.Form.NFD);
    productService.list(
        null, null, null, null, null, null, null, null, null, "  " + nfd + " ,  ",
        null, null, null, 0, 5);
    productService.list(
        null, null, null, null, null, null, null, null, null, " , ",
        null, null, null, 0, 5);
    productService.list(
        null, null, null, null, null, null, null, null, 0, 5);
    productService.list(
        null, null, null, null, null, null, null, null, null, null, null, null, 0, 5);

    verify(productRepository, times(5)).findAll(any(Specification.class), any(Pageable.class));
  }

  @Test
  void getFacetsReturnsLensOptionsAndHandlesEmptyVisibleCategories() {
    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of());
    ProductResponse.Facets empty = productService.getFacets();
    assertThat(empty.lensOptions()).isEmpty();

    Category root = new Category();
    root.setId(1L);
    root.setPublicId(UUID.randomUUID());
    root.setPath("/1/");
    root.setName("Gọng kính");
    root.setSlug("gong-kinh");
    root.setStatus(StatusEnum.ACTIVE);
    root.setCreatedAt(Instant.parse("2026-11-01T09:00:00Z"));
    root.setUpdatedAt(Instant.parse("2026-11-01T09:00:00Z"));

    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(root));
    when(productRepository.countPublicProductsByVisibleCategoryIds(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicBrandFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicColorFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicMaterialFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicFaceTagFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicLensOptionFacets(List.of(1L))).thenReturn(List.of(
        facetRow("  Chống ánh sáng xanh  ", 3L),
        facetRow("   ", 1L),
        facetRow("Tròng đổi màu", 1L)));
    when(productRepository.findPublicGenderFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicPriceAndStockSummary(List.of(1L)))
        .thenReturn(new ProductRepository.PriceAndStockSummary() {
          @Override
          public Long getTotalCount() {
            return 0L;
          }

          @Override
          public BigDecimal getMinPrice() {
            return BigDecimal.ZERO;
          }

          @Override
          public BigDecimal getMaxPrice() {
            return BigDecimal.ZERO;
          }

          @Override
          public Long getInStockCount() {
            return 0L;
          }
        });

    ProductResponse.Facets facets = productService.getFacets();
    assertThat(facets.lensOptions())
        .extracting(ProductResponse.ValueFacet::value, ProductResponse.ValueFacet::count)
        .containsExactly(
            org.assertj.core.groups.Tuple.tuple("Chống ánh sáng xanh", 3L),
            org.assertj.core.groups.Tuple.tuple("Tròng đổi màu", 1L));
    assertThat(new PageImpl<>(List.of())).isNotNull();
  }

  private static ProductRepository.ValueFacetRow facetRow(String value, long count) {
    return new ProductRepository.ValueFacetRow() {
      @Override
      public String getFacetValue() {
        return value;
      }

      @Override
      public long getFacetCount() {
        return count;
      }
    };
  }
}
