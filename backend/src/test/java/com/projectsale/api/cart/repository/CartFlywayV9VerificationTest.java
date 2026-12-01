package com.projectsale.api.cart.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
class CartFlywayV9VerificationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_cart_v9_test")
          .withUsername("test")
          .withPassword("test");

  @Test
  void flywayV9AddsNullablePromotionAndWishlistVariantColumnsWithIndexesAndForeignKeys()
      throws Exception {
    Flyway flyway = Flyway.configure()
        .dataSource(MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())
        .locations("classpath:db/migration")
        .load();

    var migrationResult = flyway.migrate();
    assertThat(migrationResult.migrationsExecuted).isGreaterThanOrEqualTo(9);

    try (Connection connection = DriverManager.getConnection(
        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())) {
      assertColumn(connection, "carts", "applied_promotion_id", "bigint", "YES");
      assertColumn(connection, "wishlists", "variant_id", "bigint", "YES");
      assertIndexExists(connection, "carts", "ix_carts_applied_promotion");
      assertIndexExists(connection, "wishlists", "ix_wishlists_variant");
      assertForeignKey(
          connection, "carts", "fk_carts_applied_promotion", "promotions", "SET NULL");
      assertForeignKey(
          connection, "wishlists", "fk_wishlists_variant", "product_variants", "SET NULL");
    }
  }

  private static void assertColumn(
      Connection connection,
      String tableName,
      String columnName,
      String expectedDataType,
      String expectedNullable)
      throws Exception {
    String sql = """
        SELECT DATA_TYPE, IS_NULLABLE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
        """;
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, tableName);
      ps.setString(2, columnName);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getString("DATA_TYPE")).isEqualToIgnoringCase(expectedDataType);
        assertThat(rs.getString("IS_NULLABLE")).isEqualTo(expectedNullable);
      }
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

  private static void assertForeignKey(
      Connection connection,
      String tableName,
      String constraintName,
      String referencedTable,
      String deleteRule)
      throws Exception {
    String sql = """
        SELECT REFERENCED_TABLE_NAME, DELETE_RULE
        FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?
        """;
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, tableName);
      ps.setString(2, constraintName);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getString("REFERENCED_TABLE_NAME")).isEqualToIgnoringCase(referencedTable);
        assertThat(rs.getString("DELETE_RULE")).isEqualToIgnoringCase(deleteRule);
      }
    }
  }
}
