INSERT INTO brands (public_id, name, slug, logo_url, info, meta_title, meta_description, status, created_at, updated_at)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001', 'Atelier Mira', 'atelier-mira', '/landing/panel-shell-800.webp', 'Thương hiệu gọng kính thủ công kết hợp Acetate Nhật Bản và Beta-Titanium siêu nhẹ.', 'Atelier Mira — Gọng kính thủ công cao cấp', 'Khám phá bộ sưu tập gọng kính và tròng kính Atelier Mira chính hãng tại ProjectSale.', 'ACTIVE', '2026-11-01 08:00:00.000000', '2026-11-01 08:00:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE slug = 'atelier-mira');

INSERT INTO brands (public_id, name, slug, logo_url, info, meta_title, meta_description, status, created_at, updated_at)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002', 'Kuro Optics', 'kuro-optics', '/landing/panel-boot-800.webp', 'Thương hiệu kính mắt tối giản phong cách Tokyo với chất liệu Titanium nguyên khối chuẩn xác.', 'Kuro Optics — Kính Titanium tối giản', 'Bộ sưu tập kính gọng Titanium, kính mát Polarized và tròng siêu mỏng Kuro Optics.', 'ACTIVE', '2026-11-01 08:05:00.000000', '2026-11-01 08:05:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE slug = 'kuro-optics');

INSERT INTO brands (public_id, name, slug, logo_url, info, meta_title, meta_description, status, created_at, updated_at)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003', 'Sora Eyewear', 'sora-eyewear', '/landing/panel-lake-800.webp', 'Thiết kế kính thời trang đương đại, bảng màu tinh tế tối ưu cho gương mặt châu Á.', 'Sora Eyewear — Kính mát và gọng thời trang', 'Trải nghiệm các thiết kế kính mắt mèo, kính râm UV400 và kính thời trang từ Sora Eyewear.', 'ACTIVE', '2026-11-01 08:10:00.000000', '2026-11-01 08:10:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE slug = 'sora-eyewear');

INSERT INTO brands (public_id, name, slug, logo_url, info, meta_title, meta_description, status, created_at, updated_at)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-000000000004', 'Veloce Studio', 'veloce-studio', '/landing/panel-ridge-800.webp', 'Chuyên dòng kính thể thao, gọng TR90 siêu nhẹ và tròng đổi màu linh hoạt ngoài trời.', 'Veloce Studio — Kính năng động siêu nhẹ', 'Gọng kính TR90, kính Polarized thể thao và tròng đổi màu Veloce Studio chính hãng.', 'ACTIVE', '2026-11-01 08:15:00.000000', '2026-11-01 08:15:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE slug = 'veloce-studio');

INSERT INTO brands (public_id, name, slug, logo_url, info, meta_title, meta_description, status, created_at, updated_at)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-000000000005', 'Nordic Frame', 'nordic-frame', '/landing/hero-800.webp', 'Cảm hứng Bắc Âu tối giản, đường nét kiến trúc sắc sảo và phụ kiện da thủ công.', 'Nordic Frame — Thiết kế kính chuẩn Bắc Âu', 'Bộ sưu tập gọng kính cổ điển, kính Clubmaster và phụ kiện da từ Nordic Frame.', 'ACTIVE', '2026-11-01 08:20:00.000000', '2026-11-01 08:20:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE slug = 'nordic-frame');

INSERT INTO brands (public_id, name, slug, logo_url, info, meta_title, meta_description, status, created_at, updated_at)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-000000000006', 'Archive Lab', 'archive-lab-hidden', '/landing/statement-800.webp', 'Thương hiệu lưu trữ nội bộ dùng cho kiểm thử phạm vi hiển thị quản trị.', 'Archive Lab — Lưu trữ nội bộ', 'Thương hiệu tạm ẩn phục vụ kiểm thử phân quyền Public và Admin.', 'INACTIVE', '2026-11-01 08:25:00.000000', '2026-11-01 08:25:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE slug = 'archive-lab-hidden');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001', '/0/', 'Gọng kính', 'gong-kinh', '/landing/panel-shell-800.webp', 'Gọng kính chính hãng — ProjectSale', 'Tổng hợp gọng kính tròn, vuông, mắt mèo chất liệu Acetate, Titanium và TR90.', 'ACTIVE', '2026-11-01 09:00:00.000000', '2026-11-01 09:00:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'gong-kinh');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000002', '/0/', 'Kính mát', 'kinh-mat', '/landing/panel-lake-800.webp', 'Kính mát chống tia UV400 — ProjectSale', 'Kính mát phân cực Polarized và kính mát thời trang bảo vệ mắt toàn diện.', 'ACTIVE', '2026-11-01 09:05:00.000000', '2026-11-01 09:05:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'kinh-mat');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000003', '/0/', 'Tròng kính', 'trong-kinh', '/landing/window-forest-800.webp', 'Tròng kính quang học chính hãng — ProjectSale', 'Tròng chống ánh sáng xanh, chiết suất siêu mỏng và tròng đổi màu chính hãng.', 'ACTIVE', '2026-11-01 09:10:00.000000', '2026-11-01 09:10:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'trong-kinh');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000004', '/0/', 'Phụ kiện mắt kính', 'phu-kien-mat-kinh', '/landing/final-800.webp', 'Phụ kiện mắt kính — ProjectSale', 'Hộp đựng kính da thủ công, khăn lau sợi nhỏ và phụ kiện bảo quản kính.', 'ACTIVE', '2026-11-01 09:15:00.000000', '2026-11-01 09:15:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'phu-kien-mat-kinh');

