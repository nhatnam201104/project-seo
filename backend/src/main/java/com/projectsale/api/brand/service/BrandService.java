package com.projectsale.api.brand.service;

import com.projectsale.api.brand.dto.BrandRequest;
import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.mapper.BrandMapper;
import com.projectsale.api.brand.repository.BrandRepository;
import com.projectsale.api.brand.repository.BrandSpecifications;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Brand;
import com.projectsale.entity.Category;
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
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

@Service
@RequiredArgsConstructor
public class BrandService {

  private static final String ADMIN_AUTHORITY = "ROLE_ADMIN";
  private static final String PRODUCT_COUNT_DESC_SORT = "productCount,desc";
  private static final int MAX_QUERY_LENGTH = 120;
  private static final int MAX_CATEGORY_SLUG_LENGTH = 150;
  private static final int MIN_PAGE_SIZE = 1;
  private static final int MAX_PAGE_SIZE = 100;
  private static final int MAX_SLUG_RETRIES = 3;
  private static final int PREVIEW_PRODUCT_LIMIT = 3;
  private static final Pattern SAFE_LOGO_URL = Pattern.compile("^(https?://|/)\\S*$");

  private static final Comparator<Category> CATEGORY_LINE_ORDER = Comparator
      .comparing(Category::getPath, Comparator.nullsLast(String::compareTo))
      .thenComparing(Category::getName, Comparator.nullsLast(String::compareTo))
      .thenComparing(Category::getId, Comparator.nullsLast(Comparator.naturalOrder()));

  private static final Map<String, Sort> ALLOWED_SORTS = Map.of(
      "name,asc", Sort.by(Sort.Direction.ASC, "name"),
      "name,desc", Sort.by(Sort.Direction.DESC, "name"),
      "createdAt,desc", Sort.by(Sort.Direction.DESC, "createdAt"),
      "createdAt,asc", Sort.by(Sort.Direction.ASC, "createdAt"),
      "updatedAt,desc", Sort.by(Sort.Direction.DESC, "updatedAt"),
      "updatedAt,asc", Sort.by(Sort.Direction.ASC, "updatedAt"));

  private final BrandRepository brandRepository;
  private final ProductRepository productRepository;
  private final CategoryRepository categoryRepository;
  private final BrandSlugGenerator slugGenerator;
  private final BrandMapper brandMapper;

  @Transactional(readOnly = true)
  public Page<BrandResponse.Item> list(
      String query, String statusParam, String sortParam, int page, int size) {
    return list(query, statusParam, null, sortParam, false, page, size);
  }

  @Transactional(readOnly = true)
  public Page<BrandResponse.Item> list(
      String query,
      String statusParam,
      String categorySlug,
      String sortParam,
      boolean includePreview,
      int page,
      int size) {
    validatePagination(page, size);
    String normalizedQuery = normalizeQuery(query);
    String normalizedCategorySlug = normalizeCategorySlug(categorySlug);
    String effectiveSortKey = normalizeSortKey(sortParam);
    boolean sortByProductCountDesc = PRODUCT_COUNT_DESC_SORT.equals(effectiveSortKey);
    Sort sort = sortByProductCountDesc ? Sort.unsorted() : resolveSort(effectiveSortKey);
    boolean admin = isAdmin();
    StatusEnum effectiveStatus = resolveFilterStatus(admin, statusParam);

    CategoryVisibilityContext visibility = null;
    if (!admin || normalizedCategorySlug != null || includePreview) {
      visibility = loadCategoryVisibilityContext();
    }

    List<Long> matchedCategoryIds = null;
    if (normalizedCategorySlug != null) {
      matchedCategoryIds = resolveMatchedCategoryIds(normalizedCategorySlug, admin, visibility);
      if (matchedCategoryIds.isEmpty()) {
        return Page.empty(PageRequest.of(page, size));
      }
    }

    Page<Brand> brandPage = fetchBrandPage(
        normalizedQuery,
        effectiveStatus,
        matchedCategoryIds,
        sortByProductCountDesc,
        sort,
        admin,
        visibility,
        page,
        size);

    if (brandPage.isEmpty()) {
      return brandPage.map(brand -> brandMapper.toItem(brand, 0L));
    }

    List<Long> brandIds = brandPage.getContent().stream().map(Brand::getId).toList();
    Map<Long, Long> productCounts = loadProductCounts(brandIds, admin, visibility);
    if (!includePreview) {
      return brandPage.map(
          brand -> brandMapper.toItem(brand, productCounts.getOrDefault(brand.getId(), 0L)));
    }

    Map<Long, List<BrandResponse.CategoryLine>> categoryLinesByBrandId =
        loadCategoryLines(brandIds, visibility);
    Map<Long, List<BrandResponse.PreviewProduct>> previewProductsByBrandId =
        loadPreviewProducts(brandIds, visibility);

    return brandPage.map(
        brand -> brandMapper.toItem(
            brand,
            productCounts.getOrDefault(brand.getId(), 0L),
            categoryLinesByBrandId.getOrDefault(brand.getId(), List.of()),
            previewProductsByBrandId.getOrDefault(brand.getId(), List.of())));
  }

