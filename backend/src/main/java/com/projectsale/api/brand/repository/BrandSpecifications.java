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
    return filter(query, status, null);
  }

  public static Specification<Brand> filter(
      String query, StatusEnum status, Collection<Long> categoryIds) {
    return (root, criteriaQuery, builder) -> {
      List<Predicate> predicates = new ArrayList<>();
      predicates.add(builder.isNull(root.get("deletedAt")));

      if (status != null) {
        predicates.add(builder.equal(root.get("status"), status));
      }

      if (query != null && !query.isBlank()) {
        String pattern = "%" + escapeLike(query.trim().toLowerCase(Locale.ROOT)) + "%";
        Predicate nameMatch = builder.like(builder.lower(root.get("name")), pattern, LIKE_ESCAPE);
        Predicate slugMatch = builder.like(builder.lower(root.get("slug")), pattern, LIKE_ESCAPE);
        predicates.add(builder.or(nameMatch, slugMatch));
      }

      if (criteriaQuery != null && categoryIds != null && !categoryIds.isEmpty()) {
        Subquery<Long> productSubquery = criteriaQuery.subquery(Long.class);
        Root<Product> product = productSubquery.from(Product.class);
        productSubquery.select(product.<Long>get("id"));
        productSubquery.where(
            builder.equal(product.get("brand").get("id"), root.get("id")),
            builder.equal(product.get("status"), StatusEnum.ACTIVE),
            builder.isNull(product.get("deletedAt")),
            product.get("category").get("id").in(categoryIds));
        predicates.add(builder.exists(productSubquery));
      }

      return builder.and(predicates.toArray(Predicate[]::new));
    };
  }

  static String escapeLike(String raw) {
    return raw
        .replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_");
  }
}
