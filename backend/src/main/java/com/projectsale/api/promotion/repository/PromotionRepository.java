package com.projectsale.api.promotion.repository;

import com.projectsale.entity.Promotion;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PromotionRepository extends JpaRepository<Promotion, Long> {

  @Query("select p from Promotion p where upper(p.code) = upper(:code)")
  Optional<Promotion> findByCodeIgnoreCase(@Param("code") String code);
}
