package com.projectsale.api.product.repository;

import com.projectsale.entity.ProductImage;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

  List<ProductImage> findAllByProductIdOrderBySortOrderAscIdAsc(Long productId);

  @Modifying
  @Query("delete from ProductImage pi where pi.product.id = :productId")
  void deleteAllByProductId(@Param("productId") Long productId);
}
