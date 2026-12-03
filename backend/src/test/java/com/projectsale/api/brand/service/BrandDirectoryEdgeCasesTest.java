package com.projectsale.api.brand.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@DataJpaTest(properties = {
    "spring.flyway.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({BrandService.class, BrandMapper.class, BrandSlugGenerator.class})
@Testcontainers
class BrandDirectoryEdgeCasesTest {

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
  private JdbcTemplate jdbcTemplate;

  @Autowired
  private EntityManager entityManager;

  @Test
  void zeroProductBrandAndPreviewFallbackAndDeletedVariantHandledProperly() {
    String emptyBrandId = UUID.randomUUID().toString();
    jdbcTemplate.update(
        """
        INSERT INTO brands (public_id, name, slug, logo_url, info, status, created_at, updated_at)
        VALUES (?, 'Zeta Zero Studio', 'zeta-zero-studio', '/landing/hero-800.webp', 'Empty brand', 'ACTIVE', NOW(6), NOW(6))
        """,
        emptyBrandId);

    String fallbackBrandId = UUID.randomUUID().toString();
    jdbcTemplate.update(
        """
        INSERT INTO brands (public_id, name, slug, logo_url, info, status, created_at, updated_at)
        VALUES (?, 'Beta Preview Lab', 'beta-preview-lab', '/landing/hero-800.webp', 'Preview brand', 'ACTIVE', NOW(6), NOW(6))
        """,
        fallbackBrandId);

    Long fallbackBrandDbId = jdbcTemplate.queryForObject(
        "SELECT id FROM brands WHERE slug = 'beta-preview-lab'", Long.class);
    Long childCategoryId = jdbcTemplate.queryForObject(
        "SELECT id FROM categories WHERE slug = 'gong-kinh-tron'", Long.class);

    String productPublicId = UUID.randomUUID().toString();
    jdbcTemplate.update(
        """
        INSERT INTO products (
          public_id, category_id, brand_id, name, slug, description, min_price,
          thumbnail_url, rating_avg, review_count, warranty_months, gender, has_lens,
          status, created_at, updated_at
        )
        VALUES (?, ?, ?, 'Kính Test Fallback', 'kinh-test-fallback', 'Desc', 950000.00,
                NULL, 4.9, 10, 12, 'UNISEX', FALSE, 'ACTIVE', '2026-12-01 10:00:00.000000', NOW(6))
        """,
        productPublicId, childCategoryId, fallbackBrandDbId);

    Long productDbId = jdbcTemplate.queryForObject(
        "SELECT id FROM products WHERE slug = 'kinh-test-fallback'", Long.class);

    jdbcTemplate.update(
        """
        INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
        VALUES (?, ?, '/landing/second.webp', 'Second', 2, NOW(6), NOW(6)),
               (?, ?, '/landing/first.webp', 'First', 0, NOW(6), NOW(6))
        """,
        UUID.randomUUID().toString(), productDbId,
        UUID.randomUUID().toString(), productDbId);

    jdbcTemplate.update(
        """
        INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at, deleted_at)
        VALUES (?, ?, 'TEST-FALLBACK-01', 'Đen', '48-20', 'Acetate', 'Chỉ gọng', 950000.00, 0, 0, NOW(6), NOW(6), NULL),
               (?, ?, 'TEST-FALLBACK-DEL', 'Nâu', '48-20', 'Acetate', 'Chỉ gọng', 950000.00, 99, 0, NOW(6), NOW(6), NOW(6))
        """,
        UUID.randomUUID().toString(), productDbId,
        UUID.randomUUID().toString(), productDbId);

    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> allWithPreview =
        brandService.list(null, null, null, "productCount,desc", true, 0, 20);
    BrandResponse.Item zeroBrand = allWithPreview.getContent().stream()
        .filter(item -> "zeta-zero-studio".equals(item.slug()))
        .findFirst()
        .orElseThrow();
    assertThat(zeroBrand.productCount()).isZero();
    assertThat(zeroBrand.categoryLines()).isEmpty();
    assertThat(zeroBrand.previewProducts()).isEmpty();

    BrandResponse.Item fallbackBrand = allWithPreview.getContent().stream()
        .filter(item -> "beta-preview-lab".equals(item.slug()))
        .findFirst()
        .orElseThrow();
    assertThat(fallbackBrand.productCount()).isEqualTo(1L);
    assertThat(fallbackBrand.categoryLines())
        .containsExactly(new BrandResponse.CategoryLine("gong-kinh", "Gọng kính"));
    assertThat(fallbackBrand.previewProducts()).hasSize(1);
    BrandResponse.PreviewProduct preview = fallbackBrand.previewProducts().get(0);
    assertThat(preview.slug()).isEqualTo("kinh-test-fallback");
    assertThat(preview.primaryImageUrl()).isEqualTo("/landing/first.webp");
    assertThat(preview.minPrice()).isEqualTo(950000L);
    assertThat(preview.inStock()).isFalse();

    Page<BrandResponse.Item> filteredByChildCategory =
        brandService.list("preview", null, "gong-kinh-tron", "productCount,desc", true, 0, 10);
    assertThat(filteredByChildCategory.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("beta-preview-lab");

    Page<BrandResponse.Item> filteredEmptyBrand =
        brandService.list("zeta", null, "gong-kinh", "productCount,desc", true, 0, 10);
    assertThat(filteredEmptyBrand.getContent()).isEmpty();
  }

  @Test
  void escapesLikeWildcardsAndHandlesAllHiddenCategoriesAndValidation() {
    jdbcTemplate.update(
        """
        INSERT INTO brands (public_id, name, slug, logo_url, info, status, created_at, updated_at)
        VALUES (?, 'Brand 100% Pure_Vision!', 'brand-100-pure-vision', '/landing/hero-800.webp', 'Special chars', 'ACTIVE', NOW(6), NOW(6))
        """,
        UUID.randomUUID().toString());
    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> byPercent =
        brandService.list("100%", null, null, "productCount,desc", false, 0, 10);
    assertThat(byPercent.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("brand-100-pure-vision");

    Page<BrandResponse.Item> byUnderscore =
        brandService.list("pure_vision!", null, null, "name,asc", false, 0, 10);
    assertThat(byUnderscore.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactly("brand-100-pure-vision");

    Page<BrandResponse.Item> noMatch =
        brandService.list("100x", null, null, "productCount,desc", false, 0, 10);
    assertThat(noMatch.getContent()).isEmpty();

    assertThatThrownBy(() -> brandService.list("a".repeat(121), null, null, "name,asc", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
    assertThatThrownBy(() -> brandService.list(null, null, null, "name,asc", false, -1, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
    assertThatThrownBy(() -> brandService.list(null, null, null, "name,asc", false, 0, 0))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
    assertThatThrownBy(() -> brandService.list(null, null, null, "name,asc", false, 0, 101))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    jdbcTemplate.update("UPDATE categories SET status = 'INACTIVE'");
    entityManager.flush();
    entityManager.clear();

    Page<BrandResponse.Item> whenAllCategoriesHidden =
        brandService.list(null, null, null, "productCount,desc", true, 0, 20);
    assertThat(whenAllCategoriesHidden.getContent()).isNotEmpty();
    assertThat(whenAllCategoriesHidden.getContent())
        .allSatisfy(item -> {
          assertThat(item.productCount()).isZero();
          assertThat(item.categoryLines()).isEmpty();
          assertThat(item.previewProducts()).isEmpty();
        });
    assertThat(brandService.getBySlug("atelier-mira").productCount()).isZero();
  }

  @Test
  void productCountSortPaginatesWithCombinedQueryAndCategoryFilter() {
    Page<BrandResponse.Item> page0 =
        brandService.list("a", null, "gong-kinh", "productCount,desc", true, 0, 1);
    assertThat(page0.getSize()).isEqualTo(1);
    assertThat(page0.getContent()).hasSize(1);
    assertThat(page0.getTotalElements()).isGreaterThanOrEqualTo(1L);

    if (page0.getTotalElements() > 1L) {
      Page<BrandResponse.Item> page1 =
          brandService.list("a", null, "gong-kinh", "productCount,desc", true, 1, 1);
      assertThat(page1.getContent()).hasSize(1);
      assertThat(page1.getContent().get(0).slug())
          .isNotEqualTo(page0.getContent().get(0).slug());
      assertThat(page0.getContent().get(0).productCount())
          .isGreaterThanOrEqualTo(page1.getContent().get(0).productCount());
    }
  }

  @Test
  void guestIsolationBlocksInactiveBrandsAndCapsPreviewProductsAtThreeNewest() {
    jdbcTemplate.update(
        """
        INSERT INTO brands (public_id, name, slug, logo_url, info, status, created_at, updated_at)
        VALUES (?, 'Hidden Optical', 'hidden-optical', '/landing/hero-800.webp', 'Hidden', 'INACTIVE', NOW(6), NOW(6)),
               (?, 'Gamma Five Studio', 'gamma-five-studio', '/landing/hero-800.webp', 'Five products', 'ACTIVE', NOW(6), NOW(6))
        """,
        UUID.randomUUID().toString(),
        UUID.randomUUID().toString());

    Long hiddenBrandDbId = jdbcTemplate.queryForObject(
        "SELECT id FROM brands WHERE slug = 'hidden-optical'", Long.class);
    Long gammaBrandDbId = jdbcTemplate.queryForObject(
        "SELECT id FROM brands WHERE slug = 'gamma-five-studio'", Long.class);
    Long visibleCategoryId = jdbcTemplate.queryForObject(
        "SELECT id FROM categories WHERE slug = 'gong-kinh-tron'", Long.class);

    jdbcTemplate.update(
        """
        INSERT INTO products (
          public_id, category_id, brand_id, name, slug, description, min_price,
          thumbnail_url, rating_avg, review_count, warranty_months, gender, has_lens,
          status, created_at, updated_at
        )
        VALUES (?, ?, ?, 'Hidden Brand Product', 'hidden-brand-product', 'Desc', 1200000.00,
                '/landing/p0.webp', 0, 0, 12, 'UNISEX', FALSE, 'ACTIVE', NOW(6), NOW(6))
        """,
        UUID.randomUUID().toString(), visibleCategoryId, hiddenBrandDbId);

    for (int i = 1; i <= 5; i++) {
      jdbcTemplate.update(
          """
          INSERT INTO products (
            public_id, category_id, brand_id, name, slug, description, min_price,
            thumbnail_url, rating_avg, review_count, warranty_months, gender, has_lens,
            status, created_at, updated_at
          )
          VALUES (?, ?, ?, ?, ?, 'Desc', ?, ?, 0, 0, 12, 'UNISEX', FALSE, 'ACTIVE', ?, NOW(6))
          """,
          UUID.randomUUID().toString(),
          visibleCategoryId,
          gammaBrandDbId,
          "Gamma Active " + i,
          "gamma-active-" + i,
          1_000_000L + i * 100_000L,
          "/landing/g" + i + ".webp",
          "2026-12-0" + i + " 10:00:00.000000");
    }

    jdbcTemplate.update(
        """
        INSERT INTO products (
          public_id, category_id, brand_id, name, slug, description, min_price,
          thumbnail_url, rating_avg, review_count, warranty_months, gender, has_lens,
          status, created_at, updated_at
        )
        VALUES (?, ?, ?, 'Gamma Inactive', 'gamma-inactive', 'Desc', 900000.00,
                '/landing/gi.webp', 0, 0, 12, 'UNISEX', FALSE, 'INACTIVE', '2026-12-09 10:00:00.000000', NOW(6))
        """,
        UUID.randomUUID().toString(), visibleCategoryId, gammaBrandDbId);

    jdbcTemplate.update(
        """
        INSERT INTO products (
          public_id, category_id, brand_id, name, slug, description, min_price,
          thumbnail_url, rating_avg, review_count, warranty_months, gender, has_lens,
          status, created_at, updated_at, deleted_at
        )
        VALUES (?, ?, ?, 'Gamma Deleted', 'gamma-deleted', 'Desc', 900000.00,
                '/landing/gd.webp', 0, 0, 12, 'UNISEX', FALSE, 'ACTIVE', '2026-12-10 10:00:00.000000', NOW(6), NOW(6))
        """,
        UUID.randomUUID().toString(), visibleCategoryId, gammaBrandDbId);

    entityManager.flush();
    entityManager.clear();

    assertThatThrownBy(() -> brandService.getBySlug("hidden-optical"))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.BRAND_NOT_FOUND);

    Page<BrandResponse.Item> guestAttemptInactive =
        brandService.list(null, "INACTIVE", "gong-kinh", "productCount,desc", true, 0, 20);
    assertThat(guestAttemptInactive.getContent())
        .extracting(BrandResponse.Item::slug)
        .doesNotContain("hidden-optical")
        .contains("gamma-five-studio");

    BrandResponse.Item gamma = guestAttemptInactive.getContent().stream()
        .filter(item -> "gamma-five-studio".equals(item.slug()))
        .findFirst()
        .orElseThrow();
    assertThat(gamma.productCount()).isEqualTo(5L);
    assertThat(gamma.previewProducts()).hasSize(3);
    assertThat(gamma.previewProducts())
        .extracting(BrandResponse.PreviewProduct::slug)
        .containsExactly("gamma-active-5", "gamma-active-4", "gamma-active-3");
  }
}
