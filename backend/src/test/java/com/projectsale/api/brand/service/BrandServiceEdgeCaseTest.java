package com.projectsale.api.brand.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.brand.repository.BrandSpecifications;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Brand;
import com.projectsale.entity.Category;
import com.projectsale.enums.StatusEnum;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

class BrandServiceEdgeCaseTest {

  private BrandRepository brandRepository;
  private ProductRepository productRepository;
  private CategoryRepository categoryRepository;
  private BrandService brandService;

  @BeforeEach
  void setUp() {
    brandRepository = mock(BrandRepository.class);
    productRepository = mock(ProductRepository.class);
    categoryRepository = mock(CategoryRepository.class);
    brandService = new BrandService(
        brandRepository,
        productRepository,
        categoryRepository,
        new BrandSlugGenerator(),
        new BrandMapper());
    SecurityContextHolder.clearContext();
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @SuppressWarnings("unchecked")
  void publicListingAndDetailHandleAllInactiveCategoriesWithoutEmptyInQueryFailure() {
    Category hiddenRoot = category(10L, "Ẩn", "an", "/10/", StatusEnum.INACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(hiddenRoot));

    Brand mira = brand(1L, "Atelier Mira", "atelier-mira", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(mira)));

    Page<BrandResponse.Item> sortedPage = brandService.list(
        null, null, null, "productCount,desc", true, 0, 12);

    assertThat(sortedPage.getContent()).hasSize(1);
    BrandResponse.Item item = sortedPage.getContent().get(0);
    assertThat(item.productCount()).isZero();
    assertThat(item.categoryLines()).isNotNull().isEmpty();
    assertThat(item.previewProducts()).isNotNull().isEmpty();
    verify(brandRepository, never()).findPublicOrderByProductCountDesc(any(), anyCollection(), any());
    verify(productRepository, never()).countByBrandIdsAndStatusAndCategoryIds(anyCollection(), any(), anyCollection());
    verify(productRepository, never()).findPublicDistinctBrandCategoryIds(anyCollection(), anyCollection());
    verify(productRepository, never()).findPublicPreviewProductsByBrandIds(anyCollection(), anyCollection(), anyInt());

    Page<BrandResponse.Item> categoryFiltered = brandService.list(
        null, null, "an", "name,asc", true, 0, 12);
    assertThat(categoryFiltered.getContent()).isEmpty();

    when(brandRepository.findBySlugAndDeletedAtIsNull("atelier-mira")).thenReturn(Optional.of(mira));
    when(brandRepository.findByPublicIdAndDeletedAtIsNull(mira.getPublicId())).thenReturn(Optional.of(mira));
    assertThat(brandService.getBySlug("atelier-mira").productCount()).isZero();
    assertThat(brandService.getById(mira.getPublicId()).productCount()).isZero();
    verify(productRepository, never()).countByBrandIdAndStatusAndDeletedAtIsNullAndCategoryIdIn(any(), any(), anyCollection());
  }