  @Transactional(readOnly = true)
  public BrandResponse.Item getById(UUID publicId) {
    boolean admin = isAdmin();
    Brand brand = brandRepository
        .findByPublicIdAndDeletedAtIsNull(publicId)
        .orElseThrow(() -> new AppException(ErrorCode.BRAND_NOT_FOUND));
    return toVisibleItem(brand, admin);
  }

  @Transactional(readOnly = true)
  public BrandResponse.Item getBySlug(String slug) {
    boolean admin = isAdmin();
    Brand brand = brandRepository
        .findBySlugAndDeletedAtIsNull(slug)
        .orElseThrow(() -> new AppException(ErrorCode.BRAND_NOT_FOUND));
    return toVisibleItem(brand, admin);
  }

  public BrandResponse.Item create(BrandRequest.SaveBrand request) {
    NormalizedBrandInput input = normalizeInput(request, true);
    for (int attempt = 0; attempt < MAX_SLUG_RETRIES; attempt++) {
      Brand brand = new Brand();
      brand.setName(input.name());
      brand.setSlug(slugGenerator.generateUnique(input.name(), brandRepository::existsBySlug));
      brand.setLogoUrl(input.logoUrl());
      brand.setInfo(input.info());
      brand.setMetaTitle(input.metaTitle());
      brand.setMetaDescription(input.metaDescription());
      brand.setStatus(input.status());
      try {
        Brand saved = brandRepository.saveAndFlush(brand);
        return brandMapper.toItem(saved, 0L);
      } catch (DataIntegrityViolationException exception) {
        if (attempt == MAX_SLUG_RETRIES - 1) {
          throw new AppException(
              ErrorCode.CONFLICT,
              "Không thể tạo đường dẫn thương hiệu duy nhất, vui lòng thử lại");
        }
      }
    }
    throw new AppException(
        ErrorCode.CONFLICT,
        "Không thể tạo đường dẫn thương hiệu duy nhất, vui lòng thử lại");
  }

  @Transactional
  public BrandResponse.Item update(UUID publicId, BrandRequest.SaveBrand request) {
    NormalizedBrandInput input = normalizeInput(request, false);
    Brand brand = brandRepository
        .findByPublicIdAndDeletedAtIsNull(publicId)
        .orElseThrow(() -> new AppException(ErrorCode.BRAND_NOT_FOUND));
    brand.setName(input.name());
    brand.setLogoUrl(input.logoUrl());
    brand.setInfo(input.info());
    brand.setMetaTitle(input.metaTitle());
    brand.setMetaDescription(input.metaDescription());
    brand.setStatus(input.status());
    brand.setUpdatedAt(Instant.now());
    Brand saved = brandRepository.saveAndFlush(brand);
    long productCount = productRepository.countByBrandIdAndDeletedAtIsNull(saved.getId());
    return brandMapper.toItem(saved, productCount);
  }

