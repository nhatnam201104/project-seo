package com.projectsale.api.product.repository;

import com.projectsale.entity.ProductVariant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

  interface ProductVariantSummary {
    Long getProductId();

    long getVariantCount();

    Long getTotalStock();
  }

  interface ExistingVariantSku {
    String getSku();

    String getPublicId();
  }

  @Query("""
      select v.product.id as productId,
             count(v.id) as variantCount,
             coalesce(sum(v.stockQty), 0) as totalStock
      from ProductVariant v
      where v.product.id in :productIds
      group by v.product.id
      """)
  List<ProductVariantSummary> summarizeByProductIds(@Param("productIds") Collection<Long> productIds);

  List<ProductVariant> findAllByProductIdOrderByIdAsc(Long productId);

  @Query(value = """
      select sku as sku, public_id as publicId
      from product_variants
      where sku in (:skus)
      """, nativeQuery = true)
  List<ExistingVariantSku> findAllExistingSkus(@Param("skus") Collection<String> skus);
}
