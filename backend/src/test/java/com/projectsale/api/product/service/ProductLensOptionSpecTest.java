package com.projectsale.api.product.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.dto.ProductResponse;
import com.projectsale.api.product.mapper.ProductMapper;
import com.projectsale.api.product.repository.ProductImageRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.api.product.repository.ProductSpecifications;
import com.projectsale.api.product.repository.ProductVariantRepository;
import com.projectsale.api.review.repository.ReviewRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Brand;
import com.projectsale.entity.Category;
import com.projectsale.entity.Product;
import com.projectsale.entity.ProductVariant;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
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
import org.springframework.transaction.support.TransactionOperations;

class ProductLensOptionSpecTest {

  private ProductRepository productRepository;
  private ProductVariantRepository productVariantRepository;
  private ProductImageRepository productImageRepository;
  private ReviewRepository reviewRepository;
  private BrandRepository brandRepository;
  private CategoryRepository categoryRepository;
  private ProductService productService;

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
    SecurityContextHolder.clearContext();
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @SuppressWarnings("unchecked")
  void listWithLensOptionSupportsFifteenArgOverloadAndKeepsLegacyOverloads() {
    Brand brand = brand(1L, "Atelier Mira", "atelier-mira");
    Category category = category(2L, "/1/2/", "Tròng kính", "trong-kinh");
    Product product = product(10L, brand, category, "Tròng lọc ánh sáng xanh", "trong-blue-light");
    ProductVariant variant = variant(101L, product, "TR-BL-01", "Tròng lọc ánh sáng xanh", 690000L, 5);

    when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(product)));
    when(productVariantRepository.findAllByProductIdInAndDeletedAtIsNullOrderByProductIdAscIdAsc(List.of(10L)))
        .thenReturn(List.of(variant));
    when(productImageRepository.findAllByProductIdInOrderByProductIdAscSortOrderAscIdAsc(List.of(10L)))
        .thenReturn(List.of());

    Page<ProductResponse.Item> page15 = productService.list(
        null, null, null, null, null, null, null, null, null,
        "  Tròng lọc ánh sáng xanh , , Đổi màu  ",
        null, null, null, 0, 12);

    assertThat(page15.getContent()).hasSize(1);
    assertThat(page15.getContent().get(0).totalStock()).isNull();

    Page<ProductResponse.Item> page14 = productService.list(
        null, null, null, null, null, null, null, null, null,
        null, null, null, 0, 12);
    Page<ProductResponse.Item> page10 = productService.list(
        null, null, null, null, null, null, null, null, 0, 12);

    assertThat(page14.getContent()).hasSize(1);
    assertThat(page10.getContent()).hasSize(1);

    Specification<Product> spec12 = ProductSpecifications.filter(
        null, null, null, null, null, null, null, null, null, null, StatusEnum.ACTIVE, true);
    Specification<Product> spec13 = ProductSpecifications.filter(
        null, null, null, null, null, null, null, null, null, null, StatusEnum.ACTIVE, true, 99L);
    Specification<Product> spec14 = ProductSpecifications.filter(
        null, null, null, null, null, null, null, null, null,
        List.of("tròng lọc ánh sáng xanh"), null, StatusEnum.ACTIVE, true, null);

    assertThat(spec12).isNotNull();
    assertThat(spec13).isNotNull();
    assertThat(spec14).isNotNull();
  }

  @Test
  @SuppressWarnings("unchecked")
  void listValidatesLensOptionMaxTenValuesAndMaxSixtyChars() {
    when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of()));

    String tenValid = "opt1,opt2,opt3,opt4,opt5,opt6,opt7,opt8,opt9,opt10";
    Page<ProductResponse.Item> acceptedTen = productService.list(
        null, null, null, null, null, null, null, null, null,
        tenValid, null, null, null, 0, 12);
    assertThat(acceptedTen.getContent()).isEmpty();

    String exactSixty = "a".repeat(60);
    Page<ProductResponse.Item> acceptedSixty = productService.list(
        null, null, null, null, null, null, null, null, null,
        exactSixty, null, null, null, 0, 12);
    assertThat(acceptedSixty.getContent()).isEmpty();

    String elevenDistinct = "opt1,opt2,opt3,opt4,opt5,opt6,opt7,opt8,opt9,opt10,opt11";
    assertThatThrownBy(() -> productService.list(
        null, null, null, null, null, null, null, null, null,
        elevenDistinct, null, null, null, 0, 12))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    String sixtyOne = "a".repeat(61);
    assertThatThrownBy(() -> productService.list(
        null, null, null, null, null, null, null, null, null,
        sixtyOne, null, null, null, 0, 12))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
  }

  @Test
  void getFacetsIncludesLensOptionsAndSupportsEightArgCompatConstructor() {
    Category root = category(1L, "/1/", "Tròng kính", "trong-kinh");

    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(root));
    when(productRepository.countPublicProductsByVisibleCategoryIds(List.of(1L)))
        .thenReturn(List.of());
    when(productRepository.findPublicBrandFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicColorFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicMaterialFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicFaceTagFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicGenderFacets(List.of(1L))).thenReturn(List.of());
    when(productRepository.findPublicLensOptionFacets(List.of(1L)))
        .thenReturn(List.of(
            valueFacetRow("Tròng lọc ánh sáng xanh", 5L),
            valueFacetRow("Đổi màu", 3L)));
    when(productRepository.findPublicPriceAndStockSummary(List.of(1L)))
        .thenReturn(priceAndStock(5L, BigDecimal.valueOf(490000L), BigDecimal.valueOf(1890000L), 5L));

    ProductResponse.Facets facets = productService.getFacets();

    verify(productRepository).findPublicLensOptionFacets(List.of(1L));
    assertThat(facets.lensOptions())
        .containsExactly(
            new ProductResponse.ValueFacet("Tròng lọc ánh sáng xanh", 5L),
            new ProductResponse.ValueFacet("Đổi màu", 3L));

    ProductResponse.Facets compat = new ProductResponse.Facets(
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        new ProductResponse.PriceRangeFacet(0L, 0L),
        new ProductResponse.StockFacet(0L, 0L));
    assertThat(compat.lensOptions()).isEmpty();
  }

  private static Brand brand(Long id, String name, String slug) {
    Brand brand = new Brand();
    brand.setId(id);
    brand.setPublicId(UUID.randomUUID());
    brand.setName(name);
    brand.setSlug(slug);
    brand.setStatus(StatusEnum.ACTIVE);
    Instant now = Instant.parse("2026-11-01T08:00:00Z");
    brand.setCreatedAt(now);
    brand.setUpdatedAt(now);
    return brand;
  }

  private static Category category(Long id, String path, String name, String slug) {
    Category category = new Category();
    category.setId(id);
    category.setPublicId(UUID.randomUUID());
    category.setPath(path);
    category.setName(name);
    category.setSlug(slug);
    category.setStatus(StatusEnum.ACTIVE);
    Instant now = Instant.parse("2026-11-01T09:00:00Z");
    category.setCreatedAt(now);
    category.setUpdatedAt(now);
    return category;
  }

  private static Product product(Long id, Brand brand, Category category, String name, String slug) {
    Product product = new Product();
    product.setId(id);
    product.setPublicId(UUID.randomUUID());
    product.setBrand(brand);
    product.setCategory(category);
    product.setName(name);
    product.setSlug(slug);
    product.setMinPrice(BigDecimal.valueOf(690000L));
    product.setRatingAvg(BigDecimal.ZERO);
    product.setReviewCount(0);
    product.setWarrantyMonths(12);
    product.setGender("UNISEX");
    product.setHasLens(true);
    product.setThumbnailUrl("/landing/panel-shell-800.webp");
    product.setStatus(StatusEnum.ACTIVE);
    Instant now = Instant.parse("2026-11-20T12:00:00Z");
    product.setCreatedAt(now);
    product.setUpdatedAt(now);
    return product;
  }

  private static ProductVariant variant(
      Long id, Product product, String sku, String lensOption, long price, int stockQty) {
    ProductVariant variant = new ProductVariant();
    variant.setId(id);
    variant.setPublicId(UUID.randomUUID());
    variant.setProduct(product);
    variant.setSku(sku);
    variant.setColor("Trong suốt");
    variant.setSize("50□18");
    variant.setMaterial("Polycarbonate");
    variant.setLensOption(lensOption);
    variant.setPrice(BigDecimal.valueOf(price));
    variant.setStockQty(stockQty);
    return variant;
  }

  private static ProductRepository.ValueFacetRow valueFacetRow(String value, long count) {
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

  private static ProductRepository.PriceAndStockSummary priceAndStock(
      long totalCount, BigDecimal minPrice, BigDecimal maxPrice, long inStockCount) {
    return new ProductRepository.PriceAndStockSummary() {
      @Override
      public Long getTotalCount() {
        return totalCount;
      }

      @Override
      public BigDecimal getMinPrice() {
        return minPrice;
      }

      @Override
      public BigDecimal getMaxPrice() {
        return maxPrice;
      }

      @Override
      public Long getInStockCount() {
        return inStockCount;
      }
    };
  }
}
