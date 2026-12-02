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
import static org.mockito.Mockito.when;

import com.projectsale.api.brand.dto.BrandRequest;
import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.api.brand.repository.BrandRepository;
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
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

class BrandServiceTest {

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
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE)));
    SecurityContextHolder.clearContext();
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @SuppressWarnings("unchecked")
  void listForGuestForcesActiveStatusAndCountsVisibleActiveProductsInBatch() {
    Category visibleRoot = category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE);
    Category inactiveRoot = category(11L, "Danh mục ẩn", "hidden-cat", "/11/", StatusEnum.INACTIVE);
    Category childOfInactive = category(12L, "Con của ẩn", "child-hidden", "/11/12/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(visibleRoot, inactiveRoot, childOfInactive));

    Brand activeBrand = brand(1L, "Ray-Ban", "ray-ban", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(activeBrand)));
    ProductRepository.BrandProductCount row = mock(ProductRepository.BrandProductCount.class);
    when(row.getBrandId()).thenReturn(1L);
    when(row.getProductCount()).thenReturn(7L);
    when(productRepository.countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(1L)), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(List.of(row));

    Page<BrandResponse.Item> result = brandService.list(null, "INACTIVE", "name,asc", 0, 20);

    assertThat(result.getContent()).hasSize(1);
    assertThat(result.getContent().get(0).slug()).isEqualTo("ray-ban");
    assertThat(result.getContent().get(0).productCount()).isEqualTo(7L);
    assertThat(result.getContent().get(0).categoryLines()).isNull();
    assertThat(result.getContent().get(0).previewProducts()).isNull();
    verify(productRepository).countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(1L)),
        eq(StatusEnum.ACTIVE),
        argThat(ids -> ids.contains(10L) && !ids.contains(11L) && !ids.contains(12L)));
    verify(productRepository, never()).countActiveAndInactiveByBrandIds(any());
  }

  @Test
  @SuppressWarnings("unchecked")
  void listForAdminSupportsInactiveFilterAndCountsAllNonDeletedProducts() {
    authenticateAs("ROLE_ADMIN");
    Brand hiddenBrand = brand(2L, "Oakley", "oakley", StatusEnum.INACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(hiddenBrand)));
    ProductRepository.BrandProductCount row = mock(ProductRepository.BrandProductCount.class);
    when(row.getBrandId()).thenReturn(2L);
    when(row.getProductCount()).thenReturn(4L);
    when(productRepository.countActiveAndInactiveByBrandIds(List.of(2L)))
        .thenReturn(List.of(row));

    Page<BrandResponse.Item> result = brandService.list("oak", "INACTIVE", "updatedAt,desc", 0, 10);

    assertThat(result.getContent()).hasSize(1);
    assertThat(result.getContent().get(0).status()).isEqualTo(StatusEnum.INACTIVE);
    assertThat(result.getContent().get(0).productCount()).isEqualTo(4L);
    verify(productRepository).countActiveAndInactiveByBrandIds(List.of(2L));
  }

  @Test
  void listForAdminRejectsInvalidStatusSortAndPagination() {
    authenticateAs("ROLE_ADMIN");

    assertThatThrownBy(() -> brandService.list(null, "PENDING", null, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> brandService.list(null, "UNACTIVE", null, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> brandService.list(null, null, "slug,asc", 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> brandService.list(null, null, "name,asc", -1, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> brandService.list(null, null, "name,asc", 0, 101))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
  }

  @Test
  void getBySlugAndIdHideInactiveBrandFromGuestAndUserButExposeToAdmin() {
    Brand inactiveBrand = brand(3L, "Gentle Monster", "gentle-monster", StatusEnum.INACTIVE);
    when(brandRepository.findBySlugAndDeletedAtIsNull("gentle-monster"))
        .thenReturn(Optional.of(inactiveBrand));
    when(brandRepository.findByPublicIdAndDeletedAtIsNull(inactiveBrand.getPublicId()))
        .thenReturn(Optional.of(inactiveBrand));

    assertThatThrownBy(() -> brandService.getBySlug("gentle-monster"))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.BRAND_NOT_FOUND);

    authenticateAs("ROLE_USER");
    assertThatThrownBy(() -> brandService.getById(inactiveBrand.getPublicId()))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.BRAND_NOT_FOUND);

    authenticateAs("ROLE_ADMIN");
    when(productRepository.countByBrandIdAndDeletedAtIsNull(3L)).thenReturn(5L);
    BrandResponse.Item item = brandService.getBySlug("gentle-monster");
    assertThat(item.slug()).isEqualTo("gentle-monster");
    assertThat(item.productCount()).isEqualTo(5L);
  }

  @Test
  void createGeneratesUniqueSlugDefaultsActiveAndNormalizesBlankFields() {
    when(brandRepository.existsBySlug("mat-kinh-viet")).thenReturn(true);
    when(brandRepository.existsBySlug("mat-kinh-viet-2")).thenReturn(false);
    when(brandRepository.saveAndFlush(any(Brand.class))).thenAnswer(invocation -> {
      Brand entity = invocation.getArgument(0);
      entity.setId(10L);
      entity.setPublicId(UUID.randomUUID());
      Instant now = Instant.now();
      entity.setCreatedAt(now);
      entity.setUpdatedAt(now);
      return entity;
    });

    BrandResponse.Item created = brandService.create(new BrandRequest.SaveBrand(
        "  Mắt Kính Việt  ",
        "   ",
        "   ",
        "  Meta Title ",
        "",
        null));

    assertThat(created.name()).isEqualTo("Mắt Kính Việt");
    assertThat(created.slug()).isEqualTo("mat-kinh-viet-2");
    assertThat(created.logoUrl()).isNull();
    assertThat(created.info()).isNull();
    assertThat(created.metaTitle()).isEqualTo("Meta Title");
    assertThat(created.metaDescription()).isNull();
    assertThat(created.status()).isEqualTo(StatusEnum.ACTIVE);
    assertThat(created.createdAt()).isNotNull();
    assertThat(created.updatedAt()).isNotNull();
  }

  @Test
  void createRetriesSlugCollisionAndThrowsConflictAfterMaxRetries() {
    when(brandRepository.existsBySlug(any())).thenReturn(false);
    when(brandRepository.saveAndFlush(any(Brand.class)))
        .thenThrow(new DataIntegrityViolationException("duplicate slug"));

    assertThatThrownBy(() -> brandService.create(
        new BrandRequest.SaveBrand("Ray-Ban", null, null, null, null, StatusEnum.ACTIVE)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CONFLICT);

    verify(brandRepository, times(3)).saveAndFlush(any(Brand.class));
  }

  @Test
  void updatePreservesImmutableSlugEvenWhenNameChanges() {
    Brand existing = brand(4L, "Ray-Ban", "ray-ban", StatusEnum.ACTIVE);
    when(brandRepository.findByPublicIdAndDeletedAtIsNull(existing.getPublicId()))
        .thenReturn(Optional.of(existing));
    when(brandRepository.saveAndFlush(any(Brand.class))).thenAnswer(inv -> inv.getArgument(0));
    when(productRepository.countByBrandIdAndDeletedAtIsNull(4L)).thenReturn(2L);

    BrandResponse.Item updated = brandService.update(
        existing.getPublicId(),
        new BrandRequest.SaveBrand(
            "Ray-Ban Official",
            "https://cdn.projectsale.vn/brands/ray-ban.webp",
            "Updated info",
            "New Meta",
            "New Desc",
            StatusEnum.INACTIVE));

    assertThat(updated.name()).isEqualTo("Ray-Ban Official");
    assertThat(updated.slug()).isEqualTo("ray-ban");
    assertThat(updated.status()).isEqualTo(StatusEnum.INACTIVE);
    assertThat(updated.productCount()).isEqualTo(2L);
  }

  @Test
  void updateRejectsNullStatus() {
    assertThatThrownBy(() -> brandService.update(
        UUID.randomUUID(),
        new BrandRequest.SaveBrand("Ray-Ban", null, null, null, null, null)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
  }

  @Test
  void deleteThrowsBrandInUseWhenProductsRemainLinked() {
    Brand existing = brand(5L, "Gucci", "gucci", StatusEnum.ACTIVE);
    when(brandRepository.findByPublicIdAndDeletedAtIsNull(existing.getPublicId()))
        .thenReturn(Optional.of(existing));
    when(productRepository.countByBrandIdAndDeletedAtIsNull(5L)).thenReturn(3L);

    assertThatThrownBy(() -> brandService.delete(existing.getPublicId()))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> {
          AppException appException = (AppException) ex;
          assertThat(appException.errorCode()).isEqualTo(ErrorCode.BRAND_IN_USE);
          assertThat(appException.getMessage()).contains("3");
        });

    assertThat(existing.getDeletedAt()).isNull();
    verify(brandRepository, never()).save(any());
  }

  @Test
  void deleteMarksDeletedAtWhenNoLinkedProductsExist() {
    Brand existing = brand(6L, "Prada", "prada", StatusEnum.ACTIVE);
    when(brandRepository.findByPublicIdAndDeletedAtIsNull(existing.getPublicId()))
        .thenReturn(Optional.of(existing));
    when(productRepository.countByBrandIdAndDeletedAtIsNull(6L)).thenReturn(0L);

    brandService.delete(existing.getPublicId());

    ArgumentCaptor<Brand> captor = ArgumentCaptor.forClass(Brand.class);
    verify(brandRepository).save(captor.capture());
    assertThat(captor.getValue().getDeletedAt()).isNotNull();
    assertThat(captor.getValue().getUpdatedAt()).isNotNull();
  }

  @Test
  void getBySlugAndIdForPublicCountOnlyVisibleCategoryActiveProducts() {
    Category visibleRoot = category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE);
    Category inactiveRoot = category(11L, "Ẩn", "hidden", "/11/", StatusEnum.INACTIVE);
    Category childOfInactive = category(12L, "Con ẩn", "child-hidden", "/11/12/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(visibleRoot, inactiveRoot, childOfInactive));

    Brand brand = brand(7L, "Atelier Mira", "atelier-mira", StatusEnum.ACTIVE);
    when(brandRepository.findBySlugAndDeletedAtIsNull("atelier-mira")).thenReturn(Optional.of(brand));
    when(brandRepository.findByPublicIdAndDeletedAtIsNull(brand.getPublicId())).thenReturn(Optional.of(brand));
    when(productRepository.countByBrandIdAndStatusAndDeletedAtIsNullAndCategoryIdIn(
        eq(7L), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(4L);

    BrandResponse.Item bySlug = brandService.getBySlug("atelier-mira");
    BrandResponse.Item byId = brandService.getById(brand.getPublicId());

    assertThat(bySlug.productCount()).isEqualTo(4L);
    assertThat(byId.productCount()).isEqualTo(4L);
    verify(productRepository, times(2)).countByBrandIdAndStatusAndDeletedAtIsNullAndCategoryIdIn(
        eq(7L),
        eq(StatusEnum.ACTIVE),
        argThat(ids -> ids.contains(10L) && !ids.contains(11L) && !ids.contains(12L)));
    verify(productRepository, never()).countByBrandIdAndDeletedAtIsNull(any());
  }

  @Test
  @SuppressWarnings("unchecked")
  void listByCategoryFiltersVisibleSubtreeAndReturnsEmptyForUnknownOrHiddenCategory() {
    Category root = category(10L, "Kính mát", "kinh-mat", "/10/", StatusEnum.ACTIVE);
    Category activeChild = category(20L, "Kính mát Polarized", "kinh-mat-polarized", "/10/20/", StatusEnum.ACTIVE);
    Category inactiveChild = category(21L, "Kính mát ẩn", "kinh-mat-an", "/10/21/", StatusEnum.INACTIVE);
    Category inactiveParent = category(30L, "Ẩn", "an", "/30/", StatusEnum.INACTIVE);
    Category childUnderInactive = category(31L, "Con dưới ẩn", "con-duoi-an", "/30/31/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(root, activeChild, inactiveChild, inactiveParent, childUnderInactive));

    Page<BrandResponse.Item> unknown = brandService.list(null, null, "khong-ton-tai", "name,asc", false, 0, 20);
    assertThat(unknown.getContent()).isEmpty();
    verify(brandRepository, never()).findAll(any(Specification.class), any(Pageable.class));

    Page<BrandResponse.Item> hiddenChild = brandService.list(null, null, "con-duoi-an", "name,asc", false, 0, 20);
    assertThat(hiddenChild.getContent()).isEmpty();

    Brand sora = brand(3L, "Sora Eyewear", "sora-eyewear", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(sora)));
    when(productRepository.countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(3L)), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(List.of());

    Page<BrandResponse.Item> matched = brandService.list(null, null, "  kinh-mat  ", "name,asc", false, 0, 20);
    assertThat(matched.getContent()).hasSize(1);
    assertThat(matched.getContent().get(0).slug()).isEqualTo("sora-eyewear");
  }

  @Test
  @SuppressWarnings("unchecked")
  void listRejectsCategoryExceeding150CharsAndIgnoresBlankCategory() {
    String tooLongCategory = "a".repeat(151);
    assertThatThrownBy(() -> brandService.list(null, null, tooLongCategory, "name,asc", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(Page.empty());

    Page<BrandResponse.Item> blankCategory = brandService.list(null, null, "   ", "name,asc", false, 0, 20);
    assertThat(blankCategory.getContent()).isEmpty();
    verify(brandRepository).findAll(any(Specification.class), any(Pageable.class));
  }

  @Test
  void listWithSortProductCountDescDelegatesToDatabaseOrderedQueries() {
    Brand kuro = brand(2L, "Kuro Optics", "kuro-optics", StatusEnum.ACTIVE);
    when(brandRepository.findPublicOrderByProductCountDesc(
        nullable(String.class), anyCollection(), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(kuro)));
    when(productRepository.countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(2L)), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(List.of());

    Page<BrandResponse.Item> publicPage = brandService.list(
        "kuro", null, null, "productCount,desc", false, 0, 2);

    assertThat(publicPage.getContent()).hasSize(1);
    ArgumentCaptor<Pageable> publicPageable = ArgumentCaptor.forClass(Pageable.class);
    verify(brandRepository).findPublicOrderByProductCountDesc(
        nullable(String.class), anyCollection(), publicPageable.capture());
    assertThat(publicPageable.getValue().getPageNumber()).isEqualTo(0);
    assertThat(publicPageable.getValue().getPageSize()).isEqualTo(2);
    assertThat(publicPageable.getValue().getSort().isUnsorted()).isTrue();

    authenticateAs("ROLE_ADMIN");
    when(brandRepository.findAdminByCategoryOrderByProductCountDesc(
        nullable(String.class), eq("ACTIVE"), anyCollection(), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(kuro)));
    when(productRepository.countActiveAndInactiveByBrandIds(List.of(2L)))
        .thenReturn(List.of());

    Page<BrandResponse.Item> adminPage = brandService.list(
        null, "ACTIVE", "gong-kinh", "productCount,desc", false, 0, 5);

    assertThat(adminPage.getContent()).hasSize(1);
    verify(brandRepository).findAdminByCategoryOrderByProductCountDesc(
        nullable(String.class), eq("ACTIVE"), anyCollection(), any(Pageable.class));
  }

  @Test
  @SuppressWarnings("unchecked")
  void listWithIncludePreviewTrueBatchLoadsCategoryLinesAndUpToThreePreviewProducts() {
    Category rootFrames = category(10L, "Gọng kính", "gong-kinh", "/10/", StatusEnum.ACTIVE);
    Category childRound = category(20L, "Gọng kính tròn", "gong-kinh-tron", "/10/20/", StatusEnum.ACTIVE);
    Category rootSunglasses = category(30L, "Kính mát", "kinh-mat", "/30/", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(rootFrames, childRound, rootSunglasses));

    Brand mira = brand(1L, "Atelier Mira", "atelier-mira", StatusEnum.ACTIVE);
    Brand emptyBrand = brand(2L, "Empty Brand", "empty-brand", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(mira, emptyBrand)));

    ProductRepository.BrandProductCount countRow = mock(ProductRepository.BrandProductCount.class);
    when(countRow.getBrandId()).thenReturn(1L);
    when(countRow.getProductCount()).thenReturn(4L);
    when(productRepository.countByBrandIdsAndStatusAndCategoryIds(
        eq(List.of(1L, 2L)), eq(StatusEnum.ACTIVE), anyCollection()))
        .thenReturn(List.of(countRow));

    ProductRepository.BrandCategoryRow catChild = mock(ProductRepository.BrandCategoryRow.class);
    when(catChild.getBrandId()).thenReturn(1L);
    when(catChild.getCategoryId()).thenReturn(20L);
    ProductRepository.BrandCategoryRow catRoot = mock(ProductRepository.BrandCategoryRow.class);
    when(catRoot.getBrandId()).thenReturn(1L);
    when(catRoot.getCategoryId()).thenReturn(10L);
    when(productRepository.findPublicDistinctBrandCategoryIds(eq(List.of(1L, 2L)), anyCollection()))
        .thenReturn(List.of(catChild, catRoot));

    UUID prodId = UUID.randomUUID();
    ProductRepository.BrandPreviewProductRow previewRow = mock(ProductRepository.BrandPreviewProductRow.class);
    when(previewRow.getBrandId()).thenReturn(1L);
    when(previewRow.getPublicId()).thenReturn(prodId.toString());
    when(previewRow.getSlug()).thenReturn("gong-kinh-tron-acetate");
    when(previewRow.getName()).thenReturn("Gọng kính tròn Acetate");
    when(previewRow.getThumbnailUrl()).thenReturn("/landing/panel-shell-800.webp");
    when(previewRow.getMinPrice()).thenReturn(new BigDecimal("1290000.00"));
    when(previewRow.getInStock()).thenReturn(1);
    when(productRepository.findPublicPreviewProductsByBrandIds(eq(List.of(1L, 2L)), anyCollection(), eq(3)))
        .thenReturn(List.of(previewRow));

    Page<BrandResponse.Item> result = brandService.list(null, null, null, "name,asc", true, 0, 20);

    assertThat(result.getContent()).hasSize(2);
    BrandResponse.Item first = result.getContent().get(0);
    assertThat(first.categoryLines()).containsExactly(new BrandResponse.CategoryLine("gong-kinh", "Gọng kính"));
    assertThat(first.previewProducts()).containsExactly(
        new BrandResponse.PreviewProduct(
            prodId,
            "gong-kinh-tron-acetate",
            "Gọng kính tròn Acetate",
            "/landing/panel-shell-800.webp",
            1290000L,
            true));

    BrandResponse.Item second = result.getContent().get(1);
    assertThat(second.categoryLines()).isNotNull().isEmpty();
    assertThat(second.previewProducts()).isNotNull().isEmpty();

    verify(productRepository, times(1))
        .findPublicDistinctBrandCategoryIds(eq(List.of(1L, 2L)), anyCollection());
    verify(productRepository, times(1))
        .findPublicPreviewProductsByBrandIds(eq(List.of(1L, 2L)), anyCollection(), eq(3));
  }

  @Test
  @SuppressWarnings("unchecked")
  void listSkipsBatchPreviewQueriesWhenPageIsEmpty() {
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(Page.empty());

    Page<BrandResponse.Item> empty = brandService.list(null, null, null, "name,asc", true, 0, 20);

    assertThat(empty.getContent()).isEmpty();
    verify(productRepository, never()).findPublicPreviewProductsByBrandIds(any(), any(), anyInt());
    verify(productRepository, never()).findPublicDistinctBrandCategoryIds(any(), any());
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