UPDATE categories
SET path = CONCAT('/', id, '/')
WHERE slug IN ('gong-kinh', 'kinh-mat', 'trong-kinh', 'phu-kien-mat-kinh') AND path = '/0/';

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000011', '/0/', 'Gọng kính tròn', 'gong-kinh-tron', '/landing/panel-shell-800.webp', 'Gọng kính tròn — ProjectSale', 'Gọng kính tròn Acetate, Titanium và kim loại thanh mảnh hợp nhiều dáng mặt.', 'ACTIVE', '2026-11-01 09:20:00.000000', '2026-11-01 09:20:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'gong-kinh-tron');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000012', '/0/', 'Gọng kính vuông', 'gong-kinh-vuong', '/landing/panel-boot-800.webp', 'Gọng kính vuông — ProjectSale', 'Gọng kính vuông cân đối, sắc nét cho phong cách công sở và tối giản.', 'ACTIVE', '2026-11-01 09:25:00.000000', '2026-11-01 09:25:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'gong-kinh-vuong');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000013', '/0/', 'Gọng kính mắt mèo', 'gong-kinh-mat-meo', '/landing/panel-lake-800.webp', 'Gọng kính mắt mèo — ProjectSale', 'Gọng kính mắt mèo tôn đường nét gương mặt, nhẹ và bền màu.', 'ACTIVE', '2026-11-01 09:30:00.000000', '2026-11-01 09:30:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'gong-kinh-mat-meo');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000021', '/0/', 'Kính mát Polarized', 'kinh-mat-polarized', '/landing/panel-ridge-800.webp', 'Kính mát Polarized phân cực — ProjectSale', 'Kính mát tròng phân cực chống chói khi lái xe và hoạt động ngoài trời.', 'ACTIVE', '2026-11-01 09:35:00.000000', '2026-11-01 09:35:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'kinh-mat-polarized');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000022', '/0/', 'Kính mát thời trang', 'kinh-mat-thoi-trang', '/landing/hero-800.webp', 'Kính mát thời trang — ProjectSale', 'Kính mát oversize, clubmaster và titanium phiên bản giới hạn chống tia UV400.', 'ACTIVE', '2026-11-01 09:40:00.000000', '2026-11-01 09:40:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'kinh-mat-thoi-trang');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000031', '/0/', 'Tròng chống ánh sáng xanh', 'trong-chong-anh-sang-xanh', '/landing/window-forest-800.webp', 'Tròng kính chống ánh sáng xanh — ProjectSale', 'Tròng lọc ánh sáng xanh bảo vệ mắt khi làm việc với màn hình máy tính.', 'ACTIVE', '2026-11-01 09:45:00.000000', '2026-11-01 09:45:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'trong-chong-anh-sang-xanh');

INSERT INTO categories (public_id, path, name, slug, image_url, meta_title, meta_description, status, created_at, updated_at)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-000000000032', '/0/', 'Tròng đổi màu', 'trong-doi-mau', '/landing/statement-800.webp', 'Tròng kính đổi màu Photochromic — ProjectSale', 'Tròng kính đổi màu nhanh khi ra nắng và trong suốt khi vào nhà.', 'ACTIVE', '2026-11-01 09:50:00.000000', '2026-11-01 09:50:00.000000'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'trong-doi-mau');

UPDATE categories c
JOIN categories p ON p.slug = 'gong-kinh'
SET c.path = CONCAT(p.path, c.id, '/')
WHERE c.slug IN ('gong-kinh-tron', 'gong-kinh-vuong', 'gong-kinh-mat-meo') AND c.path = '/0/';

UPDATE categories c
JOIN categories p ON p.slug = 'kinh-mat'
SET c.path = CONCAT(p.path, c.id, '/')
WHERE c.slug IN ('kinh-mat-polarized', 'kinh-mat-thoi-trang') AND c.path = '/0/';

