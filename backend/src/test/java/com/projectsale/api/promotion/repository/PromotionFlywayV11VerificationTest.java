package com.projectsale.api.promotion.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
class PromotionFlywayV11VerificationTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_v11_test")
          .withUsername("test")
          .withPassword("test");

  @Test
  void flywayV11UpgradesLegacyPromotionsCreatesTablesSeedsAndEnforcesConstraints()
      throws Exception {
    Flyway flywayToV10 = Flyway.configure()
        .dataSource(MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())
        .locations("classpath:db/migration")
        .target("10")
        .load();
    flywayToV10.migrate();

    String legacyPublicId = UUID.randomUUID().toString();
    try (Connection connection = DriverManager.getConnection(
        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword());
        PreparedStatement insertLegacy = connection.prepareStatement("""
            INSERT INTO promotions
              (public_id, code, name, type, value, min_value, usage_limit, used_count, start_at, end_at, status)
            VALUES (?, 'LEGACY10', 'Legacy Promo', 'PERCENT', 10.00, 100000.00, 50, 2, '2026-01-01 00:00:00', '2099-12-31 00:00:00', 'ACTIVE')
            """)) {
      insertLegacy.setString(1, legacyPublicId);
      insertLegacy.executeUpdate();
    }

    Flyway flywayLatest = Flyway.configure()
        .dataSource(MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())
        .locations("classpath:db/migration")
        .load();
    var migrationResult = flywayLatest.migrate();
    assertThat(migrationResult.migrationsExecuted).isGreaterThanOrEqualTo(1);

    try (Connection connection = DriverManager.getConnection(
        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())) {
      assertColumn(connection, "promotions", "description", "varchar", "YES");
      assertColumn(connection, "promotions", "max_discount", "decimal", "YES");
      assertColumn(connection, "promotions", "per_user_limit", "int", "YES");
      assertColumn(connection, "promotions", "scope_type", "varchar", "NO");
      assertColumn(connection, "promotions", "visibility", "varchar", "NO");
      assertColumn(connection, "promotions", "version", "int", "NO");
      assertColumn(connection, "promotions", "deleted_at", "datetime", "YES");

      try (PreparedStatement ps = connection.prepareStatement(
          "SELECT scope_type, visibility, version, deleted_at FROM promotions WHERE code = 'LEGACY10'");
          ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getString("scope_type")).isEqualTo("ALL");
        assertThat(rs.getString("visibility")).isEqualTo("PUBLIC");
        assertThat(rs.getInt("version")).isZero();
        assertThat(rs.getTimestamp("deleted_at")).isNull();
      }

      assertConstraintExists(connection, "promotions", "ck_promotions_scope_type", "CHECK");
      assertConstraintExists(connection, "promotions", "ck_promotions_visibility", "CHECK");
      assertConstraintExists(connection, "promotions", "ck_promotions_max_discount_positive", "CHECK");
      assertConstraintExists(connection, "promotions", "ck_promotions_per_user_limit_positive", "CHECK");
      assertConstraintExists(connection, "promotions", "ck_promotions_used_count_non_negative", "CHECK");
      assertIndexExists(connection, "promotions", "ix_promotions_storefront");

      assertTableExists(connection, "promotion_targets");
      assertConstraintExists(connection, "promotion_targets", "uk_promotion_targets_unique", "UNIQUE");
      assertConstraintExists(connection, "promotion_targets", "ck_promotion_targets_type", "CHECK");
      assertIndexExists(connection, "promotion_targets", "ix_promotion_targets_type_target");
      assertForeignKey(connection, "promotion_targets", "fk_promotion_targets_promotion", "promotions", "CASCADE");

      assertTableExists(connection, "user_vouchers");
      assertConstraintExists(connection, "user_vouchers", "uk_user_vouchers_user_promotion", "UNIQUE");
      assertIndexExists(connection, "user_vouchers", "ix_user_vouchers_promotion");
      assertForeignKey(connection, "user_vouchers", "fk_user_vouchers_user", "users", "CASCADE");
      assertForeignKey(connection, "user_vouchers", "fk_user_vouchers_promotion", "promotions", "CASCADE");

      assertTableExists(connection, "promotion_usages");
      assertConstraintExists(connection, "promotion_usages", "uk_promotion_usages_public_id", "UNIQUE");
      assertConstraintExists(connection, "promotion_usages", "uk_promotion_usages_order", "UNIQUE");
      assertConstraintExists(connection, "promotion_usages", "ck_promotion_usages_status", "CHECK");
      assertIndexExists(connection, "promotion_usages", "ix_promotion_usages_promo_user_status");
      assertForeignKey(connection, "promotion_usages", "fk_promotion_usages_promotion", "promotions", "RESTRICT");
      assertForeignKey(connection, "promotion_usages", "fk_promotion_usages_user", "users", "CASCADE");
      assertForeignKey(connection, "promotion_usages", "fk_promotion_usages_order", "orders", "CASCADE");

      assertSeedVoucher(connection, "eeeeeeee-eeee-4eee-8eee-000000000001", "SALE10", "PERCENT",
          new BigDecimal("10.00"), new BigDecimal("200000.00"), new BigDecimal("500000.00"),
          500, 1, "ALL", "PUBLIC");
      assertSeedVoucher(connection, "eeeeeeee-eeee-4eee-8eee-000000000002", "WELCOME100", "AMOUNT",
          new BigDecimal("100000.00"), null, new BigDecimal("300000.00"),
          null, null, "ALL", "PUBLIC");
      assertSeedVoucher(connection, "eeeeeeee-eeee-4eee-8eee-000000000003", "GONG15", "PERCENT",
          new BigDecimal("15.00"), new BigDecimal("300000.00"), new BigDecimal("1000000.00"),
          200, 1, "CATEGORY", "PUBLIC");
      assertSeedVoucher(connection, "eeeeeeee-eeee-4eee-8eee-000000000004", "VIP200", "AMOUNT",
          new BigDecimal("200000.00"), null, new BigDecimal("0.00"),
          100, null, "ALL", "PRIVATE");

      try (Statement st = connection.createStatement();
          ResultSet rs = st.executeQuery("""
              SELECT pt.target_type, pt.target_id, c.id AS gong_kinh_id
              FROM promotion_targets pt
              JOIN promotions p ON p.id = pt.promotion_id
              JOIN categories c ON c.slug = 'gong-kinh'
              WHERE p.code = 'GONG15'
              """)) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getString("target_type")).isEqualTo("CATEGORY");
        assertThat(rs.getLong("target_id")).isEqualTo(rs.getLong("gong_kinh_id"));
        assertThat(rs.next()).isFalse();
      }

      assertThatThrownBy(() -> executeUpdate(connection, """
          INSERT INTO promotions (public_id, code, name, type, value, scope_type, visibility, status)
          VALUES (UUID(), 'BADSCOPE', 'Bad Scope', 'PERCENT', 10, 'XYZ', 'PUBLIC', 'ACTIVE')
          """)).isInstanceOf(SQLException.class);

      assertThatThrownBy(() -> executeUpdate(connection, """
          INSERT INTO promotions (public_id, code, name, type, value, scope_type, visibility, status)
          VALUES (UUID(), 'BADVIS', 'Bad Visibility', 'PERCENT', 10, 'ALL', 'HIDDEN', 'ACTIVE')
          """)).isInstanceOf(SQLException.class);

      assertThatThrownBy(() -> executeUpdate(connection, """
          INSERT INTO promotions (public_id, code, name, type, value, max_discount, scope_type, visibility, status)
          VALUES (UUID(), 'BADMAX', 'Bad Max', 'PERCENT', 10, 0, 'ALL', 'PUBLIC', 'ACTIVE')
          """)).isInstanceOf(SQLException.class);

      assertThatThrownBy(() -> executeUpdate(connection, """
          INSERT INTO promotions (public_id, code, name, type, value, per_user_limit, scope_type, visibility, status)
          VALUES (UUID(), 'BADPERUSER', 'Bad Per User', 'PERCENT', 10, 0, 'ALL', 'PUBLIC', 'ACTIVE')
          """)).isInstanceOf(SQLException.class);
    }
  }

  private static void executeUpdate(Connection connection, String sql) throws SQLException {
    try (Statement statement = connection.createStatement()) {
      statement.executeUpdate(sql);
    }
  }

  private static void assertTableExists(Connection connection, String tableName) throws Exception {
    try (PreparedStatement ps = connection.prepareStatement(
        "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?")) {
      ps.setString(1, tableName);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getLong(1)).isEqualTo(1L);
      }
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

  private static void assertConstraintExists(
      Connection connection, String tableName, String constraintName, String constraintType)
      throws Exception {
    String sql = """
        SELECT COUNT(*)
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
          AND CONSTRAINT_NAME = ?
          AND CONSTRAINT_TYPE = ?
        """;
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, tableName);
      ps.setString(2, constraintName);
      ps.setString(3, constraintType);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getLong(1)).isEqualTo(1L);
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

  private static void assertSeedVoucher(
      Connection connection,
      String publicId,
      String code,
      String type,
      BigDecimal value,
      BigDecimal maxDiscount,
      BigDecimal minValue,
      Integer usageLimit,
      Integer perUserLimit,
      String scopeType,
      String visibility)
      throws Exception {
    String sql = """
        SELECT public_id, code, type, value, max_discount, min_value, usage_limit, per_user_limit, scope_type, visibility, status
        FROM promotions
        WHERE code = ?
        """;
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, code);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        assertThat(rs.getString("public_id")).isEqualTo(publicId);
        assertThat(rs.getString("type")).isEqualTo(type);
        assertThat(rs.getBigDecimal("value")).isEqualByComparingTo(value);
        if (maxDiscount == null) {
          assertThat(rs.getBigDecimal("max_discount")).isNull();
        } else {
          assertThat(rs.getBigDecimal("max_discount")).isEqualByComparingTo(maxDiscount);
        }
        assertThat(rs.getBigDecimal("min_value")).isEqualByComparingTo(minValue);
        assertThat(rs.getObject("usage_limit")).isEqualTo(usageLimit);
        assertThat(rs.getObject("per_user_limit")).isEqualTo(perUserLimit);
        assertThat(rs.getString("scope_type")).isEqualTo(scopeType);
        assertThat(rs.getString("visibility")).isEqualTo(visibility);
        assertThat(rs.getString("status")).isEqualTo("ACTIVE");
      }
    }
  }
}