  @Test
  void queryCategoryAndSortBoundariesNormalizeWhitespaceRejectOverlengthAndEscapeLikeWildcards() {
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE)));

    String maxQuery = "q".repeat(120);
    String overQuery = "q".repeat(121);
    assertThatThrownBy(() -> brandService.list(overQuery, null, null, "name,asc", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    String maxCategory = "c".repeat(150);
    Page<BrandResponse.Item> maxCatEmpty = brandService.list(
        "  " + maxQuery + "  ", null, "  " + maxCategory + "  ", "   ", false, 0, 20);
    assertThat(maxCatEmpty.getContent()).isEmpty();

    assertThatThrownBy(() -> brandService.list(null, null, null, "popular", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> brandService.list(null, null, null, "productCount,asc", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    when(brandRepository.findPublicOrderByProductCountDesc(
        eq("%100\\%\\_atelier\\\\%"), anyCollection(), any(Pageable.class)))
        .thenReturn(Page.empty(PageRequest.of(0, 12)));

    Page<BrandResponse.Item> wildcardSorted = brandService.list(
        "  100%_ATELIER\\  ", null, "   ", "  productCount,desc  ", true, 0, 12);
    assertThat(wildcardSorted.getContent()).isEmpty();
    verify(brandRepository).findPublicOrderByProductCountDesc(
        eq("%100\\%\\_atelier\\\\%"), anyCollection(), any(Pageable.class));

    assertThat(BrandSpecifications.toQueryPattern("   ")).isNull();
    assertThat(BrandSpecifications.toQueryPattern("100%_a\\b")).isEqualTo("%100\\%\\_a\\\\b%");
  }

  @Test
  @SuppressWarnings("unchecked")
  void threeLevelHiddenAncestorExcludesGrandchildAndOrdersCategoryLinesByRootPath() {
    Category rootGlasses = category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE);
    Category inactiveMid = category(11L, "Trung gian ẩn", "trung-gian-an", "/10/11/", StatusEnum.INACTIVE);
    Category activeGrandchild = category(12L, "Cháu hoạt động", "chau-hoat-dong", "/10/11/12/", StatusEnum.ACTIVE);
    Category rootSunglasses = category(20L, "Kính mát", "kinh-mat", "/20/", StatusEnum.ACTIVE);
    Category childSunglasses = category(21L, "Kính mát Polarized", "kinh-mat-polarized", "/20/21/", StatusEnum.ACTIVE);
    Category rootAccessory = category(30L, "Phụ kiện", "phu-kien", "/30/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(rootAccessory, childSunglasses, rootSunglasses, activeGrandchild, inactiveMid, rootGlasses));

    Page<BrandResponse.Item> hiddenGrandchild = brandService.list(
        null, null, "chau-hoat-dong", "name,asc", true, 0, 20);
    assertThat(hiddenGrandchild.getContent()).isEmpty();

    Brand mira = brand(1L, "Atelier Mira", "atelier-mira", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(mira)));
    when(productRepository.countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(1L)), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(List.of());

    ProductRepository.BrandCategoryRow rowAccessory = mock(ProductRepository.BrandCategoryRow.class);
    when(rowAccessory.getBrandId()).thenReturn(1L);
    when(rowAccessory.getCategoryId()).thenReturn(30L);
    ProductRepository.BrandCategoryRow rowSunglasses = mock(ProductRepository.BrandCategoryRow.class);
    when(rowSunglasses.getBrandId()).thenReturn(1L);
    when(rowSunglasses.getCategoryId()).thenReturn(21L);
    ProductRepository.BrandCategoryRow rowGlasses = mock(ProductRepository.BrandCategoryRow.class);
    when(rowGlasses.getBrandId()).thenReturn(1L);
    when(rowGlasses.getCategoryId()).thenReturn(10L);
    ProductRepository.BrandCategoryRow rowUnknown = mock(ProductRepository.BrandCategoryRow.class);
    when(rowUnknown.getBrandId()).thenReturn(1L);
    when(rowUnknown.getCategoryId()).thenReturn(999L);
    when(productRepository.findPublicDistinctBrandCategoryIds(eq(List.of(1L)), anyCollection()))
        .thenReturn(List.of(rowAccessory, rowSunglasses, rowGlasses, rowUnknown));

    when(productRepository.findPublicPreviewProductsByBrandIds(eq(List.of(1L)), anyCollection(), eq(3)))
        .thenReturn(List.of());

    Page<BrandResponse.Item> result = brandService.list(null, null, "gong-kinh", "name,asc", true, 0, 20);

    assertThat(result.getContent().get(0).categoryLines())
        .extracting(BrandResponse.CategoryLine::slug)
        .containsExactly("gong-kinh", "kinh-mat", "phu-kien");
    verify(productRepository).countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(1L)),
        eq(StatusEnum.ACTIVE),
        argThat(ids -> ids.containsAll(List.of(10L, 20L, 21L, 30L))
            && !ids.contains(11L)
            && !ids.contains(12L)));
  }

  @Test
  @SuppressWarnings("unchecked")
  void previewProductsHandlesNullNumericFieldsOutOfStockAndDefensiveCapOfThree() {
    Category root = category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(root));

    Brand mira = brand(1L, "Atelier Mira", "atelier-mira", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(mira)));
    when(productRepository.countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(1L)), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(List.of());
    when(productRepository.findPublicDistinctBrandCategoryIds(eq(List.of(1L)), anyCollection()))
        .thenReturn(List.of());

    ProductRepository.BrandPreviewProductRow p1 = previewRow(1L, "p-1", "SP 1", null, null, null);
    ProductRepository.BrandPreviewProductRow p2 = previewRow(1L, "p-2", "SP 2", "/a.webp", BigDecimal.ZERO, 0);
    ProductRepository.BrandPreviewProductRow p3 = previewRow(1L, "p-3", "SP 3", "/b.webp", new BigDecimal("1500000"), 1);
    ProductRepository.BrandPreviewProductRow p4 = previewRow(1L, "p-4", "SP 4", "/c.webp", new BigDecimal("1900000"), 1);
    when(productRepository.findPublicPreviewProductsByBrandIds(eq(List.of(1L)), anyCollection(), eq(3)))
        .thenReturn(List.of(p1, p2, p3, p4));

    Page<BrandResponse.Item> result = brandService.list(null, null, null, "name,asc", true, 0, 20);

    List<BrandResponse.PreviewProduct> previews = result.getContent().get(0).previewProducts();
    assertThat(previews).hasSize(3);
    assertThat(previews.get(0).minPrice()).isZero();
    assertThat(previews.get(0).inStock()).isFalse();
    assertThat(previews.get(0).primaryImageUrl()).isNull();
    assertThat(previews.get(1).inStock()).isFalse();
    assertThat(previews.get(2).minPrice()).isEqualTo(1500000L);
    assertThat(previews.get(2).inStock()).isTrue();
  }

  @Test
  void adminCanFilterHiddenCategoryWithProductCountSortAndOutOfRangePageSkipsBatchQueries() {
    authenticateAs("ROLE_ADMIN");
    Category hidden = category(11L, "Danh mục ẩn", "hidden-cat", "/11/", StatusEnum.INACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(hidden));

    Brand inactiveBrand = brand(2L, "Archive Lab", "archive-lab", StatusEnum.INACTIVE);
    when(brandRepository.findAdminByCategoryOrderByProductCountDesc(
        nullable(String.class), eq("INACTIVE"), eq(List.of(11L)), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(inactiveBrand), PageRequest.of(0, 10), 1));

    ProductRepository.BrandProductCount adminCount = mock(ProductRepository.BrandProductCount.class);
    when(adminCount.getBrandId()).thenReturn(2L);
    when(adminCount.getProductCount()).thenReturn(9L);
    when(productRepository.countActiveAndInactiveByBrandIds(List.of(2L)))
        .thenReturn(List.of(adminCount));

    Page<BrandResponse.Item> adminPage = brandService.list(
        null, "INACTIVE", "hidden-cat", "productCount,desc", true, 0, 10);

    assertThat(adminPage.getContent()).hasSize(1);
    assertThat(adminPage.getContent().get(0).productCount()).isEqualTo(9L);
    assertThat(adminPage.getContent().get(0).categoryLines()).isEmpty();
    assertThat(adminPage.getContent().get(0).previewProducts()).isEmpty();

    Category activeRoot = category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(activeRoot, hidden));

    when(brandRepository.findAdminOrderByProductCountDesc(
        nullable(String.class), eq("ACTIVE"), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(), PageRequest.of(5, 10), 25));

    Page<BrandResponse.Item> emptyOutOfRange = brandService.list(
        null, "ACTIVE", null, "productCount,desc", true, 5, 10);

    assertThat(emptyOutOfRange.getContent()).isEmpty();
    assertThat(emptyOutOfRange.getTotalElements()).isEqualTo(25L);
    assertThat(emptyOutOfRange.getTotalPages()).isEqualTo(3);

    SecurityContextHolder.clearContext();
    when(brandRepository.findPublicOrderByProductCountDesc(
        nullable(String.class), eq(List.of(10L)), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(), PageRequest.of(5, 10), 25));

    Page<BrandResponse.Item> publicEmptyOutOfRange = brandService.list(
        null, null, null, "productCount,desc", true, 5, 10);

    assertThat(publicEmptyOutOfRange.getContent()).isEmpty();
    assertThat(publicEmptyOutOfRange.getTotalElements()).isEqualTo(25L);
    assertThat(publicEmptyOutOfRange.getTotalPages()).isEqualTo(3);

    verify(productRepository, times(1)).countActiveAndInactiveByBrandIds(anyCollection());
    verify(productRepository, never()).countByBrandIdsAndStatusAndCategoryIds(anyCollection(), any(), anyCollection());
    verify(productRepository, never()).findPublicDistinctBrandCategoryIds(anyCollection(), anyCollection());
    verify(productRepository, never()).findPublicPreviewProductsByBrandIds(anyCollection(), anyCollection(), anyInt());
    verifyNoMoreInteractions(productRepository);
  }

  private static ProductRepository.BrandPreviewProductRow previewRow(
      Long brandId,
      String slug,
      String name,
      String thumbnailUrl,
      BigDecimal minPrice,
      Number inStock) {
    ProductRepository.BrandPreviewProductRow row = mock(ProductRepository.BrandPreviewProductRow.class);
    when(row.getBrandId()).thenReturn(brandId);
    when(row.getPublicId()).thenReturn(UUID.randomUUID().toString());
    when(row.getSlug()).thenReturn(slug);
    when(row.getName()).thenReturn(name);
    when(row.getThumbnailUrl()).thenReturn(thumbnailUrl);
    when(row.getMinPrice()).thenReturn(minPrice);
    when(row.getInStock()).thenReturn(inStock);
    return row;
  }

  private static void authenticateAs(String authority) {
    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            UUID.randomUUID(), null, List.of(new SimpleGrantedAuthority(authority))));
  }

  private static Brand brand(Long id, String name, String slug, StatusEnum status) {
    Brand brand = new Brand();
    brand.setId(id);
    brand.setPublicId(UUID.randomUUID());
    brand.setName(name);
    brand.setSlug(slug);
    brand.setStatus(status);
    Instant now = Instant.parse("2026-11-30T10:15:00Z");
    brand.setCreatedAt(now);
    brand.setUpdatedAt(now);
    return brand;
  }

  private static Category category(Long id, String name, String slug, String path, StatusEnum status) {
    Category category = new Category();
    category.setId(id);
    category.setPublicId(UUID.randomUUID());
    category.setName(name);
    category.setSlug(slug);
    category.setPath(path);
    category.setStatus(status);
    Instant now = Instant.parse("2026-11-01T09:00:00Z");
    category.setCreatedAt(now);
    category.setUpdatedAt(now);
    return category;
  }
}
