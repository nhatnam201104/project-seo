package com.projectsale.api.product.repository;

import com.projectsale.entity.Brand;
import com.projectsale.entity.Category;
import com.projectsale.entity.Product;
import com.projectsale.entity.ProductVariant;
import com.projectsale.enums.StatusEnum;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class ProductSpecifications {

  private static final char LIKE_ESCAPE = '\\';

  private ProductSpecifications() {
  }

  public static Specification<Product> filter(
      String query,
      String categoryPathPrefix,
      Collection<Long> brandInternalIds,
      BigDecimal minPrice,
      BigDecimal maxPrice,
      Collection<String> genders,
      Collection<String> colorsLower,
      Collection<String> materialsLower,
      Collection<String> faceTagsLower,
      Boolean inStock,
      StatusEnum status,
      boolean publicOnly) {
    return filter(
        query,
        categoryPathPrefix,
        brandInternalIds,
        minPrice,
        maxPrice,
        genders,
        colorsLower,
        materialsLower,
        null,
        faceTagsLower,
        inStock,
        status,
        publicOnly,
        null);
  }

  public static Specification<Product> filter(
      String query,
      String categoryPathPrefix,
      Collection<Long> brandInternalIds,
      BigDecimal minPrice,
      BigDecimal maxPrice,
      Collection<String> genders,
      Collection<String> colorsLower,
      Collection<String> materialsLower,
      Collection<String> faceTagsLower,
      Boolean inStock,
      StatusEnum status,
      boolean publicOnly,
      Long excludeProductId) {
    return filter(
        query,
        categoryPathPrefix,
        brandInternalIds,
        minPrice,
        maxPrice,
        genders,
        colorsLower,
        materialsLower,
        null,
        faceTagsLower,
        inStock,
        status,
        publicOnly,
        excludeProductId);
  }

  public static Specification<Product> filter(
      String query,
      String categoryPathPrefix,
      Collection<Long> brandInternalIds,
      BigDecimal minPrice,
      BigDecimal maxPrice,
      Collection<String> genders,
      Collection<String> colorsLower,
      Collection<String> materialsLower,
      Collection<String> lensOptionsLower,
      Collection<String> faceTagsLower,
      Boolean inStock,
      StatusEnum status,
      boolean publicOnly,
      Long excludeProductId) {
    return (root, criteriaQuery, builder) -> {
      List<Predicate> predicates = new ArrayList<>();
      predicates.add(builder.isNull(root.get("deletedAt")));

      if (excludeProductId != null) {
        predicates.add(builder.notEqual(root.get("id"), excludeProductId));
      }

      Join<Product, Brand> brandJoin = root.join("brand", JoinType.INNER);
      Join<Product, Category> categoryJoin = root.join("category", JoinType.INNER);

      if (status != null) {
        predicates.add(builder.equal(root.get("status"), status));
      }

      if (publicOnly) {
        predicates.add(builder.isNull(brandJoin.get("deletedAt")));
        predicates.add(builder.equal(brandJoin.get("status"), StatusEnum.ACTIVE));
        predicates.add(builder.isNull(categoryJoin.get("deletedAt")));
        predicates.add(builder.equal(categoryJoin.get("status"), StatusEnum.ACTIVE));

        if (criteriaQuery != null) {
          Subquery<Long> hiddenAncestor = criteriaQuery.subquery(Long.class);
          Root<Category> ancestor = hiddenAncestor.from(Category.class);
          hiddenAncestor.select(ancestor.<Long>get("id"));
          Predicate differentNode = builder.notEqual(ancestor.get("id"), categoryJoin.get("id"));
          Predicate ancestorPathMatch = builder.like(
              categoryJoin.<String>get("path"),
              builder.concat(ancestor.<String>get("path"), "%"));
          Predicate ancestorHidden = builder.or(
              builder.notEqual(ancestor.get("status"), StatusEnum.ACTIVE),
              builder.isNotNull(ancestor.get("deletedAt")));
          hiddenAncestor.where(differentNode, ancestorPathMatch, ancestorHidden);
          predicates.add(builder.not(builder.exists(hiddenAncestor)));
        }
      }

      if (categoryPathPrefix != null && !categoryPathPrefix.isBlank()) {
        String pathPattern = escapeLike(categoryPathPrefix) + "%";
        predicates.add(builder.like(categoryJoin.<String>get("path"), pathPattern, LIKE_ESCAPE));
      }

      if (brandInternalIds != null && !brandInternalIds.isEmpty()) {
        predicates.add(brandJoin.get("id").in(brandInternalIds));
      }

      if (minPrice != null) {
        predicates.add(builder.greaterThanOrEqualTo(root.get("minPrice"), minPrice));
      }

      if (maxPrice != null) {
        predicates.add(builder.lessThanOrEqualTo(root.get("minPrice"), maxPrice));
      }

      if (genders != null && !genders.isEmpty()) {
        predicates.add(builder.upper(root.<String>get("gender")).in(genders));
      }

      boolean hasColors = colorsLower != null && !colorsLower.isEmpty();
      boolean hasMaterials = materialsLower != null && !materialsLower.isEmpty();
      boolean hasLensOptions = lensOptionsLower != null && !lensOptionsLower.isEmpty();

      if (criteriaQuery != null
          && (hasColors || hasMaterials || hasLensOptions || Boolean.TRUE.equals(inStock))) {
        Subquery<Long> variantFilterSubquery = criteriaQuery.subquery(Long.class);
        Root<ProductVariant> variant = variantFilterSubquery.from(ProductVariant.class);
        variantFilterSubquery.select(variant.<Long>get("id"));
        List<Predicate> variantPredicates = new ArrayList<>();
        variantPredicates.add(builder.equal(variant.get("product").get("id"), root.get("id")));
        variantPredicates.add(builder.isNull(variant.get("deletedAt")));
        if (hasColors) {
          variantPredicates.add(builder.lower(variant.<String>get("color")).in(colorsLower));
        }
        if (hasMaterials) {
          variantPredicates.add(builder.lower(variant.<String>get("material")).in(materialsLower));
        }
        if (hasLensOptions) {
          variantPredicates.add(
              builder.lower(variant.<String>get("lensOption")).in(lensOptionsLower));
        }
        if (Boolean.TRUE.equals(inStock)) {
          variantPredicates.add(builder.greaterThan(variant.<Integer>get("stockQty"), 0));
        }
        variantFilterSubquery.where(variantPredicates.toArray(Predicate[]::new));
        predicates.add(builder.exists(variantFilterSubquery));
      }

      if (criteriaQuery != null && Boolean.FALSE.equals(inStock)) {
        Subquery<Long> hasStockSubquery = criteriaQuery.subquery(Long.class);
        Root<ProductVariant> stockVariant = hasStockSubquery.from(ProductVariant.class);
        hasStockSubquery.select(stockVariant.<Long>get("id"));
        hasStockSubquery.where(
            builder.equal(stockVariant.get("product").get("id"), root.get("id")),
            builder.isNull(stockVariant.get("deletedAt")),
            builder.greaterThan(stockVariant.<Integer>get("stockQty"), 0));
        predicates.add(builder.not(builder.exists(hasStockSubquery)));
      }

      if (criteriaQuery != null && faceTagsLower != null && !faceTagsLower.isEmpty()) {
        Subquery<Long> faceTagSubquery = criteriaQuery.subquery(Long.class);
        Root<Product> subProduct = faceTagSubquery.from(Product.class);
        Join<Product, String> faceTagJoin = subProduct.join("faceTags", JoinType.INNER);
        faceTagSubquery.select(subProduct.<Long>get("id"));
        faceTagSubquery.where(
            builder.equal(subProduct.get("id"), root.get("id")),
            builder.lower(faceTagJoin).in(faceTagsLower));
        predicates.add(builder.exists(faceTagSubquery));
      }

      if (query != null && !query.isBlank()) {
        String pattern = "%" + escapeLike(query.trim().toLowerCase(Locale.ROOT)) + "%";
        List<Predicate> searchPredicates = new ArrayList<>();
        searchPredicates.add(builder.like(builder.lower(root.get("name")), pattern, LIKE_ESCAPE));
        searchPredicates.add(builder.like(builder.lower(root.get("slug")), pattern, LIKE_ESCAPE));
        searchPredicates.add(
            builder.like(builder.lower(root.get("description")), pattern, LIKE_ESCAPE));
        searchPredicates.add(
            builder.like(builder.lower(brandJoin.get("name")), pattern, LIKE_ESCAPE));

        if (criteriaQuery != null) {
          Subquery<Long> variantSubquery = criteriaQuery.subquery(Long.class);
          Root<ProductVariant> variant = variantSubquery.from(ProductVariant.class);
          variantSubquery.select(variant.<Long>get("id"));
          variantSubquery.where(
              builder.equal(variant.get("product").get("id"), root.get("id")),
              builder.isNull(variant.get("deletedAt")),
              builder.like(builder.lower(variant.get("sku")), pattern, LIKE_ESCAPE));
          searchPredicates.add(builder.exists(variantSubquery));
        }

        predicates.add(builder.or(searchPredicates.toArray(Predicate[]::new)));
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
