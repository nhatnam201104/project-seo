package com.projectsale.api.product.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
class ProductLensOptionFlywayQueryTest {

  @Container
  private static final MySQLContainer<?> MYSQL =
      new MySQLContainer<>(DockerImageName.parse("mysql:8.4.10"))
          .withDatabaseName("projectsale_lens_option_test")
          .withUsername("test")
          .withPassword("test");

  @Test
  void flywayV1ToV10RemainsIntactAndLensOptionFacetAndFilterQueriesPassMysql84OnlyFullGroupBy()
      throws Exception {
    Flyway flyway = Flyway.configure()
        .dataSource(MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())
        .locations("classpath:db/migration")
        .load();

    var migrationResult = flyway.migrate();
    assertThat(migrationResult.migrationsExecuted).isGreaterThanOrEqualTo(10);

    try (Connection connection = DriverManager.getConnection(
        MYSQL.getJdbcUrl(), MYSQL.getUsername(), MYSQL.getPassword())) {
      assertThat(queryLong(connection, "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1"))
          .isEqualTo(10L);
      assertThat(queryLong(connection, "SELECT COUNT(*) FROM reviews"))
          .isGreaterThanOrEqualTo(0L);

      List<Long> visibleCategoryIds = queryCategoryIds(
          connection,
          "SELECT id FROM categories WHERE status = 'ACTIVE' AND deleted_at IS NULL ORDER BY id ASC");
      assertThat(visibleCategoryIds).isNotEmpty();

      Map<String, Long> seededFacets = queryLensOptionFacets(connection, visibleCategoryIds);
      assertThat(seededFacets).containsKeys(
          "Chỉ gọng",
          "Lọc ánh sáng xanh",
          "Chống UV420 + Blue-Cut",
          "Đổi màu xám khói",
          "Đổi màu nâu trà");
      assertThat(seededFacets.get("Lọc ánh sáng xanh")).isEqualTo(2L);

      long filteredBlueLightCount = queryFilteredProductCount(connection, "lọc ánh sáng xanh");
      assertThat(filteredBlueLightCount).isEqualTo(2L);

      Long firstActiveProductId = queryLong(
          connection,
          "SELECT id FROM products WHERE status = 'ACTIVE' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1");
      Long inactiveProductId = queryLong(
          connection,
          "SELECT id FROM products WHERE status = 'INACTIVE' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1");

      try (Statement stmt = connection.createStatement()) {
        stmt.executeUpdate(
            "INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at) VALUES "
                + "('99999999-9999-4999-8999-000000000001', " + firstActiveProductId + ", 'PS-TEST-BLANK-LENS', 'Đen', '48□20', 'Acetate', '   ', 1000000.00, 5, 0, NOW(6), NOW(6)), "
                + "('99999999-9999-4999-8999-000000000002', " + firstActiveProductId + ", 'PS-TEST-DEL-LENS', 'Đen', '48□20', 'Acetate', 'Tạm xóa', 1000000.00, 5, 0, NOW(6), NOW(6)), "
                + "('99999999-9999-4999-8999-000000000003', " + inactiveProductId + ", 'PS-TEST-INACT-LENS', 'Đen', '48□20', 'Acetate', 'Tròng ẩn', 1000000.00, 5, 0, NOW(6), NOW(6))");
        stmt.executeUpdate(
            "UPDATE product_variants SET deleted_at = NOW(6) WHERE sku = 'PS-TEST-DEL-LENS'");
      }

      Map<String, Long> facetsAfterEdgeRows = queryLensOptionFacets(connection, visibleCategoryIds);
      assertThat(facetsAfterEdgeRows).doesNotContainKeys("   ", "", "Tạm xóa", "Tròng ẩn");
    }
  }

  private static Map<String, Long> queryLensOptionFacets(
      Connection connection, List<Long> visibleCategoryIds) throws Exception {
    String placeholders = String.join(",", visibleCategoryIds.stream().map(id -> "?").toList());
    String sql = "SELECT TRIM(pv.lens_option) AS facetValue, COUNT(DISTINCT p.id) AS facetCount "
        + "FROM product_variants pv "
        + "JOIN products p ON p.id = pv.product_id "
        + "JOIN brands b ON b.id = p.brand_id "
        + "WHERE p.status = 'ACTIVE' "
        + "AND p.deleted_at IS NULL "
        + "AND b.status = 'ACTIVE' "
        + "AND b.deleted_at IS NULL "
        + "AND p.category_id IN (" + placeholders + ") "
        + "AND pv.deleted_at IS NULL "
        + "AND pv.lens_option IS NOT NULL "
        + "AND TRIM(pv.lens_option) <> '' "
        + "GROUP BY TRIM(pv.lens_option) "
        + "ORDER BY facetCount DESC, facetValue ASC";

    Map<String, Long> result = new LinkedHashMap<>();
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      for (int i = 0; i < visibleCategoryIds.size(); i++) {
        ps.setLong(i + 1, visibleCategoryIds.get(i));
      }
      try (ResultSet rs = ps.executeQuery()) {
        while (rs.next()) {
          result.put(rs.getString("facetValue"), rs.getLong("facetCount"));
        }
      }
    }
    return result;
  }

  private static long queryFilteredProductCount(Connection connection, String lensLower)
      throws Exception {
    String sql = "SELECT COUNT(*) FROM products p "
        + "JOIN brands b ON b.id = p.brand_id "
        + "JOIN categories c ON c.id = p.category_id "
        + "WHERE p.status = 'ACTIVE' AND p.deleted_at IS NULL "
        + "AND b.status = 'ACTIVE' AND b.deleted_at IS NULL "
        + "AND c.status = 'ACTIVE' AND c.deleted_at IS NULL "
        + "AND EXISTS (SELECT 1 FROM product_variants pv "
        + "WHERE pv.product_id = p.id AND pv.deleted_at IS NULL AND LOWER(pv.lens_option) IN (?))";
    try (PreparedStatement ps = connection.prepareStatement(sql)) {
      ps.setString(1, lensLower);
      try (ResultSet rs = ps.executeQuery()) {
        assertThat(rs.next()).isTrue();
        return rs.getLong(1);
      }
    }
  }

  private static List<Long> queryCategoryIds(Connection connection, String sql) throws Exception {
    List<Long> ids = new ArrayList<>();
    try (Statement stmt = connection.createStatement();
        ResultSet rs = stmt.executeQuery(sql)) {
      while (rs.next()) {
        ids.add(rs.getLong(1));
      }
    }
    return ids;
  }

  private static long queryLong(Connection connection, String sql) throws Exception {
    try (Statement statement = connection.createStatement();
        ResultSet rs = statement.executeQuery(sql)) {
      assertThat(rs.next()).isTrue();
      return rs.getLong(1);
    }
  }
}
