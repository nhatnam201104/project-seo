package com.projectsale.api.product.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
class ProductFlywaySeedVerificationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_seed_test")
          .withUsername("test")
          .withPassword("test");

  @Test
  void flywayV1ToV8SeedsCatalogIdempotentlyWithValidPathsPricesAndVisibilityData() throws Exception {
    Flyway flyway = Flyway.configure()
        .dataSource(MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())
        .locations("classpath:db/migration")
        .load();

    var migrationResult = flyway.migrate();
    assertThat(migrationResult.migrationsExecuted).isGreaterThanOrEqualTo(8);

    try (Connection connection = DriverManager.getConnection(
        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())) {
      assertSeedCountsAndInvariants(connection);

      ScriptUtils.executeSqlScript(
          connection,
          new EncodedResource(
              new ClassPathResource("db/migration/V8__seed_catalog_test_data.sql"),
              StandardCharsets.UTF_8));

      assertSeedCountsAndInvariants(connection);
    }
  }

  private static void assertSeedCountsAndInvariants(Connection connection) throws Exception {
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM brands WHERE status = 'ACTIVE' AND deleted_at IS NULL"))
        .isEqualTo(5L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM brands WHERE status = 'INACTIVE' AND deleted_at IS NULL"))
        .isEqualTo(1L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM categories WHERE status = 'ACTIVE' AND deleted_at IS NULL"))
        .isEqualTo(11L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM categories WHERE path = '/0/'"))
        .isEqualTo(0L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM categories WHERE path NOT REGEXP '^/([0-9]+/){1,3}$'"))
        .isEqualTo(0L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM products WHERE status = 'ACTIVE' AND deleted_at IS NULL"))
        .isEqualTo(18L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM products WHERE status = 'INACTIVE' AND deleted_at IS NULL"))
        .isEqualTo(2L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM products p JOIN (SELECT product_id, MIN(price) AS mp FROM product_variants WHERE deleted_at IS NULL GROUP BY product_id) v ON v.product_id = p.id WHERE p.min_price <> v.mp"))
        .isEqualTo(0L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM product_images WHERE url NOT LIKE '/landing/%.webp'"))
        .isEqualTo(0L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM product_variants pv JOIN products p ON p.id = pv.product_id WHERE p.slug = 'gong-kinh-vuong-titanium' AND pv.stock_qty > 0"))
        .isEqualTo(0L);
    assertThat(queryLong(connection, "SELECT COUNT(*) FROM product_variants pv JOIN products p ON p.id = pv.product_id WHERE p.slug = 'kinh-ram-uv400-polarized' AND pv.lens_option IS NOT NULL"))
        .isEqualTo(0L);

    try (Statement statement = connection.createStatement();
        ResultSet rs = statement.executeQuery(
            "SELECT slug FROM products WHERE status = 'ACTIVE' AND deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1")) {
      assertThat(rs.next()).isTrue();
      assertThat(rs.getString(1)).isEqualTo("gong-kinh-tron-acetate-titanium");
    }
  }

  private static long queryLong(Connection connection, String sql) throws Exception {
    try (Statement statement = connection.createStatement();
        ResultSet rs = statement.executeQuery(sql)) {
      assertThat(rs.next()).isTrue();
      return rs.getLong(1);
    }
  }
}