UPDATE categories c
JOIN categories p ON p.slug = 'trong-kinh'
SET c.path = CONCAT(p.path, c.id, '/')
WHERE c.slug IN ('trong-chong-anh-sang-xanh', 'trong-doi-mau') AND c.path = '/0/';

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000001', c.id, b.id, 'Gọng kính tròn Acetate – Titanium', 'gong-kinh-tron-acetate-titanium', 'Gọng kính tròn kết hợp mặt trước Acetate thủ công và càng Beta-Titanium siêu nhẹ, đệm mũi êm ái đeo thoải mái cả ngày dài.
Phù hợp lắp tròng cận, viễn, loạn hoặc tròng chống ánh sáng xanh.', 1290000.00, '/landing/panel-shell-800.webp', 4.8, 0, 12, 'Gọng kính tròn Acetate – Titanium — ProjectSale', 'Gọng kính tròn Acetate kết hợp càng Titanium siêu nhẹ từ Atelier Mira, bảo hành 12 tháng chính hãng.', '/landing/panel-shell-800.webp', 'UNISEX', FALSE, 'ACTIVE', '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'atelier-mira'
WHERE c.slug = 'gong-kinh-tron'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-tron-acetate-titanium');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000001', p.id, '/landing/panel-shell-800.webp', 'Gọng kính tròn Acetate – Titanium góc chính diện', 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000001');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000002', p.id, '/landing/panel-boot-800.webp', 'Gọng kính tròn Acetate – Titanium góc nghiêng càng kính', 1, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000002');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000003', p.id, '/landing/hero-800.webp', 'Gọng kính tròn Acetate – Titanium chi tiết bản lề', 2, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000003');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000001', p.id, 'PS-SEED-001-BLK-48-AC-FR', 'Đen hổ phách', '48□20', 'Acetate', 'Chỉ gọng', 1290000.00, 12, 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-001-BLK-48-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000001');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000002', p.id, 'PS-SEED-001-BLK-48-AC-BL', 'Đen hổ phách', '48□20', 'Acetate', 'Tròng chống blue-light', 1690000.00, 8, 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-001-BLK-48-AC-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000002');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000003', p.id, 'PS-SEED-001-BLK-50-AC-FR', 'Đen hổ phách', '50□20', 'Acetate', 'Chỉ gọng', 1290000.00, 5, 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-001-BLK-50-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000003');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000004', p.id, 'PS-SEED-001-SMK-48-TI-FR', 'Xám khói', '48□20', 'Titanium', 'Chỉ gọng', 1490000.00, 7, 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-001-SMK-48-TI-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000004');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000005', p.id, 'PS-SEED-001-SMK-50-TI-BL', 'Xám khói', '50□20', 'Titanium', 'Tròng chống blue-light', 1890000.00, 0, 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-001-SMK-50-TI-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000005');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000006', p.id, 'PS-SEED-001-HAV-50-AC-FR', 'Đồi mồi', '50□20', 'Acetate', 'Chỉ gọng', 1350000.00, 10, 0, '2026-11-20 12:00:00.000000', '2026-11-20 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-001-HAV-50-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000006');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt vuông'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt dài'
FROM products p
WHERE p.slug = 'gong-kinh-tron-acetate-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt dài'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000002', c.id, b.id, 'Gọng kính vuông Titanium', 'gong-kinh-vuong-titanium', 'Thiết kế gọng vuông nguyên khối từ Titanium chống ăn mòn, đường cắt tối giản chuẩn mực cho môi trường công sở.
Trọng lượng siêu nhẹ giảm áp lực sống mũi khi sử dụng liên tục.', 1590000.00, '/landing/panel-boot-800.webp', 4.7, 0, 24, 'Gọng kính vuông Titanium — ProjectSale', 'Gọng kính vuông Titanium Kuro Optics chống gỉ siêu nhẹ, bảo hành 24 tháng chính hãng.', '/landing/panel-boot-800.webp', 'MALE', FALSE, 'ACTIVE', '2026-11-19 12:00:00.000000', '2026-11-19 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'kuro-optics'
WHERE c.slug = 'gong-kinh-vuong'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-vuong-titanium');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000004', p.id, '/landing/panel-boot-800.webp', 'Gọng kính vuông Titanium góc chính diện', 0, '2026-11-19 12:00:00.000000', '2026-11-19 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000004');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000005', p.id, '/landing/panel-ridge-800.webp', 'Gọng kính vuông Titanium góc cạnh bên', 1, '2026-11-19 12:00:00.000000', '2026-11-19 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000005');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000007', p.id, 'PS-SEED-002-GUN-52-TI-FR', 'Xám chì', '52□18', 'Titanium', 'Chỉ gọng', 1590000.00, 0, 0, '2026-11-19 12:00:00.000000', '2026-11-19 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-002-GUN-52-TI-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000007');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000008', p.id, 'PS-SEED-002-BLK-54-TI-BL', 'Đen nhám', '54□18', 'Titanium', 'Tròng chống blue-light', 1990000.00, 0, 0, '2026-11-19 12:00:00.000000', '2026-11-19 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-002-BLK-54-TI-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000008');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000003', c.id, b.id, 'Kính râm UV400 Polarized', 'kinh-ram-uv400-polarized', 'Kính râm trang bị tròng phân cực Polarized chuẩn UV400 giúp triệt tiêu ánh sáng chói từ mặt đường và mặt nước.
Khung kính cân bằng trọng lượng tốt cho di chuyển và du lịch.', 1890000.00, '/landing/panel-lake-800.webp', 4.9, 0, 12, 'Kính râm UV400 Polarized — ProjectSale', 'Kính râm phân cực UV400 Polarized Sora Eyewear chống chói tối ưu khi lái xe và đi nắng.', '/landing/panel-lake-800.webp', 'UNISEX', TRUE, 'ACTIVE', '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'sora-eyewear'
WHERE c.slug = 'kinh-mat-polarized'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'kinh-ram-uv400-polarized');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000006', p.id, '/landing/panel-lake-800.webp', 'Kính râm UV400 Polarized góc chính diện', 0, '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000006');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000007', p.id, '/landing/window-forest-800.webp', 'Kính râm UV400 Polarized ngoài trời', 1, '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000007');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000008', p.id, '/landing/panel-ridge-800.webp', 'Kính râm UV400 Polarized chi tiết tròng phân cực', 2, '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000008');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000009', p.id, 'PS-SEED-003-BLK-52-AC', 'Đen bóng', '52□20', 'Acetate', NULL, 1890000.00, 14, 0, '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-003-BLK-52-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000009');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000010', p.id, 'PS-SEED-003-BRN-52-AC', 'Nâu hổ phách', '52□20', 'Acetate', NULL, 1990000.00, 9, 0, '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-003-BRN-52-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000010');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000011', p.id, 'PS-SEED-003-GRN-54-TI', 'Xanh rêu', '54□19', 'Titanium', NULL, 2190000.00, 6, 0, '2026-11-18 12:00:00.000000', '2026-11-18 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-003-GRN-54-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000011');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt vuông'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'kinh-ram-uv400-polarized'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000004', c.id, b.id, 'Gọng kính tròn Beta-Titanium S1', 'gong-kinh-tron-beta-titanium-s1', 'Phiên bản S1 sử dụng Beta-Titanium đàn hồi cao, viền mỏng thanh lịch phù hợp người đeo kính độ cao.', 1850000.00, '/landing/panel-shell-800.webp', 4.7, 0, 18, 'Gọng kính tròn Beta-Titanium S1 — ProjectSale', 'Gọng kính tròn Beta-Titanium S1 Atelier Mira viền mảnh đàn hồi cao, bảo hành 18 tháng.', '/landing/panel-shell-800.webp', 'UNISEX', FALSE, 'ACTIVE', '2026-11-17 12:00:00.000000', '2026-11-17 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'atelier-mira'
WHERE c.slug = 'gong-kinh-tron'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-tron-beta-titanium-s1');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000009', p.id, '/landing/panel-shell-800.webp', 'Gọng kính tròn Beta-Titanium S1 chính diện', 0, '2026-11-17 12:00:00.000000', '2026-11-17 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-beta-titanium-s1'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000009');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000010', p.id, '/landing/statement-800.webp', 'Gọng kính tròn Beta-Titanium S1 góc nghiêng', 1, '2026-11-17 12:00:00.000000', '2026-11-17 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-beta-titanium-s1'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000010');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000012', p.id, 'PS-SEED-004-SLV-47-BT-FR', 'Bạc mờ', '47□21', 'Beta-Titanium', 'Chỉ gọng', 1850000.00, 11, 0, '2026-11-17 12:00:00.000000', '2026-11-17 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-beta-titanium-s1'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-004-SLV-47-BT-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000012');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000013', p.id, 'PS-SEED-004-GLD-49-BT-BL', 'Vàng champagne', '49□21', 'Beta-Titanium', 'Tròng chống blue-light', 2250000.00, 7, 0, '2026-11-17 12:00:00.000000', '2026-11-17 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-beta-titanium-s1'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-004-GLD-49-BT-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000013');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt vuông'
FROM products p
WHERE p.slug = 'gong-kinh-tron-beta-titanium-s1'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái tim'
FROM products p
WHERE p.slug = 'gong-kinh-tron-beta-titanium-s1'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái tim'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000005', c.id, b.id, 'Gọng kính mắt mèo Acetate Nude', 'gong-kinh-mat-meo-acetate-nude', 'Dáng mắt mèo thanh thoát với tông màu nude trong trẻo giúp sáng gương mặt, bản lề 5 chấu chắc chắn.', 1490000.00, '/landing/panel-lake-800.webp', 4.6, 0, 12, 'Gọng kính mắt mèo Acetate Nude — ProjectSale', 'Gọng kính mắt mèo Acetate Nude Sora Eyewear tôn nét thanh tú cho nữ giới.', '/landing/panel-lake-800.webp', 'FEMALE', FALSE, 'ACTIVE', '2026-11-16 12:00:00.000000', '2026-11-16 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'sora-eyewear'
WHERE c.slug = 'gong-kinh-mat-meo'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-mat-meo-acetate-nude');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000011', p.id, '/landing/panel-lake-800.webp', 'Gọng kính mắt mèo Acetate Nude chính diện', 0, '2026-11-16 12:00:00.000000', '2026-11-16 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000011');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000012', p.id, '/landing/final-800.webp', 'Gọng kính mắt mèo Acetate Nude góc nghiêng', 1, '2026-11-16 12:00:00.000000', '2026-11-16 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000012');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000014', p.id, 'PS-SEED-005-NUD-51-AC-FR', 'Be trong', '51□18', 'Acetate', 'Chỉ gọng', 1490000.00, 15, 0, '2026-11-16 12:00:00.000000', '2026-11-16 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-005-NUD-51-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000014');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000015', p.id, 'PS-SEED-005-ROS-51-AC-BL', 'Hồng phấn', '51□18', 'Acetate', 'Tròng chống blue-light', 1890000.00, 9, 0, '2026-11-16 12:00:00.000000', '2026-11-16 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-005-ROS-51-AC-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000015');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt dài'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-acetate-nude'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt dài'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000006', c.id, b.id, 'Gọng kính mắt mèo Havana Classic', 'gong-kinh-mat-meo-havana-classic', 'Họa tiết vân đồi mồi Havana cổ điển được đánh bóng thủ công, nâng tầm phong cách công sở thanh lịch.', 1650000.00, '/landing/statement-800.webp', 4.8, 0, 12, 'Gọng kính mắt mèo Havana Classic — ProjectSale', 'Gọng kính mắt mèo vân đồi mồi Havana Classic từ Atelier Mira sang trọng và bền đẹp.', '/landing/statement-800.webp', 'FEMALE', FALSE, 'ACTIVE', '2026-11-15 12:00:00.000000', '2026-11-15 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'atelier-mira'
WHERE c.slug = 'gong-kinh-mat-meo'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-mat-meo-havana-classic');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000013', p.id, '/landing/statement-800.webp', 'Gọng kính mắt mèo Havana Classic chính diện', 0, '2026-11-15 12:00:00.000000', '2026-11-15 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-havana-classic'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000013');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000014', p.id, '/landing/panel-shell-800.webp', 'Gọng kính mắt mèo Havana Classic chi tiết càng', 1, '2026-11-15 12:00:00.000000', '2026-11-15 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-havana-classic'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000014');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000016', p.id, 'PS-SEED-006-HAV-52-AC-FR', 'Đồi mồi ấm', '52□17', 'Acetate', 'Chỉ gọng', 1650000.00, 10, 0, '2026-11-15 12:00:00.000000', '2026-11-15 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-havana-classic'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-006-HAV-52-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000016');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000017', p.id, 'PS-SEED-006-BLK-52-AC-BL', 'Đen tuyền', '52□17', 'Acetate', 'Tròng chống blue-light', 2050000.00, 6, 0, '2026-11-15 12:00:00.000000', '2026-11-15 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-havana-classic'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-006-BLK-52-AC-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000017');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-havana-classic'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt vuông'
FROM products p
WHERE p.slug = 'gong-kinh-mat-meo-havana-classic'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000007', c.id, b.id, 'Gọng kính vuông Ultralight TR90', 'gong-kinh-vuong-ultralight-tr90', 'Chất liệu nhựa dẻo sinh học TR90 siêu nhẹ chỉ 12g, chịu uốn tốt cho sinh viên và nhân viên văn phòng.', 790000.00, '/landing/panel-ridge-800.webp', 4.5, 0, 12, 'Gọng kính vuông Ultralight TR90 — ProjectSale', 'Gọng kính vuông TR90 siêu nhẹ Veloce Studio bền dẻo, giá tốt, đeo êm cả ngày.', '/landing/panel-ridge-800.webp', 'UNISEX', FALSE, 'ACTIVE', '2026-11-14 12:00:00.000000', '2026-11-14 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'veloce-studio'
WHERE c.slug = 'gong-kinh-vuong'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-vuong-ultralight-tr90');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000015', p.id, '/landing/panel-ridge-800.webp', 'Gọng kính vuông Ultralight TR90 chính diện', 0, '2026-11-14 12:00:00.000000', '2026-11-14 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-ultralight-tr90'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000015');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000016', p.id, '/landing/panel-boot-800.webp', 'Gọng kính vuông Ultralight TR90 góc nghiêng', 1, '2026-11-14 12:00:00.000000', '2026-11-14 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-ultralight-tr90'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000016');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000018', p.id, 'PS-SEED-007-BLK-52-TR-FR', 'Đen nhám', '52□17', 'TR90', 'Chỉ gọng', 790000.00, 25, 0, '2026-11-14 12:00:00.000000', '2026-11-14 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-ultralight-tr90'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-007-BLK-52-TR-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000018');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000019', p.id, 'PS-SEED-007-NVY-52-TR-BL', 'Xanh navy', '52□17', 'TR90', 'Tròng chống blue-light', 1190000.00, 18, 0, '2026-11-14 12:00:00.000000', '2026-11-14 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-ultralight-tr90'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-007-NVY-52-TR-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000019');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-ultralight-tr90'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-ultralight-tr90'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000008', c.id, b.id, 'Gọng kính vuông Acetate dày bản', 'gong-kinh-vuong-acetate-day-ban', 'Gọng Acetate bản dày cá tính với lõi thép gia cường bên trong càng kính, mang đậm tinh thần kiến trúc Bắc Âu.', 2190000.00, '/landing/hero-800.webp', 4.7, 0, 18, 'Gọng kính vuông Acetate dày bản — ProjectSale', 'Gọng kính vuông Acetate bản dày Nordic Frame nam tính, lõi thép bền bỉ.', '/landing/hero-800.webp', 'MALE', FALSE, 'ACTIVE', '2026-11-13 12:00:00.000000', '2026-11-13 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'nordic-frame'
WHERE c.slug = 'gong-kinh-vuong'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-vuong-acetate-day-ban');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000017', p.id, '/landing/hero-800.webp', 'Gọng kính vuông Acetate dày bản chính diện', 0, '2026-11-13 12:00:00.000000', '2026-11-13 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-acetate-day-ban'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000017');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000018', p.id, '/landing/statement-800.webp', 'Gọng kính vuông Acetate dày bản góc bên', 1, '2026-11-13 12:00:00.000000', '2026-11-13 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-acetate-day-ban'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000018');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000020', p.id, 'PS-SEED-008-BLK-53-AC-FR', 'Đen bóng', '53□19', 'Acetate', 'Chỉ gọng', 2190000.00, 9, 0, '2026-11-13 12:00:00.000000', '2026-11-13 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-acetate-day-ban'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-008-BLK-53-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000020');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000021', p.id, 'PS-SEED-008-BRN-53-AC-FR', 'Nâu espresso', '53□19', 'Acetate', 'Chỉ gọng', 2290000.00, 6, 0, '2026-11-13 12:00:00.000000', '2026-11-13 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-acetate-day-ban'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-008-BRN-53-AC-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000021');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-acetate-day-ban'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt dài'
FROM products p
WHERE p.slug = 'gong-kinh-vuong-acetate-day-ban'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt dài'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000009', c.id, b.id, 'Gọng kính tròn kim loại Vintage', 'gong-kinh-tron-kim-loai-vintage', 'Khung hợp kim mảnh phong cách cổ điển, cầu mũi chạm khắc tinh tế cùng ve mũi silicon chống trượt.', 1150000.00, '/landing/final-800.webp', 4.5, 0, 12, 'Gọng kính tròn kim loại Vintage — ProjectSale', 'Gọng kính tròn kim loại mảnh cổ điển Nordic Frame phù hợp nam và nữ.', '/landing/final-800.webp', 'UNISEX', FALSE, 'ACTIVE', '2026-11-12 12:00:00.000000', '2026-11-12 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'nordic-frame'
WHERE c.slug = 'gong-kinh-tron'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'gong-kinh-tron-kim-loai-vintage');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000019', p.id, '/landing/final-800.webp', 'Gọng kính tròn kim loại Vintage chính diện', 0, '2026-11-12 12:00:00.000000', '2026-11-12 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000019');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000020', p.id, '/landing/hero-800.webp', 'Gọng kính tròn kim loại Vintage góc nghiêng', 1, '2026-11-12 12:00:00.000000', '2026-11-12 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000020');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000022', p.id, 'PS-SEED-009-BRZ-48-MT-FR', 'Đồng cổ', '48□20', 'Hợp kim', 'Chỉ gọng', 1150000.00, 16, 0, '2026-11-12 12:00:00.000000', '2026-11-12 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-009-BRZ-48-MT-FR' OR pv.public_id = '33333333-3333-4333-8333-000000000022');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000023', p.id, 'PS-SEED-009-SLV-50-MT-BL', 'Bạc sáng', '50□20', 'Hợp kim', 'Tròng chống blue-light', 1550000.00, 10, 0, '2026-11-12 12:00:00.000000', '2026-11-12 12:00:00.000000'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-009-SLV-50-MT-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000023');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt vuông'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt trái tim'
FROM products p
WHERE p.slug = 'gong-kinh-tron-kim-loai-vintage'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt trái tim'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000010', c.id, b.id, 'Kính mát Polarized phi công Titanium', 'kinh-mat-polarized-phi-cong-titanium', 'Dáng Aviator kinh điển chế tác từ Titanium Nhật Bản kết hợp tròng phân cực chống phản quang mặt trong.', 3290000.00, '/landing/panel-boot-800.webp', 4.9, 0, 24, 'Kính mát Polarized phi công Titanium — ProjectSale', 'Kính mát phi công Titanium Kuro Optics tròng Polarized chống chói chuyên dụng lái xe.', '/landing/panel-boot-800.webp', 'MALE', TRUE, 'ACTIVE', '2026-11-11 12:00:00.000000', '2026-11-11 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'kuro-optics'
WHERE c.slug = 'kinh-mat-polarized'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'kinh-mat-polarized-phi-cong-titanium');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000021', p.id, '/landing/panel-boot-800.webp', 'Kính mát Polarized phi công Titanium chính diện', 0, '2026-11-11 12:00:00.000000', '2026-11-11 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000021');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000022', p.id, '/landing/window-forest-800.webp', 'Kính mát Polarized phi công Titanium góc nghiêng', 1, '2026-11-11 12:00:00.000000', '2026-11-11 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000022');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000024', p.id, 'PS-SEED-010-GUN-58-TI', 'Xám titan', '58□15', 'Titanium', NULL, 3290000.00, 8, 0, '2026-11-11 12:00:00.000000', '2026-11-11 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-010-GUN-58-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000024');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000025', p.id, 'PS-SEED-010-GLD-58-TI', 'Vàng mờ', '58□15', 'Titanium', NULL, 3390000.00, 5, 0, '2026-11-11 12:00:00.000000', '2026-11-11 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-010-GLD-58-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000025');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt vuông'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt trái tim'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-phi-cong-titanium'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt trái tim'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000011', c.id, b.id, 'Kính mát Polarized Sport Wrap', 'kinh-mat-polarized-sport-wrap', 'Kính thể thao ôm sát gương mặt chống gió bụi và tia cực tím, đệm cao su bám chắc khi chạy bộ hoặc đạp xe.', 2490000.00, '/landing/panel-ridge-800.webp', 4.6, 0, 12, 'Kính mát Polarized Sport Wrap — ProjectSale', 'Kính mát thể thao phân cực Veloce Studio ôm sát chống chói cho hoạt động ngoài trời.', '/landing/panel-ridge-800.webp', 'UNISEX', TRUE, 'ACTIVE', '2026-11-10 12:00:00.000000', '2026-11-10 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'veloce-studio'
WHERE c.slug = 'kinh-mat-polarized'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'kinh-mat-polarized-sport-wrap');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000023', p.id, '/landing/panel-ridge-800.webp', 'Kính mát Polarized Sport Wrap chính diện', 0, '2026-11-10 12:00:00.000000', '2026-11-10 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-sport-wrap'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000023');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000024', p.id, '/landing/panel-lake-800.webp', 'Kính mát Polarized Sport Wrap ngoài trời', 1, '2026-11-10 12:00:00.000000', '2026-11-10 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-sport-wrap'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000024');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000026', p.id, 'PS-SEED-011-BLK-62-TR', 'Đen carbon', '62□16', 'TR90', NULL, 2490000.00, 12, 0, '2026-11-10 12:00:00.000000', '2026-11-10 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-sport-wrap'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-011-BLK-62-TR' OR pv.public_id = '33333333-3333-4333-8333-000000000026');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000027', p.id, 'PS-SEED-011-BLU-62-TR', 'Xanh băng', '62□16', 'TR90', NULL, 2590000.00, 7, 0, '2026-11-10 12:00:00.000000', '2026-11-10 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-sport-wrap'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-011-BLU-62-TR' OR pv.public_id = '33333333-3333-4333-8333-000000000027');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt dài'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-sport-wrap'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt dài'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'kinh-mat-polarized-sport-wrap'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000012', c.id, b.id, 'Kính mát thời trang Oversize Amber', 'kinh-mat-thoi-trang-oversize-amber', 'Form kính oversize che phủ rộng vùng mắt cùng tròng chuyển sắc hổ phách thời thượng chuẩn chống nắng UV400.', 2790000.00, '/landing/panel-lake-800.webp', 4.7, 0, 12, 'Kính mát thời trang Oversize Amber — ProjectSale', 'Kính mát nữ dáng Oversize Amber từ Sora Eyewear chống tia UV400 và che nắng tối ưu.', '/landing/panel-lake-800.webp', 'FEMALE', TRUE, 'ACTIVE', '2026-11-09 12:00:00.000000', '2026-11-09 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'sora-eyewear'
WHERE c.slug = 'kinh-mat-thoi-trang'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'kinh-mat-thoi-trang-oversize-amber');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000025', p.id, '/landing/panel-lake-800.webp', 'Kính mát thời trang Oversize Amber chính diện', 0, '2026-11-09 12:00:00.000000', '2026-11-09 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000025');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000026', p.id, '/landing/statement-800.webp', 'Kính mát thời trang Oversize Amber góc nghiêng', 1, '2026-11-09 12:00:00.000000', '2026-11-09 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000026');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000028', p.id, 'PS-SEED-012-AMB-56-AC', 'Hổ phách', '56□18', 'Acetate', NULL, 2790000.00, 11, 0, '2026-11-09 12:00:00.000000', '2026-11-09 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-012-AMB-56-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000028');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000029', p.id, 'PS-SEED-012-BLK-56-AC', 'Đen khói', '56□18', 'Acetate', NULL, 2790000.00, 8, 0, '2026-11-09 12:00:00.000000', '2026-11-09 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-012-BLK-56-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000029');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt vuông'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt dài'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt dài'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-oversize-amber'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000013', c.id, b.id, 'Kính mát thời trang Clubmaster Noir', 'kinh-mat-thoi-trang-clubmaster-noir', 'Thiết kế nửa gọng Browline kết hợp Acetate đen mờ và viền kim loại mảnh sang trọng, tròng thủy tinh sắc nét.', 3690000.00, '/landing/hero-800.webp', 4.8, 0, 18, 'Kính mát thời trang Clubmaster Noir — ProjectSale', 'Kính mát nửa gọng Clubmaster Noir Nordic Frame sang trọng, chống UV400.', '/landing/hero-800.webp', 'UNISEX', TRUE, 'ACTIVE', '2026-11-08 12:00:00.000000', '2026-11-08 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'nordic-frame'
WHERE c.slug = 'kinh-mat-thoi-trang'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'kinh-mat-thoi-trang-clubmaster-noir');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000027', p.id, '/landing/hero-800.webp', 'Kính mát Clubmaster Noir chính diện', 0, '2026-11-08 12:00:00.000000', '2026-11-08 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000027');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000028', p.id, '/landing/panel-shell-800.webp', 'Kính mát Clubmaster Noir góc cạnh', 1, '2026-11-08 12:00:00.000000', '2026-11-08 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000028');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000030', p.id, 'PS-SEED-013-BLK-51-AC', 'Đen viền bạc', '51□21', 'Acetate', NULL, 3690000.00, 6, 0, '2026-11-08 12:00:00.000000', '2026-11-08 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-013-BLK-51-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000030');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000031', p.id, 'PS-SEED-013-HAV-51-AC', 'Đồi mồi viền vàng', '51□21', 'Acetate', NULL, 3890000.00, 4, 0, '2026-11-08 12:00:00.000000', '2026-11-08 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-013-HAV-51-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000031');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt trái xoan'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 2, 'Mặt trái tim'
FROM products p
WHERE p.slug = 'kinh-mat-thoi-trang-clubmaster-noir'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 2 OR ft.face_tag = 'Mặt trái tim'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000014', c.id, b.id, 'Kính mát Titanium Limited Edition', 'kinh-mat-titanium-limited-edition', 'Phiên bản giới hạn hoàn thiện bằng Titanium mạ ion chống trầy, tròng chống lóa đa lớp cao cấp kèm hộp da riêng.', 4890000.00, '/landing/window-forest-800.webp', 4.9, 0, 36, 'Kính mát Titanium Limited Edition — ProjectSale', 'Kính mát Titanium phiên bản giới hạn Kuro Optics bảo hành 36 tháng chính hãng.', '/landing/window-forest-800.webp', 'MALE', TRUE, 'ACTIVE', '2026-11-07 12:00:00.000000', '2026-11-07 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'kuro-optics'
WHERE c.slug = 'kinh-mat-thoi-trang'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'kinh-mat-titanium-limited-edition');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000029', p.id, '/landing/window-forest-800.webp', 'Kính mát Titanium Limited Edition chính diện', 0, '2026-11-07 12:00:00.000000', '2026-11-07 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-titanium-limited-edition'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000029');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000030', p.id, '/landing/panel-boot-800.webp', 'Kính mát Titanium Limited Edition chi tiết gọng', 1, '2026-11-07 12:00:00.000000', '2026-11-07 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-titanium-limited-edition'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000030');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000032', p.id, 'PS-SEED-014-OBS-54-TI', 'Đen Obsidian', '54□18', 'Titanium', NULL, 4890000.00, 4, 0, '2026-11-07 12:00:00.000000', '2026-11-07 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-titanium-limited-edition'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-014-OBS-54-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000032');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000033', p.id, 'PS-SEED-014-SLV-54-TI', 'Bạc bạch kim', '54□18', 'Titanium', NULL, 4890000.00, 3, 0, '2026-11-07 12:00:00.000000', '2026-11-07 12:00:00.000000'
FROM products p
WHERE p.slug = 'kinh-mat-titanium-limited-edition'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-014-SLV-54-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000033');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'kinh-mat-titanium-limited-edition'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt vuông'
FROM products p
WHERE p.slug = 'kinh-mat-titanium-limited-edition'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000015', c.id, b.id, 'Tròng chống ánh sáng xanh 1.60 UV', 'trong-chong-anh-sang-xanh-160-uv', 'Tròng kính chiết suất 1.60 mỏng nhẹ hơn 20% so với tròng tiêu chuẩn, phủ lớp lọc ánh sáng xanh và chống bám nước.', 890000.00, '/landing/window-forest-800.webp', 4.6, 0, 12, 'Tròng chống ánh sáng xanh 1.60 UV — ProjectSale', 'Tròng kính chiết suất 1.60 lọc ánh sáng xanh chống tia UV chính hãng Atelier Mira.', '/landing/window-forest-800.webp', 'UNISEX', TRUE, 'ACTIVE', '2026-11-06 12:00:00.000000', '2026-11-06 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'atelier-mira'
WHERE c.slug = 'trong-chong-anh-sang-xanh'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'trong-chong-anh-sang-xanh-160-uv');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000031', p.id, '/landing/window-forest-800.webp', 'Tròng chống ánh sáng xanh 1.60 UV', 0, '2026-11-06 12:00:00.000000', '2026-11-06 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-160-uv'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000031');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000032', p.id, '/landing/final-800.webp', 'Lớp phủ chống phản quang tròng 1.60 UV', 1, '2026-11-06 12:00:00.000000', '2026-11-06 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-160-uv'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000032');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000034', p.id, 'PS-SEED-015-CLR-160-BL', 'Trong suốt', 'Chiết suất 1.60', 'Nhựa quang học', 'Lọc ánh sáng xanh', 890000.00, 30, 0, '2026-11-06 12:00:00.000000', '2026-11-06 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-160-uv'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-015-CLR-160-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000034');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000035', p.id, 'PS-SEED-015-CLR-160-AR', 'Trong suốt', 'Chiết suất 1.60', 'Nhựa quang học', 'Phủ chống chói nâng cao', 1090000.00, 20, 0, '2026-11-06 12:00:00.000000', '2026-11-06 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-160-uv'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-015-CLR-160-AR' OR pv.public_id = '33333333-3333-4333-8333-000000000035');

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000016', c.id, b.id, 'Tròng chống ánh sáng xanh 1.67 siêu mỏng', 'trong-chong-anh-sang-xanh-167-sieu-mong', 'Tròng chiết suất cao 1.67 thiết kế phi cầu giảm hiện tượng thu nhỏ mắt cho người cận độ cao, hạn chế mỏi mắt trước màn hình.', 1690000.00, '/landing/statement-800.webp', 4.8, 0, 18, 'Tròng chống ánh sáng xanh 1.67 siêu mỏng — ProjectSale', 'Tròng kính chiết suất 1.67 siêu mỏng Kuro Optics lọc ánh sáng xanh cho độ cận cao.', '/landing/statement-800.webp', 'UNISEX', TRUE, 'ACTIVE', '2026-11-05 12:00:00.000000', '2026-11-05 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'kuro-optics'
WHERE c.slug = 'trong-chong-anh-sang-xanh'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'trong-chong-anh-sang-xanh-167-sieu-mong');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000033', p.id, '/landing/statement-800.webp', 'Tròng chống ánh sáng xanh 1.67 siêu mỏng', 0, '2026-11-05 12:00:00.000000', '2026-11-05 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-167-sieu-mong'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000033');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000034', p.id, '/landing/window-forest-800.webp', 'So sánh độ mỏng tròng 1.67 phi cầu', 1, '2026-11-05 12:00:00.000000', '2026-11-05 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-167-sieu-mong'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000034');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000036', p.id, 'PS-SEED-016-CLR-167-BL', 'Trong suốt', 'Chiết suất 1.67', 'Nhựa quang học', 'Lọc ánh sáng xanh', 1690000.00, 18, 0, '2026-11-05 12:00:00.000000', '2026-11-05 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-167-sieu-mong'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-016-CLR-167-BL' OR pv.public_id = '33333333-3333-4333-8333-000000000036');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000037', p.id, 'PS-SEED-016-CLR-167-UV', 'Trong suốt', 'Chiết suất 1.67', 'Nhựa quang học', 'Chống UV420 + Blue-Cut', 1990000.00, 12, 0, '2026-11-05 12:00:00.000000', '2026-11-05 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-chong-anh-sang-xanh-167-sieu-mong'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-016-CLR-167-UV' OR pv.public_id = '33333333-3333-4333-8333-000000000037');

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000017', c.id, b.id, 'Tròng đổi màu Photochromic Grey', 'trong-doi-mau-photochromic-grey', 'Công nghệ đổi màu thông minh tự động chuyển xám khói sau 15 giây khi ra nắng và trả về trong suốt khi vào phòng.', 1990000.00, '/landing/panel-ridge-800.webp', 4.7, 0, 18, 'Tròng đổi màu Photochromic Grey — ProjectSale', 'Tròng kính đổi màu xám khói Photochromic Grey Veloce Studio linh hoạt trong nhà và ngoài trời.', '/landing/panel-ridge-800.webp', 'UNISEX', TRUE, 'ACTIVE', '2026-11-04 12:00:00.000000', '2026-11-04 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'veloce-studio'
WHERE c.slug = 'trong-doi-mau'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'trong-doi-mau-photochromic-grey');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000035', p.id, '/landing/panel-ridge-800.webp', 'Tròng đổi màu Photochromic Grey ngoài nắng', 0, '2026-11-04 12:00:00.000000', '2026-11-04 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-doi-mau-photochromic-grey'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000035');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000036', p.id, '/landing/window-forest-800.webp', 'Tròng đổi màu Photochromic Grey trong nhà', 1, '2026-11-04 12:00:00.000000', '2026-11-04 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-doi-mau-photochromic-grey'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000036');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000038', p.id, 'PS-SEED-017-GRY-160-PH', 'Xám khói', 'Chiết suất 1.60', 'Nhựa quang học', 'Đổi màu xám khói', 1990000.00, 15, 0, '2026-11-04 12:00:00.000000', '2026-11-04 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-doi-mau-photochromic-grey'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-017-GRY-160-PH' OR pv.public_id = '33333333-3333-4333-8333-000000000038');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000039', p.id, 'PS-SEED-017-BRN-167-PH', 'Nâu trà', 'Chiết suất 1.67', 'Nhựa quang học', 'Đổi màu nâu trà', 2590000.00, 9, 0, '2026-11-04 12:00:00.000000', '2026-11-04 12:00:00.000000'
FROM products p
WHERE p.slug = 'trong-doi-mau-photochromic-grey'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-017-BRN-167-PH' OR pv.public_id = '33333333-3333-4333-8333-000000000039');

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000018', c.id, b.id, 'Hộp đựng kính da thủ công kèm khăn', 'hop-dung-kinh-da-thu-cong-kem-khan', 'Hộp đựng kính bọc da tổng hợp cao cấp lót nhung mềm chống trầy tròng, đi kèm khăn lau microfiber dệt mịn.', 290000.00, '/landing/final-800.webp', 4.6, 0, 6, 'Hộp đựng kính da thủ công kèm khăn — ProjectSale', 'Hộp đựng kính da thủ công lót nhung chống sốc kèm khăn lau microfiber Nordic Frame.', '/landing/final-800.webp', 'UNISEX', FALSE, 'ACTIVE', '2026-11-03 12:00:00.000000', '2026-11-03 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'nordic-frame'
WHERE c.slug = 'phu-kien-mat-kinh'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'hop-dung-kinh-da-thu-cong-kem-khan');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000037', p.id, '/landing/final-800.webp', 'Hộp đựng kính da thủ công kèm khăn', 0, '2026-11-03 12:00:00.000000', '2026-11-03 12:00:00.000000'
FROM products p
WHERE p.slug = 'hop-dung-kinh-da-thu-cong-kem-khan'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000037');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000038', p.id, '/landing/panel-shell-800.webp', 'Chi tiết lót nhung bên trong hộp kính', 1, '2026-11-03 12:00:00.000000', '2026-11-03 12:00:00.000000'
FROM products p
WHERE p.slug = 'hop-dung-kinh-da-thu-cong-kem-khan'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000038');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000040', p.id, 'PS-SEED-018-BRN-STD', 'Nâu cognac', 'Tiêu chuẩn', 'Da tổng hợp', NULL, 290000.00, 40, 0, '2026-11-03 12:00:00.000000', '2026-11-03 12:00:00.000000'
FROM products p
WHERE p.slug = 'hop-dung-kinh-da-thu-cong-kem-khan'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-018-BRN-STD' OR pv.public_id = '33333333-3333-4333-8333-000000000040');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000041', p.id, 'PS-SEED-018-BLK-STD', 'Đen nhám', 'Tiêu chuẩn', 'Da tổng hợp', NULL, 290000.00, 35, 0, '2026-11-03 12:00:00.000000', '2026-11-03 12:00:00.000000'
FROM products p
WHERE p.slug = 'hop-dung-kinh-da-thu-cong-kem-khan'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-018-BLK-STD' OR pv.public_id = '33333333-3333-4333-8333-000000000041');

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000019', c.id, b.id, 'Sản phẩm nháp nội bộ 01', 'san-pham-nhap-noi-bo-01', 'Mẫu sản phẩm ở trạng thái INACTIVE phục vụ kiểm thử phân quyền hiển thị giữa Admin và Public.', 1350000.00, '/landing/panel-shell-800.webp', 0.0, 0, 12, 'Sản phẩm nháp nội bộ 01 — ProjectSale', 'Sản phẩm tạm ẩn nội bộ không hiển thị công khai trên Storefront.', '/landing/panel-shell-800.webp', 'UNISEX', FALSE, 'INACTIVE', '2026-11-02 12:00:00.000000', '2026-11-02 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'atelier-mira'
WHERE c.slug = 'gong-kinh-tron'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'san-pham-nhap-noi-bo-01');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000039', p.id, '/landing/panel-shell-800.webp', 'Sản phẩm nháp nội bộ 01 ảnh 1', 0, '2026-11-02 12:00:00.000000', '2026-11-02 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-nhap-noi-bo-01'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000039');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000040', p.id, '/landing/statement-800.webp', 'Sản phẩm nháp nội bộ 01 ảnh 2', 1, '2026-11-02 12:00:00.000000', '2026-11-02 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-nhap-noi-bo-01'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000040');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000042', p.id, 'PS-SEED-019-DRF-48-AC', 'Đen mờ', '48□20', 'Acetate', 'Chỉ gọng', 1350000.00, 10, 0, '2026-11-02 12:00:00.000000', '2026-11-02 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-nhap-noi-bo-01'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-019-DRF-48-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000042');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000043', p.id, 'PS-SEED-019-DRF-50-AC', 'Nâu đậm', '50□20', 'Acetate', 'Chỉ gọng', 1450000.00, 5, 0, '2026-11-02 12:00:00.000000', '2026-11-02 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-nhap-noi-bo-01'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-019-DRF-50-AC' OR pv.public_id = '33333333-3333-4333-8333-000000000043');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt tròn'
FROM products p
WHERE p.slug = 'san-pham-nhap-noi-bo-01'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt tròn'));

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 1, 'Mặt vuông'
FROM products p
WHERE p.slug = 'san-pham-nhap-noi-bo-01'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 1 OR ft.face_tag = 'Mặt vuông'));

