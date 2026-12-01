ALTER TABLE carts
  ADD COLUMN applied_promotion_id BIGINT NULL,
  ADD INDEX ix_carts_applied_promotion (applied_promotion_id),
  ADD CONSTRAINT fk_carts_applied_promotion
    FOREIGN KEY (applied_promotion_id) REFERENCES promotions(id)
    ON DELETE SET NULL;

ALTER TABLE wishlists
  ADD COLUMN variant_id BIGINT NULL,
  ADD INDEX ix_wishlists_variant (variant_id),
  ADD CONSTRAINT fk_wishlists_variant
    FOREIGN KEY (variant_id) REFERENCES product_variants(id)
    ON DELETE SET NULL;
