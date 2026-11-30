## Liên kết Issue
- Closes #<!-- điền số Issue hoặc dùng Refs #... nếu chỉ giải quyết một phần -->

## Tóm tắt thay đổi
- <!-- Mô tả ngắn gọn phạm vi thay đổi ở Backend / Frontend / CI-CD / Docs -->

## Kiểm thử & Bằng chứng
- [ ] Backend CI (`./mvnw --batch-mode clean verify`)
- [ ] Frontend CI (`npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `node --check server.js`)
- [ ] Full-stack Smoke Test trên `dev` (`CI Gate` + artifact `smoke-evidence-*`)

## Tác động Database (Flyway) & Cấu hình
- Flyway migration mới: Không / Có (`V<next>__...sql`, tương thích ngược với bản cũ)
- Biến môi trường / secret mới: Không / Có (liệt kê tên biến, tuyệt đối không dán giá trị secret)
- Tác động SEO / SSR (title, meta description, canonical, status code): Không / Có

## Kế hoạch Rollback (Đường lùi)
- Nhánh mục tiêu: `dev` (hoặc `main` chỉ từ `dev` đã xanh)
- Hoàn tác code: `git revert -m 1 <merge_commit_sha>` qua PR revert
- Hoàn tác deploy production (nếu cần): chạy `Deploy Production` workflow với `image_tag` bản cũ (`deploy/.env.release.prev`)
- Lưu ý dữ liệu / Flyway (nếu có): <!-- forward-fix hoặc expand-and-contract -->

## Checklist trước khi merge
- [ ] Không commit file nhạy cảm (`.env`, key, dump DB, `smoke-evidence/`)
- [ ] Không sửa hoặc xóa file Flyway migration đã phát hành
- [ ] Mọi tiêu chí nghiệm thu (AC) trong Issue đã được kiểm chứng