  @Transactional
  public void delete(UUID publicId) {
    Brand brand = brandRepository
        .findByPublicIdAndDeletedAtIsNull(publicId)
        .orElseThrow(() -> new AppException(ErrorCode.BRAND_NOT_FOUND));
    long linkedProducts = productRepository.countByBrandIdAndDeletedAtIsNull(brand.getId());
    if (linkedProducts > 0) {
      throw new AppException(
          ErrorCode.BRAND_IN_USE,
          "Không thể xóa thương hiệu vì vẫn còn " + linkedProducts + " sản phẩm đang liên kết");
    }
    Instant now = Instant.now();
    brand.setDeletedAt(now);
    brand.setUpdatedAt(now);
    brandRepository.save(brand);
  }

  private Page<Brand> fetchBrandPage(
      String normalizedQuery,
      StatusEnum effectiveStatus,
      List<Long> matchedCategoryIds,
      boolean sortByProductCountDesc,
      Sort sort,
      boolean admin,
      CategoryVisibilityContext visibility,
      int page,
      int size) {
    if (!sortByProductCountDesc) {
      return brandRepository.findAll(
          BrandSpecifications.filter(normalizedQuery, effectiveStatus, matchedCategoryIds, !admin),
          PageRequest.of(page, size, sort));
    }

    PageRequest unsortedPageable = PageRequest.of(page, size);
    String queryPattern = BrandSpecifications.toQueryPattern(normalizedQuery);
    if (admin) {
      String statusName = effectiveStatus == null ? null : effectiveStatus.name();
      return matchedCategoryIds == null
          ? brandRepository.findAdminOrderByProductCountDesc(queryPattern, statusName, unsortedPageable)
          : brandRepository.findAdminByCategoryOrderByProductCountDesc(
              queryPattern, statusName, matchedCategoryIds, unsortedPageable);
    }

    List<Long> visibleCategoryIds = visibility.visibleCategoryIds();
    if (visibleCategoryIds.isEmpty()) {
      return brandRepository.findAll(
          BrandSpecifications.filter(normalizedQuery, effectiveStatus, matchedCategoryIds, true),
          PageRequest.of(page, size, Sort.by(Sort.Order.asc("name"), Sort.Order.asc("id"))));
    }

    return matchedCategoryIds == null
        ? brandRepository.findPublicOrderByProductCountDesc(
            queryPattern, visibleCategoryIds, unsortedPageable)
        : brandRepository.findPublicByCategoryOrderByProductCountDesc(
            queryPattern, visibleCategoryIds, matchedCategoryIds, unsortedPageable);
  }

  private BrandResponse.Item toVisibleItem(Brand brand, boolean admin) {
    if (!admin && !brand.visible()) {
      throw new AppException(ErrorCode.BRAND_NOT_FOUND);
    }
    long productCount;
    if (admin) {
      productCount = productRepository.countByBrandIdAndDeletedAtIsNull(brand.getId());
    } else {
      List<Long> visibleCategoryIds = loadCategoryVisibilityContext().visibleCategoryIds();
      productCount = visibleCategoryIds.isEmpty()
          ? 0L
          : productRepository.countByBrandIdAndStatusAndDeletedAtIsNullAndCategoryIdIn(
              brand.getId(), StatusEnum.ACTIVE, visibleCategoryIds);
    }
    return brandMapper.toItem(brand, productCount);
  }

  private Map<Long, Long> loadProductCounts(
      List<Long> brandIds, boolean admin, CategoryVisibilityContext visibility) {
    if (brandIds.isEmpty()) {
      return Map.of();
    }
    List<ProductRepository.BrandProductCount> rows;
    if (admin) {
      rows = productRepository.countActiveAndInactiveByBrandIds(brandIds);
    } else if (visibility.visibleCategoryIds().isEmpty()) {
      return Map.of();
    } else {
      rows = productRepository.countByBrandIdsAndStatusAndCategoryIds(
          brandIds, StatusEnum.ACTIVE, visibility.visibleCategoryIds());
    }
    return rows.stream()
        .collect(
            Collectors.toMap(
                ProductRepository.BrandProductCount::getBrandId,
                ProductRepository.BrandProductCount::getProductCount));
  }

