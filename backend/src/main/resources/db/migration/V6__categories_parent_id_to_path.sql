-- Đổi mô hình cây danh mục từ adjacency list (parent_id) sang materialized path.
-- path có dạng "/1/5/12/": gồm id nội bộ của chính danh mục và toàn bộ tổ tiên (gốc -> chính nó).
-- Giới hạn 3 cấp: danh mục gốc, con, cháu. Ràng buộc ck_categories_path_depth chặn path có hơn 3 cấp
-- (mỗi cấp là một dấu "/" đứng sau id, nên path 3 cấp có tối đa 4 dấu "/").
--
-- Rollback (chạy thủ công nếu cần quay lại parent_id):
--   ALTER TABLE categories DROP CHECK ck_categories_path_depth;
--   ALTER TABLE categories ADD COLUMN parent_id BIGINT NULL AFTER public_id;
--   UPDATE categories c SET c.parent_id = CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(c.path, '/', -3), '/', 1) AS UNSIGNED)
--     WHERE LENGTH(c.path) - LENGTH(REPLACE(c.path, '/', '')) > 2;
--   ALTER TABLE categories ADD CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE RESTRICT;
--   ALTER TABLE categories ADD KEY ix_categories_parent (parent_id);
--   ALTER TABLE categories DROP KEY ix_categories_path, DROP COLUMN path;

ALTER TABLE categories
  ADD COLUMN path VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER public_id;

-- Dựng path cho mọi danh mục đi được tới gốc. Dòng nằm trong vòng lặp hoặc có cha không tồn tại
-- sẽ còn path NULL và bước MODIFY NOT NULL bên dưới sẽ làm migration thất bại (fail-fast).
-- Lưu ý: DDL của MySQL không rollback được, nên nếu lỗi thì cột path đã được thêm; cần sửa dữ liệu
-- rồi DROP COLUMN path trước khi chạy lại migration.
WITH RECURSIVE category_tree (id, path) AS (
  SELECT id, CONCAT('/', id, '/')
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, CONCAT(t.path, c.id, '/')
  FROM categories c
  JOIN category_tree t ON c.parent_id = t.id
)
UPDATE categories c
JOIN category_tree t ON t.id = c.id
SET c.path = t.path;

-- Dữ liệu cũ có quá 3 cấp sẽ làm bước ADD CONSTRAINT bên dưới thất bại (fail-fast).
ALTER TABLE categories
  MODIFY COLUMN path VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  ADD CONSTRAINT ck_categories_path_depth CHECK (LENGTH(path) - LENGTH(REPLACE(path, '/', '')) <= 4);

ALTER TABLE categories
  DROP FOREIGN KEY fk_categories_parent;

ALTER TABLE categories
  DROP KEY ix_categories_parent;

ALTER TABLE categories
  DROP COLUMN parent_id;

ALTER TABLE categories
  ADD KEY ix_categories_path (path);
