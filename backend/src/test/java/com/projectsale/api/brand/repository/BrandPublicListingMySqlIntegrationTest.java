package com.projectsale.api.brand.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.api.brand.service.BrandService;
import com.projectsale.api.brand.service.BrandSlugGenerator;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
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
class BrandPublicListingMySqlIntegrationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_brand_public_test")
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
  void publicListingExcludesInactiveBrandAndMatchesSeedV8CountsAndDetail() {
    Page<BrandResponse.Item> page = brandService.list(null, "INACTIVE", null, "name,asc", false, 0, 20);

    assertThat(page.getTotalElements()).isEqualTo(5L);
    assertThat(page.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("atelier-mira", "kuro-optics", "nordic-frame", "sora-eyewear", "veloce-studio");
    assertThat(page.getContent())
        .extracting(BrandResponse.Item::productCount)
        .containsExactly(4L, 4L, 4L, 3L, 3L);
    assertThat(page.getContent())
        .allSatisfy(item -> {
          assertThat(item.categoryLines()).isNull();
          assertThat(item.previewProducts()).isNull();
        });

    assertThatThrownBy(() -> brandService.getBySlug("archive-lab-hidden"))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.BRAND_NOT_FOUND);
  }

  @Test
  void sortProductCountDescPaginatesAtDatabaseLevelWithTieBreakerNameAsc() {
    Page<BrandResponse.Item> page0 = brandService.list(null, null, null, "productCount,desc", false, 0, 2);
    Page<BrandResponse.Item> page1 = brandService.list(null, null, null, "productCount,desc", false, 1, 2);
    Page<BrandResponse.Item> page2 = brandService.list(null, null, null, "productCount,desc", false, 2, 2);

    assertThat(page0.getTotalElements()).isEqualTo(5L);
    assertThat(page0.getTotalPages()).isEqualTo(3);
    assertThat(page0.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("atelier-mira", "kuro-optics");
    assertThat(page1.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("nordic-frame", "sora-eyewear");
    assertThat(page2.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("veloce-studio");

    Page<BrandResponse.Item> filteredSorted = brandService.list(
        null, null, "kinh-mat", "productCount,desc", false, 0, 10);
    assertThat(filteredSorted.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("kuro-optics", "nordic-frame", "sora-eyewear", "veloce-studio");
  }

  @Test
  void categoryFilterSupportsSubtreeAndExcludesProductsUnderHiddenAncestorCategories() {
    Page<BrandResponse.Item> sunglasses = brandService.list(null, null, "kinh-mat", "name,asc", false, 0, 20);
    assertThat(sunglasses.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("kuro-optics", "nordic-frame", "sora-eyewear", "veloce-studio");

    Page<BrandResponse.Item> roundFrames = brandService.list(null, null, "gong-kinh-tron", "name,asc", false, 0, 20);
    assertThat(roundFrames.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("atelier-mira", "nordic-frame");

    Page<BrandResponse.Item> unknown = brandService.list(null, null, "khong-ton-tai", "name,asc", false, 0, 20);
    assertThat(unknown.getContent()).isEmpty();

    Category inactiveRoot = new Category();
    inactiveRoot.setPublicId(UUID.randomUUID());
    inactiveRoot.setName("Ẩn gốc");
    inactiveRoot.setSlug("an-goc");
    inactiveRoot.setPath("/0/");
    inactiveRoot.setStatus(StatusEnum.INACTIVE);
    inactiveRoot.setCreatedAt(Instant.now());
    inactiveRoot.setUpdatedAt(Instant.now());
    inactiveRoot = categoryRepository.saveAndFlush(inactiveRoot);
    inactiveRoot.setPath("/" + inactiveRoot.getId() + "/");
    inactiveRoot = categoryRepository.saveAndFlush(inactiveRoot);

    Category activeChildUnderInactive = new Category();
    activeChildUnderInactive.setPublicId(UUID.randomUUID());
    activeChildUnderInactive.setName("Con của gốc ẩn");
    activeChildUnderInactive.setSlug("con-goc-an");
    activeChildUnderInactive.setPath(inactiveRoot.getPath());
    activeChildUnderInactive.setStatus(StatusEnum.ACTIVE);
    activeChildUnderInactive.setCreatedAt(Instant.now());
    activeChildUnderInactive.setUpdatedAt(Instant.now());
    activeChildUnderInactive = categoryRepository.saveAndFlush(activeChildUnderInactive);
    activeChildUnderInactive.setPath(inactiveRoot.getPath() + activeChildUnderInactive.getId() + "/");
    activeChildUnderInactive = categoryRepository.saveAndFlush(activeChildUnderInactive);

    Brand mira = brandRepository.findBySlugAndDeletedAtIsNull("atelier-mira").orElseThrow();
    Product hiddenAncestorProduct = new Product();
    hiddenAncestorProduct.setPublicId(UUID.randomUUID());
    hiddenAncestorProduct.setBrand(mira);
    hiddenAncestorProduct.setCategory(activeChildUnderInactive);
    hiddenAncestorProduct.setName("Sản phẩm dưới danh mục ẩn");
    hiddenAncestorProduct.setSlug("sp-duoi-danh-muc-an");
    hiddenAncestorProduct.setMinPrice(new BigDecimal("990000.00"));
    hiddenAncestorProduct.setRatingAvg(BigDecimal.ZERO);
    hiddenAncestorProduct.setReviewCount(0);
    hiddenAncestorProduct.setWarrantyMonths(12);
    hiddenAncestorProduct.setGender("UNISEX");
    hiddenAncestorProduct.setHasLens(false);
    hiddenAncestorProduct.setStatus(StatusEnum.ACTIVE);
    hiddenAncestorProduct.setCreatedAt(Instant.now());
    hiddenAncestorProduct.setUpdatedAt(Instant.now());
    hiddenAncestorProduct = productRepository.saveAndFlush(hiddenAncestorProduct);

    ProductVariant variant = new ProductVariant();
    variant.setPublicId(UUID.randomUUID());
    variant.setProduct(hiddenAncestorProduct);
    variant.setSku("SKU-HIDDEN-ANCESTOR-01");
    variant.setColor("Đen");
    variant.setSize("48-20");
    variant.setMaterial("Acetate");
    variant.setPrice(new BigDecimal("990000.00"));
    variant.setStockQty(5);
    variant.setCreatedAt(Instant.now());
    variant.setUpdatedAt(Instant.now());
    entityManager.persist(variant);
    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> hiddenChildResult = brandService.list(
        null, null, "con-goc-an", "name,asc", false, 0, 20);
    assertThat(hiddenChildResult.getContent()).isEmpty();

    BrandResponse.Item publicMira = brandService.getBySlug("atelier-mira");
    assertThat(publicMira.productCount()).isEqualTo(4L);

    authenticateAs("ROLE_ADMIN");
    BrandResponse.Item adminMira = brandService.getBySlug("atelier-mira");
    assertThat(adminMira.productCount()).isEqualTo(6L);
  }

  @Test
  void includePreviewTrueReturnsCategoryLinesAndTopThreeLatestPreviewProductsUsingRowNumber() {
    Brand emptyBrand = new Brand();
    emptyBrand.setPublicId(UUID.randomUUID());
    emptyBrand.setName("Zeta Zero Products");
    emptyBrand.setSlug("zeta-zero-products");
    emptyBrand.setStatus(StatusEnum.ACTIVE);
    emptyBrand.setCreatedAt(Instant.now());
    emptyBrand.setUpdatedAt(Instant.now());
    brandRepository.saveAndFlush(emptyBrand);
    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> page = brandService.list(null, null, null, "productCount,desc", true, 0, 10);

    BrandResponse.Item mira = page.getContent().stream()
        .filter(item -> item.slug().equals("atelier-mira"))
        .findFirst()
        .orElseThrow();
    assertThat(mira.categoryLines())
        .extracting(BrandResponse.CategoryLine::slug)
        .containsExactly("gong-kinh", "trong-kinh");
    assertThat(mira.previewProducts())
        .extracting(BrandResponse.PreviewProduct::slug)
        .containsExactly(
            "gong-kinh-tron-acetate-titanium",
            "gong-kinh-tron-beta-titanium-s1",
            "gong-kinh-mat-meo-havana-classic");
    assertThat(mira.previewProducts())
        .allSatisfy(preview -> {
          assertThat(preview.id()).isNotNull();
          assertThat(preview.name()).isNotBlank();
          assertThat(preview.minPrice()).isPositive();
          assertThat(preview.inStock()).isTrue();
        });

    BrandResponse.Item kuro = page.getContent().stream()
        .filter(item -> item.slug().equals("kuro-optics"))
        .findFirst()
        .orElseThrow();
    assertThat(kuro.categoryLines())
        .extracting(BrandResponse.CategoryLine::slug)
        .containsExactly("gong-kinh", "kinh-mat", "trong-kinh");
    assertThat(kuro.previewProducts())
        .filteredOn(p -> p.slug().equals("gong-kinh-vuong-titanium"))
        .singleElement()
        .satisfies(p -> assertThat(p.inStock()).isFalse());
    assertThat(kuro.previewProducts())
        .filteredOn(p -> p.slug().equals("kinh-mat-polarized-phi-cong-titanium"))
        .singleElement()
        .satisfies(p -> assertThat(p.inStock()).isTrue());

    BrandResponse.Item zeta = page.getContent().stream()
        .filter(item -> item.slug().equals("zeta-zero-products"))
        .findFirst()
        .orElseThrow();
    assertThat(zeta.categoryLines()).isNotNull().isEmpty();
    assertThat(zeta.previewProducts()).isNotNull().isEmpty();
  }

  private static void authenticateAs(String authority) {
    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            UUID.randomUUID(), null, List.of(new SimpleGrantedAuthority(authority))));
  }
}