  private Map<Long, List<BrandResponse.CategoryLine>> loadCategoryLines(
      List<Long> brandIds, CategoryVisibilityContext visibility) {
    if (brandIds.isEmpty() || visibility.visibleCategoryIds().isEmpty()) {
      return Map.of();
    }
    List<ProductRepository.BrandCategoryRow> rows = productRepository
        .findPublicDistinctBrandCategoryIds(brandIds, visibility.visibleCategoryIds());
    if (rows.isEmpty()) {
      return Map.of();
    }

    Map<Long, Map<Long, Category>> rootsByBrandId = new HashMap<>();
    for (ProductRepository.BrandCategoryRow row : rows) {
      Category category = visibility.categoryById().get(row.getCategoryId());
      Long rootId = resolveRootCategoryId(category);
      Category root = rootId == null ? null : visibility.categoryById().get(rootId);
      if (root == null || !visibility.visibleCategoryIdSet().contains(root.getId())) {
        continue;
      }
      rootsByBrandId
          .computeIfAbsent(row.getBrandId(), ignored -> new LinkedHashMap<>())
          .putIfAbsent(root.getId(), root);
    }

    Map<Long, List<BrandResponse.CategoryLine>> result = new HashMap<>();
    for (Map.Entry<Long, Map<Long, Category>> entry : rootsByBrandId.entrySet()) {
      List<BrandResponse.CategoryLine> lines = entry.getValue().values().stream()
          .sorted(CATEGORY_LINE_ORDER)
          .map(root -> new BrandResponse.CategoryLine(root.getSlug(), root.getName()))
          .toList();
      result.put(entry.getKey(), lines);
    }
    return result;
  }

  private Map<Long, List<BrandResponse.PreviewProduct>> loadPreviewProducts(
      List<Long> brandIds, CategoryVisibilityContext visibility) {
    if (brandIds.isEmpty() || visibility.visibleCategoryIds().isEmpty()) {
      return Map.of();
    }
    List<ProductRepository.BrandPreviewProductRow> rows = productRepository
        .findPublicPreviewProductsByBrandIds(
            brandIds, visibility.visibleCategoryIds(), PREVIEW_PRODUCT_LIMIT);
    if (rows.isEmpty()) {
      return Map.of();
    }

    Map<Long, List<BrandResponse.PreviewProduct>> result = new HashMap<>();
    for (ProductRepository.BrandPreviewProductRow row : rows) {
      List<BrandResponse.PreviewProduct> brandPreviews =
          result.computeIfAbsent(row.getBrandId(), ignored -> new ArrayList<>(PREVIEW_PRODUCT_LIMIT));
      if (brandPreviews.size() >= PREVIEW_PRODUCT_LIMIT) {
        continue;
      }
      long minPrice = row.getMinPrice() == null ? 0L : row.getMinPrice().longValue();
      boolean inStock = row.getInStock() != null && row.getInStock().longValue() > 0L;
      brandPreviews.add(
          new BrandResponse.PreviewProduct(
              UUID.fromString(row.getPublicId()),
              row.getSlug(),
              row.getName(),
              row.getThumbnailUrl(),
              minPrice,
              inStock));
    }
    return result;
  }

  private CategoryVisibilityContext loadCategoryVisibilityContext() {
    List<Category> allCategories = categoryRepository.findAllByDeletedAtIsNull();
    if (allCategories.isEmpty()) {
      return new CategoryVisibilityContext(List.of(), Map.of(), List.of(), List.of(), Set.of());
    }
    Map<Long, Category> categoryById = allCategories.stream()
        .collect(Collectors.toMap(Category::getId, Function.identity()));
    List<Category> visibleCategories = allCategories.stream()
        .filter(category -> isCategoryVisibleWithAncestors(category, categoryById))
        .toList();
    List<Long> visibleCategoryIds = visibleCategories.stream().map(Category::getId).toList();
    Set<Long> visibleCategoryIdSet = new LinkedHashSet<>(visibleCategoryIds);
    return new CategoryVisibilityContext(
        allCategories, categoryById, visibleCategories, visibleCategoryIds, visibleCategoryIdSet);
  }

  private static List<Long> resolveMatchedCategoryIds(
      String categorySlug, boolean admin, CategoryVisibilityContext visibility) {
    List<Category> candidatePool = admin ? visibility.allCategories() : visibility.visibleCategories();
    Optional<Category> targetOpt = candidatePool.stream()
        .filter(category -> Objects.equals(category.getSlug(), categorySlug))
        .findFirst();
    if (targetOpt.isEmpty()) {
      return List.of();
    }
    Category target = targetOpt.get();
    String targetPath = target.getPath();
    if (targetPath == null || targetPath.isBlank()) {
      return List.of(target.getId());
    }
    List<Long> matched = candidatePool.stream()
        .filter(category -> category.getPath() != null && category.getPath().startsWith(targetPath))
        .map(Category::getId)
        .toList();
    return matched.isEmpty() ? List.of(target.getId()) : matched;
  }

  private static boolean isCategoryVisibleWithAncestors(
      Category category, Map<Long, Category> categoryById) {
    if (!category.visible()) {
      return false;
    }
    for (Long ancestorId : category.ancestorInternalIds()) {
      Category ancestor = categoryById.get(ancestorId);
      if (ancestor == null || !ancestor.visible()) {
        return false;
      }
    }
    return true;
  }

  private static Long resolveRootCategoryId(Category category) {
    if (category == null) {
      return null;
    }
    List<Long> ancestors = category.ancestorInternalIds();
    if (!ancestors.isEmpty()) {
      return ancestors.get(0);
    }
    return category.getId();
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

  private static String normalizeCategorySlug(String categorySlug) {
    if (categorySlug == null || categorySlug.isBlank()) {
      return null;
    }
    String trimmed = categorySlug.trim();
    if (trimmed.length() > MAX_CATEGORY_SLUG_LENGTH) {
      throw AppException.validation("Slug danh mục tối đa 150 ký tự");
    }
    return trimmed;
  }

  private static String normalizeSortKey(String sortParam) {
    if (sortParam == null || sortParam.isBlank()) {
      return "name,asc";
    }
    return sortParam.trim();
  }

  private static Sort resolveSort(String sortKey) {
    Sort sort = ALLOWED_SORTS.get(sortKey);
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
      throw AppException.validation("Trạng thái lọc chỉ chấp nhận ACTIVE hoặc INACTIVE");
    }
  }

  private static NormalizedBrandInput normalizeInput(
      BrandRequest.SaveBrand request, boolean creating) {
    String name = normalizeOptional(request.name());
    if (name == null || name.length() > 120) {
      throw AppException.validation("Tên thương hiệu không hợp lệ");
    }
    String logoUrl = normalizeOptional(request.logoUrl());
    if (logoUrl != null && (logoUrl.length() > 255 || !SAFE_LOGO_URL.matcher(logoUrl).matches())) {
      throw AppException.validation(
          "Đường dẫn logo phải bắt đầu bằng http://, https:// hoặc / và tối đa 255 ký tự");
    }
    String info = normalizeOptional(request.info());
    if (info != null && info.length() > 5000) {
      throw AppException.validation("Mô tả thương hiệu tối đa 5000 ký tự");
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
        throw AppException.validation("Trạng thái thương hiệu không được để trống");
      }
    }
    return new NormalizedBrandInput(name, logoUrl, info, metaTitle, metaDescription, status);
  }

  private static String normalizeOptional(String value) {
    if (value == null) {
      return null;
    }
    String trimmed = value.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }

  private record CategoryVisibilityContext(
      List<Category> allCategories,
      Map<Long, Category> categoryById,
      List<Category> visibleCategories,
      List<Long> visibleCategoryIds,
      Set<Long> visibleCategoryIdSet) {
  }

  private record NormalizedBrandInput(
      String name,
      String logoUrl,
      String info,
      String metaTitle,
      String metaDescription,
      StatusEnum status) {
  }
}
