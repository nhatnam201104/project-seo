package com.projectsale.api.brand.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.enums.StatusEnum;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@DataJpaTest(properties = {
    "spring.flyway.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.jpa.properties.hibernate.generate_statistics=true"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({BrandService.class, BrandMapper.class, BrandSlugGenerator.class})
@Testcontainers
class BrandPublicDirectoryContractTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_brand_contract_test")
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

  @AfterEach
  void clearSecurityContext() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void filterByCategoryMatchesVisibleHierarchyAndReturnsEmptyForUnknownOrHiddenCategory() {
    String rootCategorySlug = jdbcTemplate.queryForObject("""
        SELECT c.slug
        FROM categories c
        WHERE c.status = 'ACTIVE'
          AND c.deleted_at IS NULL
          AND c.path REGEXP '^/[0-9]+/$'
          AND EXISTS (
            SELECT 1
            FROM categories desc_cat
            JOIN products p ON p.category_id = desc_cat.id
            JOIN brands b ON b.id = p.brand_id
            WHERE desc_cat.path LIKE CONCAT(c.path, '%')
              AND desc_cat.status = 'ACTIVE'
              AND desc_cat.deleted_at IS NULL
              AND p.status = 'ACTIVE'
              AND p.deleted_at IS NULL
              AND b.status = 'ACTIVE'
              AND b.deleted_at IS NULL
          )
        ORDER BY c.id ASC
        LIMIT 1
        """, String.class);

    assertThat(rootCategorySlug).isNotBlank();

    List<String> expectedSlugs = jdbcTemplate.queryForList("""
        SELECT b.slug
        FROM brands b
        JOIN products p ON p.brand_id = b.id
        JOIN categories c ON c.id = p.category_id
        JOIN categories root_cat ON root_cat.slug = ?
        WHERE b.status = 'ACTIVE'
          AND b.deleted_at IS NULL
          AND p.status = 'ACTIVE'
          AND p.deleted_at IS NULL
          AND c.status = 'ACTIVE'
          AND c.deleted_at IS NULL
          AND c.path LIKE CONCAT(root_cat.path, '%')
          AND NOT EXISTS (
            SELECT 1
            FROM categories anc
            WHERE anc.id <> c.id
              AND c.path LIKE CONCAT(anc.path, '%')
              AND (anc.status <> 'ACTIVE' OR anc.deleted_at IS NOT NULL)
          )
        GROUP BY b.id, b.slug, b.name
        ORDER BY b.name ASC, b.id ASC
        """, String.class, rootCategorySlug);

    Page<BrandResponse.Item> filtered =
        brandService.list(null, null, rootCategorySlug, "name,asc", false, 0, 20);
    assertThat(filtered.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactlyElementsOf(expectedSlugs);

    Page<BrandResponse.Item> unknown =
        brandService.list(null, null, "danh-muc-khong-ton-tai", "name,asc", false, 0, 20);
    assertThat(unknown.getContent()).isEmpty();
    assertThat(unknown.getTotalElements()).isZero();

    String childWithParentSlug = jdbcTemplate.queryForObject("""
        SELECT c.slug
        FROM categories c
        WHERE c.status = 'ACTIVE'
          AND c.deleted_at IS NULL
          AND c.path REGEXP '^/[0-9]+/[0-9]+/.*$'
        ORDER BY c.id ASC
        LIMIT 1
        """, String.class);

    if (childWithParentSlug != null) {
      String childPath = jdbcTemplate.queryForObject(
          "SELECT path FROM categories WHERE slug = ?", String.class, childWithParentSlug);
      String rootIdStr = childPath.split("/")[1];
      jdbcTemplate.update(
          "UPDATE categories SET status = 'INACTIVE' WHERE id = ?", Long.valueOf(rootIdStr));
      entityManager.flush();
      entityManager.clear();

      Page<BrandResponse.Item> hiddenAncestorResult =
          brandService.list(null, null, childWithParentSlug, "name,asc", false, 0, 20);
      assertThat(hiddenAncestorResult.getContent()).isEmpty();
      assertThat(hiddenAncestorResult.getTotalElements()).isZero();
    }
  }

  @Test
  void sortByProductCountDescOrdersAndPaginatesConsistentlyAndRejectsInvalidInputs() {
    List<Map<String, Object>> expectedRows = jdbcTemplate.queryForList("""
        SELECT b.slug AS slug,
               COUNT(CASE
                 WHEN p.status = 'ACTIVE'
                  AND p.deleted_at IS NULL
                  AND c.status = 'ACTIVE'
                  AND c.deleted_at IS NULL
                  AND NOT EXISTS (
                    SELECT 1
                    FROM categories anc
                    WHERE anc.id <> c.id
                      AND c.path LIKE CONCAT(anc.path, '%')
                      AND (anc.status <> 'ACTIVE' OR anc.deleted_at IS NOT NULL)
                  )
                 THEN 1
                 ELSE NULL
               END) AS cnt
        FROM brands b
        LEFT JOIN products p ON p.brand_id = b.id
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE b.status = 'ACTIVE'
          AND b.deleted_at IS NULL
        GROUP BY b.id, b.slug, b.name
        ORDER BY cnt DESC, b.name ASC, b.id ASC
        """);

    List<String> expectedSlugs = expectedRows.stream()
        .map(row -> (String) row.get("slug"))
        .toList();

    Page<BrandResponse.Item> fullSorted =
        brandService.list(null, null, "productCount,desc", 0, 20);
    assertThat(fullSorted.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactlyElementsOf(expectedSlugs);

    Page<BrandResponse.Item> page0 =
        brandService.list(null, null, null, "productCount,desc", false, 0, 2);
    Page<BrandResponse.Item> page1 =
        brandService.list(null, null, null, "productCount,desc", false, 1, 2);
    assertThat(page0.getTotalElements()).isEqualTo(expectedSlugs.size());
    assertThat(page0.getContent())
        .extracting(BrandResponse.Item::slug)
        .containsExactlyElementsOf(expectedSlugs.subList(0, Math.min(2, expectedSlugs.size())));
    if (expectedSlugs.size() > 2) {
      assertThat(page1.getContent())
          .extracting(BrandResponse.Item::slug)
          .containsExactlyElementsOf(expectedSlugs.subList(2, Math.min(4, expectedSlugs.size())));
    }

    String overLimitCategory = "a".repeat(121);
    assertThatThrownBy(() ->
        brandService.list(null, null, overLimitCategory, "name,asc", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() ->
        brandService.list(null, null, null, "ratingAvg,desc", false, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
  }

  @Test
  void includePreviewReturnsBoundedPreviewProductsAndCategoryLinesWithoutNPlusOne() {
    Page<BrandResponse.Item> withoutPreview =
        brandService.list(null, null, null, "productCount,desc", false, 0, 20);
    assertThat(withoutPreview.getContent()).isNotEmpty();
    assertThat(withoutPreview.getContent())
        .allSatisfy(item -> {
          assertThat(item.categoryLines()).isNull();
          assertThat(item.previewProducts()).isNull();
        });

    entityManager.flush();
    entityManager.clear();
    Statistics statistics =
        entityManager.getEntityManagerFactory().unwrap(SessionFactory.class).getStatistics();
    statistics.clear();

    Page<BrandResponse.Item> withPreview =
        brandService.list(null, null, null, "productCount,desc", true, 0, 20);

    long queryCount = statistics.getPrepareStatementCount();
    assertThat(queryCount).isLessThanOrEqualTo(6L);
    assertThat(withPreview.getContent()).isNotEmpty();
    assertThat(withPreview.getContent())
        .allSatisfy(item -> {
          assertThat(item.categoryLines()).isNotNull();
          assertThat(item.previewProducts()).isNotNull();
          assertThat(item.previewProducts().size()).isLessThanOrEqualTo(3);
          assertThat(item.previewProducts())
              .allSatisfy(preview -> {
                assertThat(preview.id()).isNotNull();
                assertThat(preview.slug()).isNotBlank();
                assertThat(preview.name()).isNotBlank();
                assertThat(preview.minPrice()).isGreaterThanOrEqualTo(0L);
              });
        });
  }

  @Test
  void publicProductCountSyncsAcrossListAndGetBySlugWhileAdminPreservesAllNonDeletedCount() {
    Map<String, Object> target = jdbcTemplate.queryForMap("""
        SELECT b.slug AS brand_slug,
               b.public_id AS brand_public_id,
               p.category_id AS category_id
        FROM brands b
        JOIN products p ON p.brand_id = b.id
        JOIN categories c ON c.id = p.category_id
        WHERE b.status = 'ACTIVE'
          AND b.deleted_at IS NULL
          AND p.status = 'ACTIVE'
          AND p.deleted_at IS NULL
          AND c.status = 'ACTIVE'
          AND c.deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1
            FROM categories anc
            WHERE anc.id <> c.id
              AND c.path LIKE CONCAT(anc.path, '%')
              AND (anc.status <> 'ACTIVE' OR anc.deleted_at IS NOT NULL)
          )
        ORDER BY b.id ASC, p.id ASC
        LIMIT 1
        """);

    String brandSlug = (String) target.get("brand_slug");
    UUID brandPublicId = UUID.fromString(target.get("brand_public_id").toString());
    Long categoryId = ((Number) target.get("category_id")).longValue();

    long beforeSlugCount = brandService.getBySlug(brandSlug).productCount();
    long beforeListCount = brandService.list(brandSlug, null, null, "name,asc", false, 0, 20)
        .getContent().stream()
        .filter(item -> item.slug().equals(brandSlug))
        .findFirst()
        .orElseThrow()
        .productCount();
    assertThat(beforeSlugCount).isEqualTo(beforeListCount);
    assertThat(beforeSlugCount).isPositive();

    long hiddenInCategory = jdbcTemplate.queryForObject("""
        SELECT COUNT(p.id)
        FROM products p
        JOIN brands b ON b.id = p.brand_id
        JOIN categories c ON c.id = p.category_id
        JOIN categories target_cat ON target_cat.id = ?
        WHERE b.slug = ?
          AND p.status = 'ACTIVE'
          AND p.deleted_at IS NULL
          AND c.status = 'ACTIVE'
          AND c.deleted_at IS NULL
          AND c.path LIKE CONCAT(target_cat.path, '%')
        """, Long.class, categoryId, brandSlug);

    jdbcTemplate.update("UPDATE categories SET status = 'INACTIVE' WHERE id = ?", categoryId);
    entityManager.flush();
    entityManager.clear();

    long afterSlugCount = brandService.getBySlug(brandSlug).productCount();
    long afterListCount = brandService.list(brandSlug, null, null, "name,asc", false, 0, 20)
        .getContent().stream()
        .filter(item -> item.slug().equals(brandSlug))
        .findFirst()
        .orElseThrow()
        .productCount();

    assertThat(afterSlugCount).isEqualTo(beforeSlugCount - hiddenInCategory);
    assertThat(afterListCount).isEqualTo(afterSlugCount);

    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            UUID.randomUUID(), null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));

    BrandResponse.Item adminItem = brandService.getById(brandPublicId);
    assertThat(adminItem.status()).isEqualTo(StatusEnum.ACTIVE);
    assertThat(adminItem.productCount()).isGreaterThanOrEqualTo(beforeSlugCount);
    assertThat(adminItem.categoryLines()).isNull();
    assertThat(adminItem.previewProducts()).isNull();
  }
}
