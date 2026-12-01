package com.projectsale.api.product.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
class ProductFlywayV10VerificationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_v10_test")
          .withUsername("test")
          .withPassword("test");

  @Test
  void flywayV10AddsCompositeIndexesAndSeedsReviewsConsistently() throws Exception {
    Flyway flyway = Flyway.configure()
        .dataSource(MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())
        .locations("classpath:db/migration")
        .load();

    var migrationResult = flyway.migrate();
    assertThat(migrationResult.migrationsExecuted).isGreaterThanOrEqualTo(10);

    try (Connection connection = DriverManager.getConnection(
        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())) {
      assertIndexExists(connection, "product_variants", "ix_variants_product_filter");
      assertIndexExists(connection, "reviews", "ix_reviews_product_status_rating_created");

      assertThat(queryLong(
          connection,
          "SELECT COUNT(*) FROM users WHERE email LIKE '%@seed.projectsale.local' AND status = 'INACTIVE' AND password_hash IS NULL"))
          .isEqualTo(3L);

      assertThat(queryLong(
          connection,
          "SELECT COUNT(*) FROM reviews r JOIN products p ON p.id = r.product_id WHERE p.slug = 'gong-kinh-tron-acetate-titanium' AND r.status = 'PUBLISHED'"))
          .isEqualTo(5L);
      assertThat(queryLong(
          connection,
          "SELECT COUNT(*) FROM reviews r JOIN products p ON p.id = r.product_id WHERE p.slug = 'gong-kinh-tron-acetate-titanium' AND r.status = 'PENDING'"))
          .isEqualTo(1L);
      assertThat(queryLong(
          connection,
          "SELECT COUNT(*) FROM reviews r JOIN products p ON p.id = r.product_id WHERE p.slug = 'gong-kinh-tron-acetate-titanium' AND r.status = 'HIDDEN'"))
          .isEqualTo(1L);

      assertProductRating(connection, "gong-kinh-tron-acetate-titanium", "4.8", 5);
      assertProductRating(connection, "gong-kinh-vuong-titanium", "4.0", 3);
      assertProductRating(connection, "kinh-ram-uv400-polarized", "5.0", 2);

      assertThat(queryLong(
          connection,
          "SELECT COUNT(*) FROM products WHERE slug NOT IN ('gong-kinh-tron-acetate-titanium', 'gong-kinh-vuong-titanium', 'kinh-ram-uv400-polarized') AND review_count <> 0"))
          .isEqualTo(0L);
    }
  }

  private static void assertIndexExists(Connection connection, String tableName, String indexName)
      throws Exception {
    String sql = """
        SELECT COUNT(*)
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?
        """;
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, tableName);
      ps.setString(2, indexName);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getLong(1)).isGreaterThanOrEqualTo(1L);
      }
    }
  }

  private static void assertProductRating(
      Connection connection, String slug, String expectedAvg, int expectedCount) throws Exception {
    String sql = "SELECT rating_avg, review_count FROM products WHERE slug = ?";
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, slug);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getBigDecimal("rating_avg")).isEqualByComparingTo(new BigDecimal(expectedAvg));
        assertThat(rs.getInt("review_count")).isEqualTo(expectedCount);
      }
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
