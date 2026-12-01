ALTER TABLE product_variants
  ADD INDEX ix_variants_product_filter (product_id, deleted_at, color, material, stock_qty);

ALTER TABLE reviews
  ADD INDEX ix_reviews_product_status_rating_created (product_id, status, rating, created_at DESC);

INSERT INTO users (public_id, email, password_hash, provider, full_name, gender, role, status, created_at, updated_at)
SELECT '55555555-5555-4555-8555-000000000001', 'reviewer.minhanh@seed.projectsale.local', NULL, 'LOCAL', 'Nguyễn Minh Anh', 'FEMALE', 'USER', 'INACTIVE', '2026-11-10 08:00:00.000000', '2026-11-10 08:00:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'reviewer.minhanh@seed.projectsale.local');

INSERT INTO users (public_id, email, password_hash, provider, full_name, gender, role, status, created_at, updated_at)
SELECT '55555555-5555-4555-8555-000000000002', 'reviewer.quocbao@seed.projectsale.local', NULL, 'LOCAL', 'Trần Quốc Bảo', 'MALE', 'USER', 'INACTIVE', '2026-11-10 08:05:00.000000', '2026-11-10 08:05:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'reviewer.quocbao@seed.projectsale.local');

INSERT INTO users (public_id, email, password_hash, provider, full_name, gender, role, status, created_at, updated_at)
SELECT '55555555-5555-4555-8555-000000000003', 'reviewer.thaovy@seed.projectsale.local', NULL, 'LOCAL', 'Lê Thảo Vy', 'FEMALE', 'USER', 'INACTIVE', '2026-11-10 08:10:00.000000', '2026-11-10 08:10:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'reviewer.thaovy@seed.projectsale.local');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000001', u.id, p.id, NULL, 5, 'Gọng kính rất nhẹ, đeo làm việc cả ngày không đau sống mũi.', 'PUBLISHED', '2026-11-25 09:30:00.000000', '2026-11-25 09:30:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.minhanh@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000001');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000002', u.id, p.id, NULL, 5, 'Chất liệu Acetate bóng đẹp, càng Titanium ôm tai chắc chắn.', 'PUBLISHED', '2026-11-24 14:15:00.000000', '2026-11-24 14:15:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.quocbao@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000002');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000003', u.id, p.id, NULL, 5, 'Phom kính tròn rất hợp mặt vuông, đóng gói chỉn chu.', 'PUBLISHED', '2026-11-23 11:00:00.000000', '2026-11-23 11:00:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.thaovy@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000003');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000004', u.id, p.id, NULL, 5, 'Đệm mũi êm, lắp tròng lọc ánh sáng xanh nhìn rất dễ chịu.', 'PUBLISHED', '2026-11-22 16:45:00.000000', '2026-11-22 16:45:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.minhanh@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000004');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000005', u.id, p.id, NULL, 4, 'Thiết kế tinh tế, màu đen hổ phách bên ngoài đẹp hơn ảnh.', 'PUBLISHED', '2026-11-21 10:20:00.000000', '2026-11-21 10:20:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.quocbao@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000005');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000006', u.id, p.id, NULL, 3, 'Đánh giá đang chờ duyệt nội bộ.', 'PENDING', '2026-11-26 08:00:00.000000', '2026-11-26 08:00:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.thaovy@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000006');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000007', u.id, p.id, NULL, 1, 'Đánh giá đã bị ẩn không hiển thị công khai.', 'HIDDEN', '2026-11-26 08:05:00.000000', '2026-11-26 08:05:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-tron-acetate-titanium'
WHERE u.email = 'reviewer.quocbao@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000007');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000008', u.id, p.id, NULL, 5, 'Gọng vuông Titanium sắc nét, đeo rất sang và nhẹ.', 'PUBLISHED', '2026-11-24 09:00:00.000000', '2026-11-24 09:00:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-vuong-titanium'
WHERE u.email = 'reviewer.quocbao@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000008');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000009', u.id, p.id, NULL, 4, 'Càng kính mảnh chắc chắn, hợp phong cách công sở.', 'PUBLISHED', '2026-11-22 13:30:00.000000', '2026-11-22 13:30:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-vuong-titanium'
WHERE u.email = 'reviewer.thaovy@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000009');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000010', u.id, p.id, NULL, 3, 'Phom kính đẹp nhưng cầu mũi hơi rộng với mặt nhỏ.', 'PUBLISHED', '2026-11-20 17:10:00.000000', '2026-11-20 17:10:00.000000'
FROM users u
JOIN products p ON p.slug = 'gong-kinh-vuong-titanium'
WHERE u.email = 'reviewer.minhanh@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000010');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000011', u.id, p.id, NULL, 5, 'Đi nắng lái xe rất dịu mắt, tròng Polarized chống chói tốt.', 'PUBLISHED', '2026-11-25 15:00:00.000000', '2026-11-25 15:00:00.000000'
FROM users u
JOIN products p ON p.slug = 'kinh-ram-uv400-polarized'
WHERE u.email = 'reviewer.thaovy@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000011');

INSERT INTO reviews (public_id, user_id, product_id, order_id, rating, content, status, created_at, updated_at)
SELECT '44444444-4444-4444-8444-000000000012', u.id, p.id, NULL, 5, 'Kính ôm mặt thoải mái, không bị trượt khi di chuyển ngoài trời.', 'PUBLISHED', '2026-11-23 18:20:00.000000', '2026-11-23 18:20:00.000000'
FROM users u
JOIN products p ON p.slug = 'kinh-ram-uv400-polarized'
WHERE u.email = 'reviewer.minhanh@seed.projectsale.local'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE public_id = '44444444-4444-4444-8444-000000000012');

UPDATE products p
JOIN (
  SELECT r.product_id,
         ROUND(AVG(r.rating), 1) AS avg_rating,
         COUNT(*) AS total_reviews
  FROM reviews r
  WHERE r.status = 'PUBLISHED'
  GROUP BY r.product_id
) stats ON stats.product_id = p.id
SET p.rating_avg = stats.avg_rating,
    p.review_count = stats.total_reviews
WHERE p.slug IN (
  'gong-kinh-tron-acetate-titanium',
  'gong-kinh-vuong-titanium',
  'kinh-ram-uv400-polarized'
);
