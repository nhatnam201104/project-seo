package com.projectsale.api.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.controller.ProductController;
import com.projectsale.api.product.mapper.ProductMapper;
import com.projectsale.api.product.repository.ProductImageRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.api.product.repository.ProductVariantRepository;
import com.projectsale.api.product.service.ProductService;
import com.projectsale.api.product.service.ProductSlugGenerator;
import com.projectsale.api.review.repository.ReviewRepository;
import com.projectsale.common.exception.ApiExceptionHandler;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionOperations;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
@DataJpaTest(properties = {
    "spring.flyway.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class ProductLensOptionEdgeCaseTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_lens_edge")
          .withUsername("test")
          .withPassword("test");

  @DynamicPropertySource
  static void configureDatasource(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
    registry.add("spring.datasource.username", MYSQL::getUsername);
    registry.add("spring.datasource.password", MYSQL::getPassword);
  }

  @Autowired
  private ProductRepository productRepository;
  @Autowired
  private ProductVariantRepository productVariantRepository;
  @Autowired
  private ProductImageRepository productImageRepository;
  @Autowired
  private ReviewRepository reviewRepository;
  @Autowired
  private BrandRepository brandRepository;
  @Autowired
  private CategoryRepository categoryRepository;
  @Autowired
  private JdbcTemplate jdbcTemplate;

  private MockMvc mvc;

  @BeforeEach
  void setUp() {
    SecurityContextHolder.clearContext();
    ProductService productService = new ProductService(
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
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void handlesBlankCommaOnlyDuplicateAndTrimmedSixtyCharLensOptionBoundaries() throws Exception {
    String baselineJson = mvc.perform(get("/api/v1/products").param("size", "50"))
        .andExpect(status().isOk())
        .andReturn()
        .getResponse()
        .getContentAsString();

    String blankJson = mvc.perform(get("/api/v1/products")
            .param("lensOption", "   , ,   ")
            .param("size", "50"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andReturn()
        .getResponse()
        .getContentAsString();
    assertThat(blankJson).isEqualTo(baselineJson);

    String paddedSixty = "  " + "a".repeat(60) + "  ";
    mvc.perform(get("/api/v1/products")
            .param("lensOption", "t1,t1,t2,t3,t4,t5,t6,t7,t8,t9," + paddedSixty))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist());

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "t1,t2,t3,t4,t5,t6,t7,t8,t9,t10,t11"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "  " + "b".repeat(61) + "  "))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty());
  }

  @Test
  void requiresSameVariantToSatisfyLensOptionAndInStockAndForcesActiveWhenAnonymous()
      throws Exception {
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Đổi màu', pv.stock_qty = 0 "
            + "WHERE p.slug = 'gong-kinh-tron-acetate-titanium' AND pv.deleted_at IS NULL");

    Long targetProductId = jdbcTemplate.queryForObject(
        "SELECT id FROM products WHERE slug = 'gong-kinh-tron-acetate-titanium'",
        Long.class);
    assertThat(targetProductId).isNotNull();

    jdbcTemplate.update(
        "INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, created_at, updated_at) "
            + "VALUES (UUID(), ?, 'EDGE-MIX-IN-STOCK', 'Bạc', '48-20', 'Titanium', 'Chỉ gọng', 1290000, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
        targetProductId);

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "Đổi màu")
            .param("inStock", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[?(@.slug=='gong-kinh-tron-acetate-titanium')]").doesNotExist());

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "Chỉ gọng")
            .param("material", "Titanium")
            .param("inStock", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[?(@.slug=='gong-kinh-tron-acetate-titanium')]").exists());

    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Nội bộ riêng' "
            + "WHERE p.status = 'INACTIVE' AND pv.deleted_at IS NULL");

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "Nội bộ riêng")
            .param("status", "INACTIVE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data").isEmpty());

    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            "admin",
            null,
            List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "Nội bộ riêng")
            .param("status", "INACTIVE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data").isNotEmpty());
  }

  @Test
  void facetsDeduplicateProductsAcrossVariantsTieBreakAlphabeticallyAndExcludeInactiveBrand()
      throws Exception {
    jdbcTemplate.update("UPDATE product_variants SET lens_option = NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Zeta Filter' "
            + "WHERE p.slug = 'gong-kinh-tron-acetate-titanium' AND pv.deleted_at IS NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Alpha Filter' "
            + "WHERE p.slug = 'gong-kinh-vuong-titanium' AND pv.deleted_at IS NULL");

    Long inactiveBrandId = jdbcTemplate.queryForObject(
        "SELECT id FROM brands WHERE status = 'INACTIVE' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1",
        Long.class);
    Long productId = jdbcTemplate.queryForObject(
        "SELECT id FROM products WHERE slug = 'kinh-ram-uv400-polarized'",
        Long.class);
    assertThat(inactiveBrandId).isNotNull();
    assertThat(productId).isNotNull();

    jdbcTemplate.update(
        "UPDATE products SET brand_id = ? WHERE id = ?",
        inactiveBrandId,
        productId);
    jdbcTemplate.update(
        "UPDATE product_variants SET lens_option = 'Brand Inactive Hidden' WHERE product_id = ?",
        productId);

    mvc.perform(get("/api/v1/products/facets"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.lens_options[0].value").value("Alpha Filter"))
        .andExpect(jsonPath("$.data.lens_options[0].count").value(1))
        .andExpect(jsonPath("$.data.lens_options[1].value").value("Zeta Filter"))
        .andExpect(jsonPath("$.data.lens_options[1].count").value(1))
        .andExpect(jsonPath("$.data.lens_options[?(@.value=='Brand Inactive Hidden')]").doesNotExist());
  }
}