INSERT INTO products (public_id, category_id, brand_id, name, slug, description, min_price, thumbnail_url, rating_avg, review_count, warranty_months, meta_title, meta_description, og_image, gender, has_lens, status, created_at, updated_at)
SELECT '11111111-1111-4111-8111-000000000020', c.id, b.id, 'Sản phẩm tạm ẩn 02', 'san-pham-tam-an-02', 'Mẫu kính mát ở trạng thái INACTIVE dùng kiểm chứng bộ lọc trạng thái trong trang quản trị.', 2150000.00, '/landing/panel-boot-800.webp', 0.0, 0, 12, 'Sản phẩm tạm ẩn 02 — ProjectSale', 'Sản phẩm tạm ẩn nội bộ dùng cho kiểm thử phân quyền quản trị.', '/landing/panel-boot-800.webp', 'UNISEX', TRUE, 'INACTIVE', '2026-11-01 12:00:00.000000', '2026-11-01 12:00:00.000000'
FROM categories c
JOIN brands b ON b.slug = 'kuro-optics'
WHERE c.slug = 'kinh-mat-polarized'
  AND NOT EXISTS (SELECT 1 FROM products WHERE slug = 'san-pham-tam-an-02');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000041', p.id, '/landing/panel-boot-800.webp', 'Sản phẩm tạm ẩn 02 ảnh 1', 0, '2026-11-01 12:00:00.000000', '2026-11-01 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-tam-an-02'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000041');

