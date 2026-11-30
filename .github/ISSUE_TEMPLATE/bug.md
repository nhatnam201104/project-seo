---
name: Bug Report / Incident
about: Báo lỗi chức năng, hồi quy CI/CD hoặc sự cố cần sửa và xác minh
title: "[Bug] "
labels: ["bug"]
---

## 1. Mô tả lỗi
- <!-- Hiện tượng thực tế so với hành vi mong đợi -->

## 2. Bước tái hiện & Bằng chứng
- Nhánh / commit SHA:
- Đường dẫn / API / lệnh gặp lỗi:
- Log / HTTP status / link workflow run hoặc artifact `smoke-evidence-*`:

## 3. Phạm vi ảnh hưởng
- `BE_REQUIRED`: true / false
- `FE_REQUIRED`: true / false
- Mức độ: Blocker / High / Medium / Low

## 4. Tiêu chí nghiệm thu sau khi sửa (Acceptance Criteria)
- [ ] **AC-01:** Lỗi được khắc phục theo bước tái hiện trên
- [ ] **AC-02:** Có test tự động ngăn hồi quy và `CI Gate` xanh trên `dev`
