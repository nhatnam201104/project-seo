package com.projectsale.api.category.service;

import com.projectsale.api.category.dto.CategoryRequest;
import com.projectsale.api.category.dto.CategoryResponse;
import com.projectsale.api.category.mapper.CategoryMapper;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.category.repository.CategorySpecifications;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Category;
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionOperations;

@Service
@RequiredArgsConstructor
public class CategoryService {

  private static final String ADMIN_AUTHORITY = "ROLE_ADMIN";
  private static final int MAX_QUERY_LENGTH = 120;
  private static final int MIN_PAGE_SIZE = 1;
  private static final int MAX_PAGE_SIZE = 100;
  private static final int MAX_SLUG_RETRIES = 3;
  private static final int MAX_TREE_DEPTH = 3;
  private static final String PLACEHOLDER_PATH = "/0/";
  private static final Pattern SAFE_IMAGE_URL = Pattern.compile("^(https?://|/)\\S*$");

  private static final Comparator<Category> CATEGORY_NAME_COMPARATOR = Comparator
      .comparing((Category c) -> c.getName() == null ? "" : c.getName().toLowerCase(Locale.ROOT))
      .thenComparing(Category::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
      .thenComparing(Category::getId, Comparator.nullsLast(Comparator.naturalOrder()));

  private static final Map<String, Sort> ALLOWED_SORTS = Map.of(
      "name,asc", Sort.by(Sort.Direction.ASC, "name"),
      "name,desc", Sort.by(Sort.Direction.DESC, "name"),
      "createdAt,desc", Sort.by(Sort.Direction.DESC, "createdAt"),
      "createdAt,asc", Sort.by(Sort.Direction.ASC, "createdAt"),
      "updatedAt,desc", Sort.by(Sort.Direction.DESC, "updatedAt"),
      "updatedAt,asc", Sort.by(Sort.Direction.ASC, "updatedAt"));

  private final CategoryRepository categoryRepository;
  private final ProductRepository productRepository;
  private final CategorySlugGenerator slugGenerator;
  private final CategoryMapper categoryMapper;
  private final TransactionOperations transactionOperations;

  @Transactional(readOnly = true)
  public Page<CategoryResponse.Item> list(
      String query, String statusParam, String sortParam, int page, int size) {
    validatePagination(page, size);
    String normalizedQuery = normalizeQuery(query);
    Sort sort = resolveSort(sortParam);
    boolean admin = isAdmin();
    StatusEnum effectiveStatus = resolveFilterStatus(admin, statusParam);

    Page<Category> categoryPage = categoryRepository.findAll(
        CategorySpecifications.filter(normalizedQuery, effectiveStatus, !admin),
        PageRequest.of(page, size, sort));

    if (categoryPage.isEmpty()) {
      return categoryPage.map(category -> categoryMapper.toItem(category, null, 0L));
    }

    List<Category> content = categoryPage.getContent();
    List<Long> categoryIds = content.stream().map(Category::getId).toList();
    Map<Long, Long> productCounts = loadProductCounts(categoryIds, admin);
    Map<Long, UUID> parentPublicIds = loadParentPublicIds(content);

    return categoryPage.map(category -> {
      Long parentInternalId = category.parentInternalId();
      UUID parentPublicId = parentInternalId == null ? null : parentPublicIds.get(parentInternalId);
      return categoryMapper.toItem(
          category,
          parentPublicId,
          productCounts.getOrDefault(category.getId(), 0L));
    });
  }

  @Transactional(readOnly = true)
  public List<CategoryResponse.TreeNode> tree(String statusParam) {
    boolean admin = isAdmin();
    StatusEnum effectiveStatus = resolveFilterStatus(admin, statusParam);

    List<Category> allCategories = categoryRepository.findAllByDeletedAtIsNull();
    if (allCategories.isEmpty()) {
      return List.of();
    }

    Map<Long, Category> byId = allCategories.stream()
        .collect(Collectors.toMap(Category::getId, Function.identity()));

    List<Category> included;
    if (!admin || effectiveStatus == StatusEnum.ACTIVE) {
      included = allCategories.stream()
          .filter(category -> isVisibleWithAncestors(category, byId))
          .toList();
    } else if (effectiveStatus == StatusEnum.INACTIVE) {
      included = allCategories.stream()
          .filter(category -> category.getStatus() == StatusEnum.INACTIVE)
          .toList();
    } else {
      included = allCategories;
    }

    if (included.isEmpty()) {
      return List.of();
    }

    List<Long> includedIdsList = included.stream().map(Category::getId).toList();
    Set<Long> includedIds = new HashSet<>(includedIdsList);
    Map<Long, Long> productCounts = loadProductCounts(includedIdsList, admin);

    Map<Long, List<Category>> childrenByParentId = new HashMap<>();
    List<Category> roots = new ArrayList<>();
    for (Category category : included) {
      Long parentInternalId = category.parentInternalId();
      if (parentInternalId != null && includedIds.contains(parentInternalId)) {
        childrenByParentId.computeIfAbsent(parentInternalId, ignored -> new ArrayList<>()).add(category);
      } else {
        roots.add(category);
      }
    }

    roots.sort(CATEGORY_NAME_COMPARATOR);
    return roots.stream()
        .map(root -> buildTreeNode(root, byId, childrenByParentId, productCounts))
        .toList();
  }

  @Transactional(readOnly = true)
  public CategoryResponse.Item getById(UUID publicId) {
    boolean admin = isAdmin();
    Category category = categoryRepository
        .findByPublicIdAndDeletedAtIsNull(publicId)
        .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

    List<Long> ancestorIds = category.ancestorInternalIds();
    Map<Long, Category> ancestorsById = loadAncestorsMap(ancestorIds);
    ensureVisible(category, ancestorIds, ancestorsById, admin);

    UUID parentPublicId = resolveParentPublicId(category, ancestorsById);
    long productCount = loadSingleProductCount(category.getId(), admin);
    return categoryMapper.toItem(category, parentPublicId, productCount);
  }

  @Transactional(readOnly = true)
  public CategoryResponse.Detail getBySlug(String slug) {
    boolean admin = isAdmin();
    Category category = categoryRepository
        .findBySlugAndDeletedAtIsNull(slug)
        .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

    List<Long> ancestorIds = category.ancestorInternalIds();
    Map<Long, Category> ancestorsById = loadAncestorsMap(ancestorIds);
    ensureVisible(category, ancestorIds, ancestorsById, admin);

    List<CategoryResponse.Crumb> breadcrumb = new ArrayList<>(ancestorIds.size() + 1);
    for (Long ancestorId : ancestorIds) {
      Category ancestor = ancestorsById.get(ancestorId);
      if (ancestor != null) {
        breadcrumb.add(categoryMapper.toCrumb(ancestor));
      }
    }
    breadcrumb.add(categoryMapper.toCrumb(category));

    List<Category> subtree = categoryRepository.findAllByPathPrefixAndDeletedAtIsNull(category.getPath());
    List<Category> directChildren = subtree.stream()
        .filter(node -> Objects.equals(node.parentInternalId(), category.getId()))
        .filter(node -> admin || node.visible())
        .sorted(CATEGORY_NAME_COMPARATOR)
        .toList();

    List<Long> idsForCounts = new ArrayList<>(1 + directChildren.size());
    idsForCounts.add(category.getId());
    for (Category child : directChildren) {
      idsForCounts.add(child.getId());
    }
    Map<Long, Long> productCounts = loadProductCounts(idsForCounts, admin);

    List<CategoryResponse.Item> childItems = directChildren.stream()
        .map(child -> categoryMapper.toItem(
            child,
            category.getPublicId(),
            productCounts.getOrDefault(child.getId(), 0L)))
        .toList();

    UUID parentPublicId = resolveParentPublicId(category, ancestorsById);
    return categoryMapper.toDetail(
        category,
        parentPublicId,
        productCounts.getOrDefault(category.getId(), 0L),
        breadcrumb,
        childItems);
  }

  public CategoryResponse.Item create(CategoryRequest.SaveCategory request) {
    NormalizedCategoryInput input = normalizeInput(request, true);
    for (int attempt = 0; attempt < MAX_SLUG_RETRIES; attempt++) {
      try {
        return transactionOperations.execute(status -> createInTransaction(input));
      } catch (DataIntegrityViolationException exception) {
        if (attempt == MAX_SLUG_RETRIES - 1) {
          throw new AppException(
              ErrorCode.CONFLICT,
              "Không thể tạo đường dẫn danh mục duy nhất, vui lòng thử lại");
        }
      }
    }
    throw new AppException(
        ErrorCode.CONFLICT,
        "Không thể tạo đường dẫn danh mục duy nhất, vui lòng thử lại");
  }

  private CategoryResponse.Item createInTransaction(NormalizedCategoryInput input) {
    Category parent = null;
    if (input.parentId() != null) {
      parent = categoryRepository
          .findByPublicIdAndDeletedAtIsNull(input.parentId())
          .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
      if (parent.depth() >= MAX_TREE_DEPTH) {
        throw new AppException(ErrorCode.CATEGORY_DEPTH_EXCEEDED);
      }
    }

    Long parentInternalId = parent == null ? null : parent.getId();
    assertNoSiblingNameConflict(input.name(), parentInternalId, null);

    Category category = new Category();
    category.setName(input.name());
    category.setSlug(slugGenerator.generateUnique(input.name(), categoryRepository::existsBySlug));
    category.setPath(PLACEHOLDER_PATH);
    category.setImageUrl(input.imageUrl());
    category.setMetaTitle(input.metaTitle());
    category.setMetaDescription(input.metaDescription());
    category.setStatus(input.status());

    Category persisted = categoryRepository.saveAndFlush(category);
    String resolvedPath = parent == null
        ? "/" + persisted.getId() + "/"
        : parent.getPath() + persisted.getId() + "/";
    persisted.setPath(resolvedPath);
    Category saved = categoryRepository.saveAndFlush(persisted);

    return categoryMapper.toItem(saved, parent == null ? null : parent.getPublicId(), 0L);
  }

  @Transactional
  public CategoryResponse.Item update(UUID publicId, CategoryRequest.SaveCategory request) {
    NormalizedCategoryInput input = normalizeInput(request, false);
    Category category = categoryRepository
        .findByPublicIdAndDeletedAtIsNull(publicId)
        .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

    Category newParent = null;
    if (input.parentId() != null) {
      if (input.parentId().equals(category.getPublicId())) {
        throw new AppException(ErrorCode.CATEGORY_CYCLE_DETECTED);
      }
      newParent = categoryRepository
          .findByPublicIdAndDeletedAtIsNull(input.parentId())
          .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
      if (newParent.getPath().startsWith(category.getPath())) {
        throw new AppException(ErrorCode.CATEGORY_CYCLE_DETECTED);
      }
    }

    Long targetParentInternalId = newParent == null ? null : newParent.getId();
    assertNoSiblingNameConflict(input.name(), targetParentInternalId, category.getId());

    Long currentParentInternalId = category.parentInternalId();
    boolean parentChanged = !Objects.equals(currentParentInternalId, targetParentInternalId);
    List<Category> descendantsToUpdate = List.of();
    Instant now = Instant.now();

    if (parentChanged) {
      String oldPath = category.getPath();
      int currentDepth = category.depth();
      String newPath = newParent == null
          ? "/" + category.getId() + "/"
          : newParent.getPath() + category.getId() + "/";
      int newDepth = newParent == null ? 1 : newParent.depth() + 1;

      List<Category> subtree = categoryRepository.findAllByPathPrefixAndDeletedAtIsNull(oldPath);
      int maxDescendantDepth = currentDepth;
      for (Category node : subtree) {
        if (node.depth() > maxDescendantDepth) {
          maxDescendantDepth = node.depth();
        }
      }
      int subtreeHeight = maxDescendantDepth - currentDepth;
      if (newDepth + subtreeHeight > MAX_TREE_DEPTH) {
        throw new AppException(ErrorCode.CATEGORY_DEPTH_EXCEEDED);
      }

      category.setPath(newPath);
      List<Category> updatedDescendants = new ArrayList<>();
      for (Category node : subtree) {
        if (!node.getId().equals(category.getId())) {
          String descendantPath = newPath + node.getPath().substring(oldPath.length());
          node.setPath(descendantPath);
          node.setUpdatedAt(now);
          updatedDescendants.add(node);
        }
      }
      descendantsToUpdate = updatedDescendants;
    }

    category.setName(input.name());
    category.setImageUrl(input.imageUrl());
    category.setMetaTitle(input.metaTitle());
    category.setMetaDescription(input.metaDescription());
    category.setStatus(input.status());
    category.setUpdatedAt(now);

    Category saved = categoryRepository.saveAndFlush(category);
    if (!descendantsToUpdate.isEmpty()) {
      categoryRepository.saveAllAndFlush(descendantsToUpdate);
    }

    long productCount = productRepository.countByCategoryIdAndDeletedAtIsNull(saved.getId());
    return categoryMapper.toItem(saved, newParent == null ? null : newParent.getPublicId(), productCount);
  }

  @Transactional
  public void delete(UUID publicId) {
    Category category = categoryRepository
        .findByPublicIdAndDeletedAtIsNull(publicId)
        .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

    if (categoryRepository.hasActiveChildren(category.getPath(), category.getId())) {
      throw new AppException(ErrorCode.CATEGORY_HAS_CHILDREN);
    }

    long linkedProducts = productRepository.countByCategoryIdAndDeletedAtIsNull(category.getId());
    if (linkedProducts > 0) {
      throw new AppException(
          ErrorCode.CATEGORY_IN_USE,
          "Không thể xóa danh mục vì vẫn còn " + linkedProducts + " sản phẩm đang liên kết");
    }

    Instant now = Instant.now();
    category.setDeletedAt(now);
    category.setUpdatedAt(now);
    categoryRepository.save(category);
  }

  private CategoryResponse.TreeNode buildTreeNode(
      Category category,
      Map<Long, Category> byId,
      Map<Long, List<Category>> childrenByParentId,
      Map<Long, Long> productCounts) {
    List<Category> rawChildren = childrenByParentId.getOrDefault(category.getId(), List.of());
    List<CategoryResponse.TreeNode> childNodes;
    if (rawChildren.isEmpty()) {
      childNodes = List.of();
    } else {
      rawChildren.sort(CATEGORY_NAME_COMPARATOR);
      childNodes = rawChildren.stream()
          .map(child -> buildTreeNode(child, byId, childrenByParentId, productCounts))
          .toList();
    }
    UUID parentPublicId = resolveParentPublicId(category, byId);
    return categoryMapper.toTreeNode(
        category,
        parentPublicId,
        productCounts.getOrDefault(category.getId(), 0L),
        childNodes);
  }

  private void assertNoSiblingNameConflict(
      String normalizedName, Long targetParentInternalId, Long excludeInternalId) {
    String targetLowerName = normalizedName.toLowerCase(Locale.ROOT);
    List<Category> sameNameCategories = categoryRepository
        .findAllByNormalizedLowerNameAndDeletedAtIsNull(targetLowerName);
    boolean conflict = sameNameCategories.stream()
        .filter(existing -> excludeInternalId == null || !excludeInternalId.equals(existing.getId()))
        .filter(existing -> existing.getName() != null
            && existing.getName().trim().toLowerCase(Locale.ROOT).equals(targetLowerName))
        .anyMatch(existing -> Objects.equals(existing.parentInternalId(), targetParentInternalId));
    if (conflict) {
      throw new AppException(ErrorCode.CATEGORY_NAME_CONFLICT);
    }
  }

  private void ensureVisible(
      Category category,
      List<Long> ancestorIds,
      Map<Long, Category> ancestorsById,
      boolean admin) {
    if (admin) {
      return;
    }
    if (!category.visible()) {
      throw new AppException(ErrorCode.CATEGORY_NOT_FOUND);
    }
    for (Long ancestorId : ancestorIds) {
      Category ancestor = ancestorsById.get(ancestorId);
      if (ancestor == null || !ancestor.visible()) {
        throw new AppException(ErrorCode.CATEGORY_NOT_FOUND);
      }
    }
  }

  private static boolean isVisibleWithAncestors(Category category, Map<Long, Category> byId) {
    if (!category.visible()) {
      return false;
    }
    for (Long ancestorId : category.ancestorInternalIds()) {
      Category ancestor = byId.get(ancestorId);
      if (ancestor == null || !ancestor.visible()) {
        return false;
      }
    }
    return true;
  }

  private Map<Long, Category> loadAncestorsMap(List<Long> ancestorIds) {
    if (ancestorIds.isEmpty()) {
      return Map.of();
    }
    return categoryRepository.findAllByIdIn(ancestorIds).stream()
        .collect(Collectors.toMap(Category::getId, Function.identity()));
  }

  private Map<Long, UUID> loadParentPublicIds(List<Category> categories) {
    Set<Long> parentIds = categories.stream()
        .map(Category::parentInternalId)
        .filter(Objects::nonNull)
        .collect(Collectors.toSet());
    if (parentIds.isEmpty()) {
      return Map.of();
    }
    return categoryRepository.findAllByIdIn(parentIds).stream()
        .collect(Collectors.toMap(Category::getId, Category::getPublicId));
  }

  private static UUID resolveParentPublicId(Category category, Map<Long, Category> byId) {
    Long parentInternalId = category.parentInternalId();
    if (parentInternalId == null) {
      return null;
    }
    Category parent = byId.get(parentInternalId);
    return parent == null ? null : parent.getPublicId();
  }

  private long loadSingleProductCount(Long categoryId, boolean admin) {
    return admin
        ? productRepository.countByCategoryIdAndDeletedAtIsNull(categoryId)
        : productRepository.countByCategoryIdAndStatusAndDeletedAtIsNull(
            categoryId, StatusEnum.ACTIVE);
  }

  private Map<Long, Long> loadProductCounts(Collection<Long> categoryIds, boolean admin) {
    if (categoryIds.isEmpty()) {
      return Map.of();
    }
    List<ProductRepository.CategoryProductCount> rows = admin
        ? productRepository.countActiveAndInactiveByCategoryIds(categoryIds)
        : productRepository.countByCategoryIdsAndStatus(categoryIds, StatusEnum.ACTIVE);
    return rows.stream()
        .collect(
            Collectors.toMap(
                ProductRepository.CategoryProductCount::getCategoryId,
                ProductRepository.CategoryProductCount::getProductCount));
  }

  private boolean isAdmin() {
    Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
    if (authentication == null || !authentication.isAuthenticated()) {
      return false;
    }
    return authentication.getAuthorities().stream()
        .anyMatch(authority -> ADMIN_AUTHORITY.equals(authority.getAuthority()));
  }

  private static void validatePagination(int page, int size) {
    if (page < 0) {
      throw AppException.validation("Số trang phải lớn hơn hoặc bằng 0");
    }
    if (size < MIN_PAGE_SIZE || size > MAX_PAGE_SIZE) {
      throw AppException.validation("Kích thước trang phải trong khoảng từ 1 đến 100");
    }
  }

  private static String normalizeQuery(String query) {
    if (query == null || query.isBlank()) {
      return null;
    }
    String trimmed = query.trim();
    if (trimmed.length() > MAX_QUERY_LENGTH) {
      throw AppException.validation("Từ khóa tìm kiếm tối đa 120 ký tự");
    }
    return trimmed;
  }

  private static Sort resolveSort(String sortParam) {
    if (sortParam == null || sortParam.isBlank()) {
      return ALLOWED_SORTS.get("name,asc");
    }
    Sort sort = ALLOWED_SORTS.get(sortParam.trim());
    if (sort == null) {
      throw AppException.validation("Tham số sắp xếp không hợp lệ");
    }
    return sort;
  }

  private static StatusEnum resolveFilterStatus(boolean admin, String statusParam) {
    if (!admin) {
      return StatusEnum.ACTIVE;
    }
    if (statusParam == null || statusParam.isBlank()) {
      return null;
    }
    try {
      return StatusEnum.valueOf(statusParam.trim());
    } catch (IllegalArgumentException exception) {
      throw AppException.validation("Trạng thái danh mục không hợp lệ");
    }
  }

  private static NormalizedCategoryInput normalizeInput(
      CategoryRequest.SaveCategory request, boolean creating) {
    String name = normalizeOptional(request.name());
    if (name == null) {
      throw AppException.validation("Tên danh mục không được để trống");
    }
    if (name.length() > 120) {
      throw AppException.validation("Tên danh mục tối đa 120 ký tự");
    }
    String imageUrl = normalizeOptional(request.imageUrl());
    if (imageUrl != null && (imageUrl.length() > 255 || !SAFE_IMAGE_URL.matcher(imageUrl).matches())) {
      throw AppException.validation(
          "URL ảnh phải bắt đầu bằng http://, https:// hoặc / và tối đa 255 ký tự");
    }
    String metaTitle = normalizeOptional(request.metaTitle());
    if (metaTitle != null && metaTitle.length() > 160) {
      throw AppException.validation("Meta title tối đa 160 ký tự");
    }
    String metaDescription = normalizeOptional(request.metaDescription());
    if (metaDescription != null && metaDescription.length() > 255) {
      throw AppException.validation("Meta description tối đa 255 ký tự");
    }
    StatusEnum status = request.status();
    if (status == null) {
      if (creating) {
        status = StatusEnum.ACTIVE;
      } else {
        throw AppException.validation("Trạng thái danh mục không được để trống");
      }
    }
    return new NormalizedCategoryInput(
        name, request.parentId(), imageUrl, metaTitle, metaDescription, status);
  }

  private static String normalizeOptional(String value) {
    if (value == null) {
      return null;
    }
    String trimmed = value.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }

  private record NormalizedCategoryInput(
      String name,
      UUID parentId,
      String imageUrl,
      String metaTitle,
      String metaDescription,
      StatusEnum status) {
  }
}
