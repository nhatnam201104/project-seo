package com.projectsale.api.brand.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.projectsale.api.brand.dto.BrandRequest;
import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Brand;
import com.projectsale.enums.StatusEnum;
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
  private BrandService brandService;

  @BeforeEach
  void setUp() {
    brandRepository = mock(BrandRepository.class);
    productRepository = mock(ProductRepository.class);
    brandService = new BrandService(
        brandRepository, productRepository, new BrandSlugGenerator(), new BrandMapper());
    SecurityContextHolder.clearContext();
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @SuppressWarnings("unchecked")
  void listForGuestForcesActiveStatusAndCountsActiveProductsInBatch() {
    Brand activeBrand = brand(1L, "Ray-Ban", "ray-ban", StatusEnum.ACTIVE);
    when(brandRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(activeBrand)));
    ProductRepository.BrandProductCount row = mock(ProductRepository.BrandProductCount.class);
    when(row.getBrandId()).thenReturn(1L);
    when(row.getProductCount()).thenReturn(7L);
    when(productRepository.countByBrandIdsAndStatus(List.of(1L), StatusEnum.ACTIVE))
        .thenReturn(List.of(row));

    Page<BrandResponse.Item> result = brandService.list(null, "INACTIVE", "name,asc", 0, 20);

    assertThat(result.getContent()).hasSize(1);
    assertThat(result.getContent().get(0).slug()).isEqualTo("ray-ban");
    assertThat(result.getContent().get(0).productCount()).isEqualTo(7L);
    verify(productRepository).countByBrandIdsAndStatus(List.of(1L), StatusEnum.ACTIVE);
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
}
