---
name: Feature / Task Specification
about: Chuẩn hóa yêu cầu nghiệp vụ, Acceptance Criteria và kế hoạch rollback trước khi triển khai
title: "[Feature] "
labels: []
---

## 1. Bối cảnh & Mục tiêu
- <!-- Ý tưởng gốc / bài toán cần giải quyết -->

## 2. Phạm vi tác động
- `BE_REQUIRED`: true / false
- `FE_REQUIRED`: true / false
- `DB_MIGRATION`: Không / Có (MySQL 8.4 + Flyway `V<next>__*.sql`)
- `SEO_IMPACT`: Không / Có

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] **AC-01:** Khi ... thì ...
- [ ] **AC-02:** Khi ... thì ...

## 4. Contract FE ↔ BE & Ràng buộc bảo mật
- Endpoint / DTO / status code dự kiến:
- Quyền truy cập (Public / USER / ADMIN) & lưu ý bảo mật:

## 5. Ngoài phạm vi (Non-Goals)
- <!-- Các mục chủ động không làm trong task này -->

## 6. Rủi ro & Kế hoạch Rollback (Đường lùi)
- Rủi ro chính:
- Phương án hoàn tác an toàn nếu lỗi trên `dev` hoặc `main`:
