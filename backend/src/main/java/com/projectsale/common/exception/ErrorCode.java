package com.projectsale.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Bảng mã lỗi dùng chung cho toàn API. Mỗi mã gắn với một HTTP status và một
 * thông điệp mặc định (tiếng người dùng đọc được). Ném lỗi luôn đi qua
 * {@link AppException} + một {@code ErrorCode}, không dùng exception rời rạc
 * nữa.
 */
public enum ErrorCode {
  VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ"),
  UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Yêu cầu xác thực"),
  FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này"),
  NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tài nguyên"),
  CONFLICT(HttpStatus.CONFLICT, "Dữ liệu bị xung đột"),
  INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Đã xảy ra lỗi không mong muốn"),
  TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "Too many requests"),

  // AUTH
  EMAIL_ALREADY_EXIST(HttpStatus.CONFLICT, "Email already exists"),
  PHONE_ALREADY_EXIST(HttpStatus.CONFLICT, "Phone number already exists"),
  ACCOUNT_NOT_VERIFY(HttpStatus.FORBIDDEN, "Account not verified"),
  INVALID_OTP(HttpStatus.BAD_REQUEST, "Invalid OTP OR expired"),
  INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token"),
  OTP_EXPIRED(HttpStatus.BAD_REQUEST, "OTP has expired or is invalid"),
  DEVICE_NOT_LOGIN (HttpStatus.FORBIDDEN, "Device not logged in"),
  INVALID_DEVICE_ID (HttpStatus.FORBIDDEN, "Invalid device ID"),
  ACCOUNT_ALREADY_VERIFIED (HttpStatus.FORBIDDEN, "Account already verified"),
  ACCOUNT_DISABLED(HttpStatus.FORBIDDEN, "Account disabled"),
  INVALID_OAUTH2_CODE(HttpStatus.UNAUTHORIZED, "Invalid or expired login code"),
  // Redis
  REDIS_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Error occurred while interacting with Redis"),

  // User
  USER_NOT_FOUND(HttpStatus.NOT_FOUND, "User not found"),
  INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Invalid email or password"),
  INVALID_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không đúng"),
  PASSWORD_NOT_SET(HttpStatus.BAD_REQUEST, "Tài khoản đăng nhập bằng Google chưa có mật khẩu"),

  // Address
  ADDRESS_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy địa chỉ"),
  BRAND_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy thương hiệu"),
  BRAND_IN_USE(HttpStatus.CONFLICT, "Không thể xóa thương hiệu đang còn sản phẩm liên kết"),
  CATEGORY_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục"),
  CATEGORY_NAME_CONFLICT(HttpStatus.CONFLICT, "Tên danh mục đã tồn tại trong cùng danh mục cha"),
  CATEGORY_DEPTH_EXCEEDED(HttpStatus.CONFLICT, "Cây danh mục chỉ hỗ trợ tối đa 3 cấp"),
  CATEGORY_CYCLE_DETECTED(
      HttpStatus.CONFLICT,
      "Không thể chọn chính danh mục này hoặc danh mục con của nó làm danh mục cha"),
  CATEGORY_HAS_CHILDREN(HttpStatus.CONFLICT, "Không thể xóa danh mục vì vẫn còn danh mục con"),
  CATEGORY_IN_USE(HttpStatus.CONFLICT, "Không thể xóa danh mục vì vẫn còn sản phẩm đang liên kết"),
  PRODUCT_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"),
  PRODUCT_SKU_CONFLICT(HttpStatus.CONFLICT, "Mã SKU đã tồn tại trong hệ thống"),
  PRODUCT_VARIANT_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy biến thể sản phẩm"),
  INVALID_CART_TOKEN(HttpStatus.BAD_REQUEST, "Mã phiên giỏ hàng không hợp lệ"),
  CART_QUANTITY_INVALID(HttpStatus.BAD_REQUEST, "Số lượng sản phẩm phải từ 1 đến 99"),
  CART_ITEM_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "Giỏ hàng đã đạt giới hạn tối đa 50 sản phẩm"),
  CART_ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ hàng"),
  VARIANT_UNAVAILABLE(HttpStatus.CONFLICT, "Sản phẩm hoặc phiên bản này hiện ngừng kinh doanh"),
  INSUFFICIENT_STOCK(HttpStatus.CONFLICT, "Số lượng vượt quá tồn kho hiện có"),
  PROMOTION_NOT_FOUND(HttpStatus.NOT_FOUND, "Mã giảm giá không tồn tại"),
  PROMOTION_INACTIVE(HttpStatus.UNPROCESSABLE_ENTITY, "Mã giảm giá hiện không còn hiệu lực"),
  PROMOTION_NOT_STARTED(HttpStatus.UNPROCESSABLE_ENTITY, "Mã giảm giá chưa đến thời gian áp dụng"),
  PROMOTION_EXPIRED(HttpStatus.UNPROCESSABLE_ENTITY, "Mã giảm giá đã hết hạn"),
  PROMOTION_USAGE_LIMIT_REACHED(HttpStatus.UNPROCESSABLE_ENTITY, "Mã giảm giá đã hết lượt sử dụng"),
  PROMOTION_MIN_ORDER_NOT_MET(
      HttpStatus.UNPROCESSABLE_ENTITY,
      "Đơn hàng chưa đạt giá trị tối thiểu để áp dụng mã giảm giá"),
  CART_EMPTY_FOR_PROMOTION(
      HttpStatus.UNPROCESSABLE_ENTITY,
      "Giỏ hàng trống, không thể áp dụng mã giảm giá"),
  SAVED_ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong danh sách đã lưu"),

  ;

  private final HttpStatus httpStatus;
  private final String defaultMessage;

  ErrorCode(HttpStatus httpStatus, String defaultMessage) {
    this.httpStatus = httpStatus;
    this.defaultMessage = defaultMessage;
  }

  public HttpStatus httpStatus() {
    return httpStatus;
  }

  public String defaultMessage() {
    return defaultMessage;
  }
}
