package com.projectsale.api.brand.repository;

import com.projectsale.entity.Brand;
import com.projectsale.entity.Product;
import com.projectsale.enums.StatusEnum;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class BrandSpecifications {

  private static final char LIKE_ESCAPE = '\\';

  private BrandSpecifications() {
  }

  public static Specification<Brand> filter(String query, StatusEnum status) {
    return filter(query, status, null, false);
  }

  public static Specification<Brand> filter(
      String query, StatusEnum status, Collection<Long> matchedCategoryIds, boolean publicScope) {
    return (root, criteriaQuery, builder) -> {
      List<Predicate> predicates = new ArrayList<>();
      predicates.add(builder.isNull(root.get("deletedAt")));

      if (status != null) {
        predicates.add(builder.equal(root.get("status"), status));
      }

      String pattern = toQueryPattern(query);
      if (pattern != null) {
        Predicate nameMatch = builder.like(builder.lower(root.get("name")), pattern, LIKE_ESCAPE);
        Predicate slugMatch = builder.like(builder.lower(root.get("slug")), pattern, LIKE_ESCAPE);
        predicates.add(builder.or(nameMatch, slugMatch));
      }

      if (matchedCategoryIds != null) {
        if (matchedCategoryIds.isEmpty()) {
          predicates.add(builder.disjunction());
        } else if (criteriaQuery != null) {
          Subquery<Long> productSubquery = criteriaQuery.subquery(Long.class);
          Root<Product> product = productSubquery.from(Product.class);
          productSubquery.select(product.<Long>get("id"));
          List<Predicate> productPredicates = new ArrayList<>();
          productPredicates.add(builder.equal(product.get("brand").get("id"), root.get("id")));
          productPredicates.add(builder.isNull(product.get("deletedAt")));
          productPredicates.add(product.get("category").get("id").in(matchedCategoryIds));
          if (publicScope) {
            productPredicates.add(builder.equal(product.get("status"), StatusEnum.ACTIVE));
          }
          productSubquery.where(productPredicates.toArray(Predicate[]::new));
          predicates.add(builder.exists(productSubquery));
        }
      }

      return builder.and(predicates.toArray(Predicate[]::new));
    };
  }

  public static String toQueryPattern(String query) {
    if (query == null || query.isBlank()) {
      return null;
    }
    return "%" + escapeLike(query.trim().toLowerCase(Locale.ROOT)) + "%";
  }

  static String escapeLike(String raw) {
    return raw
        .replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_");
  }
}
