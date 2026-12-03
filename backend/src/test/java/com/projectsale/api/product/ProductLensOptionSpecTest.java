package com.projectsale.api.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.controller.ProductController;
import com.projectsale.api.product.dto.ProductResponse;
import com.projectsale.api.product.mapper.ProductMapper;
import com.projectsale.api.product.repository.ProductImageRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.api.product.repository.ProductSpecifications;
import com.projectsale.api.product.repository.ProductVariantRepository;
import com.projectsale.api.product.service.ProductService;
import com.projectsale.api.product.service.ProductSlugGenerator;
import com.projectsale.api.review.repository.ReviewRepository;
import com.projectsale.common.exception.ApiExceptionHandler;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Product;
import com.projectsale.enums.StatusEnum;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.jdbc.core.JdbcTemplate;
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
class ProductLensOptionSpecTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_lens_spec")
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

  private ProductService productService;
  private MockMvc mvc;

  @BeforeEach
  void setUp() {
    SecurityContextHolder.clearContext();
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
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void listFiltersSingleAndMultiLensOptionWithNfcAndExcludesDeletedInactiveAndZeroStockWhenInStockTrue()
      throws Exception {
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Lọc ánh sáng xanh' "
            + "WHERE p.slug = 'gong-kinh-tron-acetate-titanium' AND pv.deleted_at IS NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Đổi màu' "
            + "WHERE p.slug = 'gong-kinh-vuong-titanium' AND pv.deleted_at IS NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Ẩn nội bộ' "
            + "WHERE p.status = 'INACTIVE'");

    Long softDeleteTargetId = jdbcTemplate.queryForObject(
        "SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id "
            + "WHERE p.slug = 'kinh-ram-uv400-polarized' AND pv.deleted_at IS NULL ORDER BY pv.id ASC LIMIT 1",
        Long.class);
    assertThat(softDeleteTargetId).isNotNull();
    jdbcTemplate.update(
        "UPDATE product_variants SET lens_option = 'Đã xóa mềm', deleted_at = CURRENT_TIMESTAMP WHERE id = ?",
        softDeleteTargetId);

    String nfdBlueLight = Normalizer.normalize("Lọc ánh sáng xanh", Normalizer.Form.NFD);
    String singleJson = mvc.perform(get("/api/v1/products")
            .param("lensOption", " " + nfdBlueLight + " , "))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data[?(@.slug=='gong-kinh-tron-acetate-titanium')]").exists())
        .andExpect(jsonPath("$.data[?(@.slug=='kinh-ram-uv400-polarized')]").doesNotExist())
        .andReturn()
        .getResponse()
        .getContentAsString();
    assertThat(singleJson).doesNotContain("\"total_stock\"");
    assertThat(singleJson).doesNotContain("\"stock_qty\"");

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "lọc ánh sáng xanh,ĐỔI MÀU"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[?(@.slug=='gong-kinh-tron-acetate-titanium')]").exists())
        .andExpect(jsonPath("$.data[?(@.slug=='gong-kinh-vuong-titanium')]").exists());

    mvc.perform(get("/api/v1/products")
            .param("lensOption", "Đổi màu")
            .param("inStock", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data[?(@.slug=='gong-kinh-vuong-titanium')]").doesNotExist());

    mvc.perform(get("/api/v1/products").param("lensOption", "Ẩn nội bộ"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data").isEmpty());

    mvc.perform(get("/api/v1/products").param("lensOption", "Đã xóa mềm"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data").isEmpty());

    List<Product> specMatched = productRepository.findAll(
        ProductSpecifications.filter(
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            List.of("lọc ánh sáng xanh".toLowerCase(Locale.ROOT)),
            null,
            StatusEnum.ACTIVE,
            true,
            null));
    assertThat(specMatched).extracting(Product::getSlug)
        .contains("gong-kinh-tron-acetate-titanium")
        .doesNotContain("kinh-ram-uv400-polarized");
  }

  @Test
  void listValidatesLensOptionBoundariesAndSupportsBackwardCompatibleOverloads() throws Exception {
    String elevenValues = "a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11";
    mvc.perform(get("/api/v1/products").param("lensOption", elevenValues))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty())
        .andExpect(jsonPath("$.data").doesNotExist())
        .andExpect(jsonPath("$.pagination").doesNotExist());

    String sixtyOneChars = "x".repeat(61);
    mvc.perform(get("/api/v1/products").param("lensOption", sixtyOneChars))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error.message").isNotEmpty())
        .andExpect(jsonPath("$.data").doesNotExist())
        .andExpect(jsonPath("$.pagination").doesNotExist());

    assertThatThrownBy(() -> productService.list(
        null, null, null, null, null, null, null, null, null, elevenValues,
        null, null, null, 0, 12))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> productService.list(
        null, null, null, null, null, null, null, null, null, sixtyOneChars,
        null, null, null, 0, 12))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    String tenValues = "v1,v2,v3,v4,v5,v6,v7,v8,v9," + "y".repeat(60);
    mvc.perform(get("/api/v1/products").param("lensOption", tenValues))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist());

    Page<ProductResponse.Item> page10 = productService.list(
        null, null, null, null, null, null, null, null, 0, 5);
    Page<ProductResponse.Item> page14 = productService.list(
        null, null, null, null, null, null, null, null, null, null, null, null, 0, 5);
    Page<ProductResponse.Item> page15 = productService.list(
        null, null, null, null, null, null, null, null, null, null, null, null, null, 0, 5);

    assertThat(page10.getContent()).hasSameSizeAs(page15.getContent());
    assertThat(page14.getContent()).hasSameSizeAs(page15.getContent());
  }

  @Test
  void facetsExposesSortedLensOptionsExcludingDeletedBlankAndInactiveAndPreserves8ArgRecord()
      throws Exception {
    jdbcTemplate.update("UPDATE product_variants SET lens_option = NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = '  Chống ánh sáng xanh  ' "
            + "WHERE p.slug IN ('gong-kinh-tron-acetate-titanium', 'gong-kinh-vuong-titanium') AND pv.deleted_at IS NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Tròng đổi màu' "
            + "WHERE p.slug = 'kinh-ram-uv400-polarized' AND pv.deleted_at IS NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = '   ' "
            + "WHERE p.status = 'ACTIVE' AND pv.lens_option IS NULL");
    jdbcTemplate.update(
        "UPDATE product_variants pv JOIN products p ON p.id = pv.product_id "
            + "SET pv.lens_option = 'Không được lộ' "
            + "WHERE p.status = 'INACTIVE'");

    mvc.perform(get("/api/v1/products/facets"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.error").doesNotExist())
        .andExpect(jsonPath("$.data.categories").isArray())
        .andExpect(jsonPath("$.data.brands").isArray())
        .andExpect(jsonPath("$.data.colors").isArray())
        .andExpect(jsonPath("$.data.materials").isArray())
        .andExpect(jsonPath("$.data.face_tags").isArray())
        .andExpect(jsonPath("$.data.genders").isArray())
        .andExpect(jsonPath("$.data.price_range").exists())
        .andExpect(jsonPath("$.data.stock").exists())
        .andExpect(jsonPath("$.data.lens_options[0].value").value("Chống ánh sáng xanh"))
        .andExpect(jsonPath("$.data.lens_options[0].count").value(2))
        .andExpect(jsonPath("$.data.lens_options[1].value").value("Tròng đổi màu"))
        .andExpect(jsonPath("$.data.lens_options[1].count").value(1))
        .andExpect(jsonPath("$.data.lens_options[?(@.value=='Không được lộ')]").doesNotExist())
        .andExpect(jsonPath("$.data.lens_options[?(@.value=='')]").doesNotExist());

    ProductResponse.Facets backward = new ProductResponse.Facets(
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        new ProductResponse.PriceRangeFacet(0L, 0L),
        new ProductResponse.StockFacet(0L, 0L));
    assertThat(backward.lensOptions()).isEmpty();

    String serialized = new ObjectMapper().writeValueAsString(productService.getFacets());
    assertThat(serialized).contains("\"lens_options\"");
  }
}
