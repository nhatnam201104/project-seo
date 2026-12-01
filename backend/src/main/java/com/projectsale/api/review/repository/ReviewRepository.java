package com.projectsale.api.review.repository;

import com.projectsale.entity.Review;
import com.projectsale.enums.ReviewStatusEnum;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {

  interface RatingCountRow {
    Short getRating();

    long getReviewCount();
  }

  @Query("""
      select r.rating as rating, count(r.id) as reviewCount
      from Review r
      where r.product.id = :productId
        and r.status = com.projectsale.enums.ReviewStatusEnum.PUBLISHED
      group by r.rating
      """)
  List<RatingCountRow> countPublishedByRating(@Param("productId") Long productId);

  @EntityGraph(attributePaths = {"user"})
  Page<Review> findByProductIdAndStatusOrderByCreatedAtDescIdDesc(
      Long productId, ReviewStatusEnum status, Pageable pageable);

  @EntityGraph(attributePaths = {"user"})
  Page<Review> findByProductIdAndStatusAndRatingOrderByCreatedAtDescIdDesc(
      Long productId, ReviewStatusEnum status, short rating, Pageable pageable);
}
