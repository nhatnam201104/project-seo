package com.projectsale.api.cart.repository;

import com.projectsale.entity.Cart;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CartRepository extends JpaRepository<Cart, Long> {

  Optional<Cart> findByUserId(Long userId);

  @EntityGraph(attributePaths = {"appliedPromotion"})
  Optional<Cart> findWithPromotionByUserId(Long userId);
}
