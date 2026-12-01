package com.projectsale.common.config;

import java.util.stream.Stream;

/**
 * Danh sách endpoint PUBLIC (whitelist) — tách riêng khỏi cấu hình bảo mật để
 * dễ
 * quản lý. Mọi request không khớp whitelist đều yêu cầu xác thực.
 *
 * <p>
 * Nhóm theo miền để đọc/bảo trì thuận tiện: auth công khai, tài liệu API,
 * health check. Khi cần mở/đóng một nhóm, chỉ sửa đúng mảng tương ứng.
 */


public final class PublicEndpoints {

  private PublicEndpoints() {
  }

  /**
   * Auth công khai (chưa cần token): đăng ký, đăng nhập, làm mới token, đổi mã
   * đăng nhập Google. Hai endpoint OAuth của Spring ({@code /oauth2/authorization/*},
   * {@code /login/oauth2/code/*}) do filter xử lý trước bước phân quyền nên không
   * cần nằm ở đây.
   */
  public static final String[] AUTH = {
      "/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/refresh","/api/v1/auth/verify", "/api/v1/auth/resendOTP",
      "/api/v1/auth/oauth2/exchange"
  };

  /** Tài liệu OpenAPI / Swagger UI. */
  public static final String[] DOCS = {
      "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html"
  };

  /**
   * Health check cho Docker/deploy/smoke test. Chỉ đúng các đường health, KHÔNG mở
   * {@code /actuator/**}: endpoint actuator khác (nếu sau này bật) vẫn phải xác thực.
   */
  public static final String[] HEALTH = {
      "/actuator/health", "/actuator/health/liveness", "/actuator/health/readiness"
  };

  public static final String[] PUBLIC_GET = {
      "/api/v1/brands",
      "/api/v1/brands/*",
      "/api/v1/brands/id/*",
      "/api/v1/categories",
      "/api/v1/categories/tree",
      "/api/v1/categories/*",
      "/api/v1/categories/id/*",
      "/api/v1/products",
      "/api/v1/products/facets",
      "/api/v1/products/*",
      "/api/v1/products/*/related",
      "/api/v1/products/*/reviews",
      "/api/v1/products/id/*"
  };

  public static final String[] PUBLIC_CART_GET = {
      "/api/v1/cart",
      "/api/v1/cart/summary"
  };

  public static final String[] PUBLIC_CART_POST = {
      "/api/v1/cart/items",
      "/api/v1/cart/promotion"
  };

  public static final String[] PUBLIC_CART_PATCH = {
      "/api/v1/cart/items/*"
  };

  public static final String[] PUBLIC_CART_DELETE = {
      "/api/v1/cart",
      "/api/v1/cart/items/*",
      "/api/v1/cart/promotion"
  };

  /** Gộp toàn bộ whitelist cho {@code permitAll()}. */
  public static String[] all() {
    return Stream.of(AUTH, DOCS, HEALTH).flatMap(Stream::of).toArray(String[]::new);
  }
}
