package com.projectsale.api.brand.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.api.brand.service.BrandService;
import com.projectsale.api.brand.service.BrandSlugGenerator;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.entity.Brand;
import com.projectsale.entity.Category;
import com.projectsale.entity.Product;
import com.projectsale.entity.ProductVariant;
import com.projectsale.enums.StatusEnum;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@DataJpaTest(
    properties = {
        "spring.config.import=",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.properties.hibernate.type.preferred_uuid_jdbc_type=CHAR",
        "app.jwt.secret-base64=dGVzdC1qd3Qtc2VjcmV0LWtleS1mb3ItZGF0YWpwYXRlc3QtMzJieXRlcw==",
        "spring.security.oauth2.client.registration.google.client-id=test",
        "spring.security.oauth2.client.registration.google.client-secret=test",
        "app.oauth2.frontend-base-url=http://localhost:5173"
    })
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({BrandService.class, BrandSlugGenerator.class, BrandMapper.class})
@Testcontainers
class BrandPublicListingEdgeCaseMySqlIntegrationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_brand_edge_test")
          .withUsername("test")
          .withPassword("test");

  @DynamicPropertySource
  static void configureDatasource(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
    registry.add("spring.datasource.username", MYSQL::getUsername);
    registry.add("spring.datasource.password", MYSQL::getPassword);
  }

  @Autowired
  private BrandService brandService;

  @Autowired
  private BrandRepository brandRepository;

  @Autowired
  private CategoryRepository categoryRepository;

  @Autowired
  private ProductRepository productRepository;

  @Autowired
  private EntityManager entityManager;

  @BeforeEach
  @AfterEach
  void clearSecurity() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void productCountSortWithLikeWildcardQueryAndCategoryPreservesEscapingAndOutOfRangePagination() {
    Brand percentBrand = new Brand();
    percentBrand.setPublicId(UUID.randomUUID());
    percentBrand.setName("Studio 100% Optical");
    percentBrand.setSlug("studio-100-optical");
    percentBrand.setStatus(StatusEnum.ACTIVE);
    percentBrand.setCreatedAt(Instant.now());
    percentBrand.setUpdatedAt(Instant.now());
    brandRepository.saveAndFlush(percentBrand);
    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> percentOnly = brandService.list(
        "100%", null, null, "productCount,desc", true, 0, 10);
    assertThat(percentOnly.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("studio-100-optical");
    assertThat(percentOnly.getContent().get(0).categoryLines()).isEmpty();
    assertThat(percentOnly.getContent().get(0).previewProducts()).isEmpty();

    Page<BrandResponse.Item> underscoreZero = brandService.list(
        "atelier_mira", null, null, "productCount,desc", true, 0, 10);
    assertThat(underscoreZero.getContent()).isEmpty();

    Page<BrandResponse.Item> kuroFiltered = brandService.list(
        "kuro", null, "kinh-mat", "productCount,desc", true, 0, 10);
    assertThat(kuroFiltered.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("kuro-optics");

    Page<BrandResponse.Item> outOfRange = brandService.list(
        null, null, null, "productCount,desc", true, 99, 10);
    assertThat(outOfRange.getContent()).isEmpty();
    assertThat(outOfRange.getTotalElements()).isEqualTo(6L);
  }

  @Test
  void nativePreviewQueryExcludesSoftDeletedInStockVariantsAndHonorsDeepHiddenAncestors() {
    Category rootFrames = categoryRepository.findBySlugAndDeletedAtIsNull("gong-kinh").orElseThrow();
    Category midHidden = new Category();
    midHidden.setPublicId(UUID.randomUUID());
    midHidden.setName("Nhánh ẩn cấp 2");
    midHidden.setSlug("nhanh-an-cap-2");
    midHidden.setPath(rootFrames.getPath());
    midHidden.setStatus(StatusEnum.INACTIVE);
    midHidden.setCreatedAt(Instant.now());
    midHidden.setUpdatedAt(Instant.now());
    midHidden = categoryRepository.saveAndFlush(midHidden);
    midHidden.setPath(rootFrames.getPath() + midHidden.getId() + "/");
    midHidden = categoryRepository.saveAndFlush(midHidden);

    Category leafActive = new Category();
    leafActive.setPublicId(UUID.randomUUID());
    leafActive.setName("Nhánh con cấp 3");
    leafActive.setSlug("nhanh-con-cap-3");
    leafActive.setPath(midHidden.getPath());
    leafActive.setStatus(StatusEnum.ACTIVE);
    leafActive.setCreatedAt(Instant.now());
    leafActive.setUpdatedAt(Instant.now());
    leafActive = categoryRepository.saveAndFlush(leafActive);
    leafActive.setPath(midHidden.getPath() + leafActive.getId() + "/");
    leafActive = categoryRepository.saveAndFlush(leafActive);

    Brand mira = brandRepository.findBySlugAndDeletedAtIsNull("atelier-mira").orElseThrow();

    Product deletedVariantProduct = new Product();
    deletedVariantProduct.setPublicId(UUID.randomUUID());
    deletedVariantProduct.setBrand(mira);
    deletedVariantProduct.setCategory(rootFrames);
    deletedVariantProduct.setName("Gọng kính biến thể đã xóa mềm");
    deletedVariantProduct.setSlug("gong-kinh-bien-the-da-xoa-mem");
    deletedVariantProduct.setMinPrice(new BigDecimal("2150000.00"));
    deletedVariantProduct.setRatingAvg(BigDecimal.ZERO);
    deletedVariantProduct.setReviewCount(0);
    deletedVariantProduct.setWarrantyMonths(12);
    deletedVariantProduct.setGender("UNISEX");
    deletedVariantProduct.setHasLens(false);
    deletedVariantProduct.setStatus(StatusEnum.ACTIVE);
    Instant future = Instant.parse("2030-01-01T00:00:00Z");
    deletedVariantProduct.setCreatedAt(future);
    deletedVariantProduct.setUpdatedAt(future);
    deletedVariantProduct = productRepository.saveAndFlush(deletedVariantProduct);

    ProductVariant deletedInStockVariant = new ProductVariant();
    deletedInStockVariant.setPublicId(UUID.randomUUID());
    deletedInStockVariant.setProduct(deletedVariantProduct);
    deletedInStockVariant.setSku("SKU-DEL-INSTOCK");
    deletedInStockVariant.setColor("Đen");
    deletedInStockVariant.setSize("48-20");
    deletedInStockVariant.setMaterial("Titanium");
    deletedInStockVariant.setPrice(new BigDecimal("2150000.00"));
    deletedInStockVariant.setStockQty(15);
    deletedInStockVariant.setCreatedAt(future);
    deletedInStockVariant.setUpdatedAt(future);
    deletedInStockVariant.setDeletedAt(future);
    entityManager.persist(deletedInStockVariant);

    ProductVariant activeZeroStockVariant = new ProductVariant();
    activeZeroStockVariant.setPublicId(UUID.randomUUID());
    activeZeroStockVariant.setProduct(deletedVariantProduct);
    activeZeroStockVariant.setSku("SKU-ACT-ZERO");
    activeZeroStockVariant.setColor("Bạc");
    activeZeroStockVariant.setSize("48-20");
    activeZeroStockVariant.setMaterial("Titanium");
    activeZeroStockVariant.setPrice(new BigDecimal("2150000.00"));
    activeZeroStockVariant.setStockQty(0);
    activeZeroStockVariant.setCreatedAt(future);
    activeZeroStockVariant.setUpdatedAt(future);
    entityManager.persist(activeZeroStockVariant);

    Product hiddenTreeProduct = new Product();
    hiddenTreeProduct.setPublicId(UUID.randomUUID());
    hiddenTreeProduct.setBrand(mira);
    hiddenTreeProduct.setCategory(leafActive);
    hiddenTreeProduct.setName("Gọng kính dưới cấp 2 ẩn");
    hiddenTreeProduct.setSlug("gong-kinh-duoi-cap-2-an");
    hiddenTreeProduct.setMinPrice(new BigDecimal("1800000.00"));
    hiddenTreeProduct.setRatingAvg(BigDecimal.ZERO);
    hiddenTreeProduct.setReviewCount(0);
    hiddenTreeProduct.setWarrantyMonths(12);
    hiddenTreeProduct.setGender("UNISEX");
    hiddenTreeProduct.setHasLens(false);
    hiddenTreeProduct.setStatus(StatusEnum.ACTIVE);
    Instant laterFuture = Instant.parse("2030-02-01T00:00:00Z");
    hiddenTreeProduct.setCreatedAt(laterFuture);
    hiddenTreeProduct.setUpdatedAt(laterFuture);
    productRepository.saveAndFlush(hiddenTreeProduct);

    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> publicPage = brandService.list(
        "atelier", null, null, "productCount,desc", true, 0, 10);
    BrandResponse.Item publicMira = publicPage.getContent().get(0);
    assertThat(publicMira.productCount()).isEqualTo(5L);
    assertThat(publicMira.previewProducts())
        .extracting(BrandResponse.PreviewProduct::slug)
        .doesNotContain("gong-kinh-duoi-cap-2-an")
        .contains("gong-kinh-bien-the-da-xoa-mem");
    assertThat(publicMira.previewProducts())
        .filteredOn(p -> p.slug().equals("gong-kinh-bien-the-da-xoa-mem"))
        .singleElement()
        .satisfies(p -> assertThat(p.inStock()).isFalse());

    assertThat(brandService.list(null, null, "nhanh-con-cap-3", "name,asc", false, 0, 10).getContent())
        .isEmpty();

    authenticateAs("ROLE_ADMIN");
    Page<BrandResponse.Item> adminHiddenSubtree = brandService.list(
        null, null, "nhanh-an-cap-2", "productCount,desc", false, 0, 10);
    assertThat(adminHiddenSubtree.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("atelier-mira");
    assertThat(adminHiddenSubtree.getContent().get(0).productCount()).isEqualTo(7L);
  }

  @Test
  void publicListingWithZeroVisibleCategoriesReturnsZeroCountsWithoutSqlSyntaxError() {
    entityManager.createNativeQuery("UPDATE categories SET status = 'INACTIVE'").executeUpdate();
    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> publicBrands = brandService.list(
        null, null, null, "productCount,desc", true, 0, 10);
    assertThat(publicBrands.getTotalElements()).isEqualTo(5L);
    assertThat(publicBrands.getContent())
        .allSatisfy(item -> {
          assertThat(item.productCount()).isZero();
          assertThat(item.categoryLines()).isNotNull().isEmpty();
          assertThat(item.previewProducts()).isNotNull().isEmpty();
        });
  }

  private static void authenticateAs(String authority) {
    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            UUID.randomUUID(), null, List.of(new SimpleGrantedAuthority(authority))));
  }
}
