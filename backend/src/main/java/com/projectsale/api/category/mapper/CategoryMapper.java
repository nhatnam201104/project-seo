package com.projectsale.api.category.mapper;

import com.projectsale.api.category.dto.CategoryResponse;
import com.projectsale.entity.Category;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class CategoryMapper {

  public CategoryResponse.Item toItem(Category category, UUID parentId, long productCount) {
    return new CategoryResponse.Item(
        category.getPublicId(),
        category.getName(),
        category.getSlug(),
        parentId,
        category.getPath(),
        category.depth(),
        category.getImageUrl(),
        category.getMetaTitle(),
        category.getMetaDescription(),
        category.getStatus(),
        productCount,
        category.getCreatedAt(),
        category.getUpdatedAt());
  }

  public CategoryResponse.TreeNode toTreeNode(
      Category category,
      UUID parentId,
      long productCount,
      List<CategoryResponse.TreeNode> children) {
    return new CategoryResponse.TreeNode(
        category.getPublicId(),
        category.getName(),
        category.getSlug(),
        parentId,
        category.getPath(),
        category.depth(),
        category.getImageUrl(),
        category.getMetaTitle(),
        category.getMetaDescription(),
        category.getStatus(),
        productCount,
        category.getCreatedAt(),
        category.getUpdatedAt(),
        children == null ? List.of() : children);
  }

  public CategoryResponse.Crumb toCrumb(Category category) {
    return new CategoryResponse.Crumb(
        category.getPublicId(),
        category.getName(),
        category.getSlug());
  }

  public CategoryResponse.Detail toDetail(
      Category category,
      UUID parentId,
      long productCount,
      List<CategoryResponse.Crumb> breadcrumb,
      List<CategoryResponse.Item> children) {
    return new CategoryResponse.Detail(
        category.getPublicId(),
        category.getName(),
        category.getSlug(),
        parentId,
        category.getPath(),
        category.depth(),
        category.getImageUrl(),
        category.getMetaTitle(),
        category.getMetaDescription(),
        category.getStatus(),
        productCount,
        category.getCreatedAt(),
        category.getUpdatedAt(),
        breadcrumb == null ? List.of() : breadcrumb,
        children == null ? List.of() : children);
  }
}