INSERT INTO product_images (public_id, product_id, url, alt, sort_order, created_at, updated_at)
SELECT '22222222-2222-4222-8222-000000000042', p.id, '/landing/panel-lake-800.webp', 'Sản phẩm tạm ẩn 02 ảnh 2', 1, '2026-11-01 12:00:00.000000', '2026-11-01 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-tam-an-02'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.public_id = '22222222-2222-4222-8222-000000000042');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000044', p.id, 'PS-SEED-020-HID-54-TI', 'Xám titan', '54□18', 'Titanium', NULL, 2150000.00, 8, 0, '2026-11-01 12:00:00.000000', '2026-11-01 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-tam-an-02'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-020-HID-54-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000044');

INSERT INTO product_variants (public_id, product_id, sku, color, size, material, lens_option, price, stock_qty, version, created_at, updated_at)
SELECT '33333333-3333-4333-8333-000000000045', p.id, 'PS-SEED-020-HID-56-TI', 'Đen mờ', '56□18', 'Titanium', NULL, 2250000.00, 4, 0, '2026-11-01 12:00:00.000000', '2026-11-01 12:00:00.000000'
FROM products p
WHERE p.slug = 'san-pham-tam-an-02'
  AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.sku = 'PS-SEED-020-HID-56-TI' OR pv.public_id = '33333333-3333-4333-8333-000000000045');

INSERT INTO product_face_tags (product_id, tag_order, face_tag)
SELECT p.id, 0, 'Mặt trái xoan'
FROM products p
WHERE p.slug = 'san-pham-tam-an-02'
  AND NOT EXISTS (SELECT 1 FROM product_face_tags ft WHERE ft.product_id = p.id AND (ft.tag_order = 0 OR ft.face_tag = 'Mặt trái xoan'));
