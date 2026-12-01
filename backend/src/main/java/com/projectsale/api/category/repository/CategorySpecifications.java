package com.projectsale.api.category.repository;

import com.projectsale.entity.Category;
import com.projectsale.enums.StatusEnum;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class CategorySpecifications {

  private static final char LIKE_ESCAPE = '\\';

  private CategorySpecifications() {
  }

  public static Specification<Category> filter(
      String query, StatusEnum status, boolean onlyActiveAncestors) {
    return (root, criteriaQuery, builder) -> {
      List<Predicate> predicates = new ArrayList<>();
      predicates.add(builder.isNull(root.get("deletedAt")));

      if (status != null) {
        predicates.add(builder.equal(root.get("status"), status));
      }

      if (onlyActiveAncestors && criteriaQuery != null) {
        Subquery<Long> hiddenAncestor = criteriaQuery.subquery(Long.class);
        Root<Category> ancestor = hiddenAncestor.from(Category.class);
        hiddenAncestor.select(ancestor.<Long>get("id"));
        Predicate differentNode = builder.notEqual(ancestor.get("id"), root.get("id"));
        Predicate ancestorPathMatch = builder.like(
            root.<String>get("path"),
            builder.concat(ancestor.<String>get("path"), "%"));
        Predicate ancestorHidden = builder.or(
            builder.notEqual(ancestor.get("status"), StatusEnum.ACTIVE),
            builder.isNotNull(ancestor.get("deletedAt")));
        hiddenAncestor.where(differentNode, ancestorPathMatch, ancestorHidden);
        predicates.add(builder.not(builder.exists(hiddenAncestor)));
      }

      if (query != null && !query.isBlank()) {
        String pattern = "%" + escapeLike(query.trim().toLowerCase(Locale.ROOT)) + "%";
        Predicate nameMatch = builder.like(builder.lower(root.get("name")), pattern, LIKE_ESCAPE);
        Predicate slugMatch = builder.like(builder.lower(root.get("slug")), pattern, LIKE_ESCAPE);
        predicates.add(builder.or(nameMatch, slugMatch));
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
