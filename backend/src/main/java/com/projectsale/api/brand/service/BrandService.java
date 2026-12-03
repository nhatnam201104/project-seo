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
import java.text.Collator;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BrandService {

  private static final String ADMIN_AUTHORITY = "ROLE_ADMIN";
  private static final int MAX_QUERY_LENGTH = 120;
  private static final int MIN_PAGE_SIZE = 1;
  private static final int MAX_PAGE_SIZE = 100;
  private static final int MAX_SLUG_RETRIES = 3;
  private static final int MAX_PREVIEW_PRODUCTS = 3;
  private static final String DEFAULT_SORT_KEY = "name,asc";
  private static final String PRODUCT_COUNT_DESC_SORT = "productCount,desc";
  private static final List<Long> DUMMY_FILTER_IDS = List.of(-1L);
  private static final Pattern SAFE_LOGO_URL = Pattern.compile("^(https?://|/)\\S*$");

  private static final Map<String, Sort> ALLOWED_SORTS = Map.of(
      "name,asc", Sort.by(Sort.Order.asc("name"), Sort.Order.asc("id")),
      "name,desc", Sort.by(Sort.Order.desc("name"), Sort.Order.desc("id")),
      "createdAt,desc", Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")),
      "createdAt,asc", Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id")),
      "updatedAt,desc", Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id")),
      "updatedAt,asc", Sort.by(Sort.Order.asc("updatedAt"), Sort.Order.asc("id")));

  private final BrandRepository brandRepository;
  private final ProductRepository productRepository;
  private final CategoryRepository categoryRepository;
  private final BrandSlugGenerator slugGenerator;
  private final BrandMapper brandMapper;

  @Autowired
  public BrandService(
      BrandRepository brandRepository,
      ProductRepository productRepository,
      CategoryRepository categoryRepository,
      BrandSlugGenerator slugGenerator,
      BrandMapper brandMapper) {
    this.brandRepository = brandRepository;
    this.productRepository = productRepository;
    this.categoryRepository = categoryRepository;
    this.slugGenerator = slugGenerator;
    this.brandMapper = brandMapper;
  }

  public BrandService(
      BrandRepository brandRepository,
      ProductRepository productRepository,
      BrandSlugGenerator slugGenerator,
      BrandMapper brandMapper) {
    this(brandRepository, productRepository, null, slugGenerator, brandMapper);
  }

  @Transactional(readOnly = true)
  public Page<BrandResponse.Item> list(
      String query,
      String statusParam,
      String categoryParam,
      String sortParam,
      boolean includePreview,
      int page,
      int size) {
    validatePagination(page, size);
    String normalizedQuery = normalizeBoundedParam(query, "Từ khóa tìm kiếm tối đa 120 ký tự");
    String normalizedCategory = normalizeBoundedParam(categoryParam, "Slug danh mục lọc tối đa 120 ký tự");
    String sortKey = resolveSortKey(sortParam);
    boolean admin = isAdmin();
    StatusEnum effectiveStatus = resolveFilterStatus(admin, statusParam);

    if (categoryRepository == null) {
      if (normalizedCategory != null || PRODUCT_COUNT_DESC_SORT.equals(sortKey) || includePreview) {
        return Page.empty(PageRequest.of(page, size));
      }
      return listWithLegacyCounts(
          normalizedQuery, effectiveStatus, ALLOWED_SORTS.get(sortKey), page, size, admin);
    }

    if (admin
        && normalizedCategory == null
        && !includePreview
        && !PRODUCT_COUNT_DESC_SORT.equals(sortKey)) {
      return listWithLegacyCounts(
          normalizedQuery, effectiveStatus, ALLOWED_SORTS.get(sortKey), page, size, true);
    }

    CategoryVisibilitySnapshot visibility = loadCategoryVisibility();
    List<Long> filterCategoryIds = null;
    if (normalizedCategory != null) {
      filterCategoryIds = resolveFilterCategoryIds(normalizedCategory, visibility);
      if (filterCategoryIds.isEmpty()) {
        return Page.empty(PageRequest.of(page, size));
      }
      if (effectiveStatus == null) {
        effectiveStatus = StatusEnum.ACTIVE;
      }
    }

    boolean publicCountOnly = !admin || normalizedCategory != null;
    BrandPageWithCounts pageWithCounts = loadBrandPageWithCounts(
        normalizedQuery,
        effectiveStatus,
        filterCategoryIds,
        sortKey,
        page,
        size,
        publicCountOnly,
        visibility);

    Page<Brand> brandPage = pageWithCounts.brandPage();
    if (brandPage.isEmpty()) {
      return brandPage.map(brand -> brandMapper.toItem(brand, 0L));
    }

    Map<Long, Long> productCounts = pageWithCounts.productCounts();
    if (!includePreview) {
      return brandPage.map(
          brand -> brandMapper.toItem(brand, productCounts.getOrDefault(brand.getId(), 0L)));
    }

    List<Long> brandIds = brandPage.getContent().stream().map(Brand::getId).toList();
    Map<Long, List<BrandResponse.CategoryLine>> categoryLinesByBrand =
        loadCategoryLines(brandIds, visibility);
    Map<Long, List<BrandResponse.PreviewProduct>> previewProductsByBrand =
        loadPreviewProducts(brandIds, visibility.visibleCategoryIds());

    return brandPage.map(brand -> brandMapper.toItem(
        brand,
        productCounts.getOrDefault(brand.getId(), 0L),
        categoryLinesByBrand.getOrDefault(brand.getId(), List.of()),
        previewProductsByBrand.getOrDefault(brand.getId(), List.of())));
  }

  @Transactional(readOnly = true)
  public Page<BrandResponse.Item> list(
      String query, String statusParam, String sortParam, int page, int size) {
    return list(query, statusParam, null, sortParam, false, page, size);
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

  private Page<BrandResponse.Item> listWithLegacyCounts(
      String query, StatusEnum status, Sort sort, int page, int size, boolean admin) {
    Page<Brand> brandPage = brandRepository.findAll(
        BrandSpecifications.filter(query, status),
        PageRequest.of(page, size, sort));
    if (brandPage.isEmpty()) {
      return brandPage.map(brand -> brandMapper.toItem(brand, 0L));
    }
    List<Long> brandIds = brandPage.getContent().stream().map(Brand::getId).toList();
    Map<Long, Long> productCounts = loadLegacyProductCounts(brandIds, admin);
    return brandPage.map(
        brand -> brandMapper.toItem(brand, productCounts.getOrDefault(brand.getId(), 0L)));
  }

  private BrandPageWithCounts loadBrandPageWithCounts(
      String normalizedQuery,
      StatusEnum effectiveStatus,
      List<Long> filterCategoryIds,
      String sortKey,
      int page,
      int size,
      boolean publicCountOnly,
      CategoryVisibilitySnapshot visibility) {
    if (PRODUCT_COUNT_DESC_SORT.equals(sortKey)
        && (!publicCountOnly || !visibility.visibleCategoryIds().isEmpty())) {
      return loadSortedByProductCountPage(
          normalizedQuery,
          effectiveStatus,
          filterCategoryIds,
          page,
          size,
          publicCountOnly,
          visibility.visibleCategoryIds());
    }

    Sort effectiveSort = PRODUCT_COUNT_DESC_SORT.equals(sortKey)
        ? ALLOWED_SORTS.get(DEFAULT_SORT_KEY)
        : ALLOWED_SORTS.get(sortKey);
    Page<Brand> brandPage = brandRepository.findAll(
        BrandSpecifications.filter(normalizedQuery, effectiveStatus, filterCategoryIds),
        PageRequest.of(page, size, effectiveSort));
    if (brandPage.isEmpty()) {
      return new BrandPageWithCounts(brandPage, Map.of());
    }
    List<Long> brandIds = brandPage.getContent().stream().map(Brand::getId).toList();
    Map<Long, Long> productCounts;
    if (!publicCountOnly) {
      productCounts = loadLegacyProductCounts(brandIds, true);
    } else if (visibility.visibleCategoryIds().isEmpty()) {
      productCounts = Map.of();
    } else {
      productCounts = loadPublicProductCounts(brandIds, visibility.visibleCategoryIds());
    }
    return new BrandPageWithCounts(brandPage, productCounts);
  }

  private BrandPageWithCounts loadSortedByProductCountPage(
      String normalizedQuery,
      StatusEnum effectiveStatus,
      List<Long> filterCategoryIds,
      int page,
      int size,
      boolean publicCountOnly,
      List<Long> visibleCategoryIds) {
    PageRequest pageable = PageRequest.of(page, size);
    boolean hasStatus = effectiveStatus != null;
    StatusEnum statusArg = hasStatus ? effectiveStatus : StatusEnum.ACTIVE;
    boolean hasQuery = normalizedQuery != null;
    String likePattern =
        hasQuery ? "%" + escapeLikeBang(normalizedQuery.toLowerCase(Locale.ROOT)) + "%" : "";
    boolean hasCategoryFilter = filterCategoryIds != null && !filterCategoryIds.isEmpty();
    List<Long> filterCategoryIdsArg = hasCategoryFilter ? filterCategoryIds : DUMMY_FILTER_IDS;
    List<Long> visibleCategoryIdsArg =
        visibleCategoryIds.isEmpty() ? DUMMY_FILTER_IDS : visibleCategoryIds;

    List<Object[]> rows = brandRepository.findBrandsSortedByProductCountDesc(
        publicCountOnly,
        visibleCategoryIdsArg,
        hasStatus,
        statusArg,
        hasQuery,
        likePattern,
        hasCategoryFilter,
        filterCategoryIdsArg,
        pageable);

    List<Brand> brands = new ArrayList<>(rows.size());
    Map<Long, Long> productCounts = new HashMap<>(rows.size());
    for (Object[] row : rows) {
      Brand brand = (Brand) row[0];
      long count = row[1] == null ? 0L : ((Number) row[1]).longValue();
      brands.add(brand);
      productCounts.put(brand.getId(), count);
    }

    Page<Brand> brandPage = PageableExecutionUtils.getPage(
        brands,
        pageable,
        () -> brandRepository.countBrandsForFilter(
            hasStatus,
            statusArg,
            hasQuery,
            likePattern,
            hasCategoryFilter,
            filterCategoryIdsArg));
    return new BrandPageWithCounts(brandPage, productCounts);
  }

  private BrandResponse.Item toVisibleItem(Brand brand, boolean admin) {
    if (!admin && !brand.visible()) {
      throw new AppException(ErrorCode.BRAND_NOT_FOUND);
    }
    long productCount;
    if (admin) {
      productCount = productRepository.countByBrandIdAndDeletedAtIsNull(brand.getId());
    } else if (categoryRepository == null) {
      productCount = productRepository.countByBrandIdAndStatusAndDeletedAtIsNull(
          brand.getId(), StatusEnum.ACTIVE);
    } else {
      CategoryVisibilitySnapshot visibility = loadCategoryVisibility();
      productCount = visibility.visibleCategoryIds().isEmpty()
          ? 0L
          : productRepository.countPublicProductsByBrandIdAndVisibleCategoryIds(
              brand.getId(), visibility.visibleCategoryIds());
    }
    return brandMapper.toItem(brand, productCount);
  }

  private CategoryVisibilitySnapshot loadCategoryVisibility() {
    List<Category> allCategories = categoryRepository.findAllByDeletedAtIsNull();
    if (allCategories.isEmpty()) {
      return new CategoryVisibilitySnapshot(Map.of(), List.of(), List.of());
    }
    Map<Long, Category> categoryById = allCategories.stream()
        .collect(Collectors.toMap(Category::getId, Function.identity()));
    List<Category> visibleCategories = allCategories.stream()
        .filter(category -> isCategoryVisibleWithAncestors(category, categoryById))
        .toList();
    List<Long> visibleCategoryIds = visibleCategories.stream()
        .map(Category::getId)
        .toList();
    return new CategoryVisibilitySnapshot(categoryById, visibleCategories, visibleCategoryIds);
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

  private static List<Long> resolveFilterCategoryIds(
      String categorySlug, CategoryVisibilitySnapshot visibility) {
    Category target = visibility.visibleCategories().stream()
        .filter(category -> categorySlug.equals(category.getSlug()))
        .findFirst()
        .orElse(null);
    if (target == null || target.getPath() == null) {
      return List.of();
    }
    String prefix = target.getPath();
    return visibility.visibleCategories().stream()
        .filter(category -> category.getPath() != null && category.getPath().startsWith(prefix))
        .map(Category::getId)
        .toList();
  }

  private Map<Long, Long> loadLegacyProductCounts(List<Long> brandIds, boolean admin) {
    List<ProductRepository.BrandProductCount> rows = admin
        ? productRepository.countActiveAndInactiveByBrandIds(brandIds)
        : productRepository.countByBrandIdsAndStatus(brandIds, StatusEnum.ACTIVE);
    return toBrandCountMap(rows);
  }

  private Map<Long, Long> loadPublicProductCounts(
      List<Long> brandIds, List<Long> visibleCategoryIds) {
    if (brandIds.isEmpty() || visibleCategoryIds.isEmpty()) {
      return Map.of();
    }
    return toBrandCountMap(
        productRepository.countPublicProductsByBrandIdsAndVisibleCategoryIds(
            brandIds, visibleCategoryIds));
  }

  private static Map<Long, Long> toBrandCountMap(List<ProductRepository.BrandProductCount> rows) {
    return rows.stream()
        .collect(
            Collectors.toMap(
                ProductRepository.BrandProductCount::getBrandId,
                ProductRepository.BrandProductCount::getProductCount));
  }

  private Map<Long, List<BrandResponse.CategoryLine>> loadCategoryLines(
      List<Long> brandIds, CategoryVisibilitySnapshot visibility) {
    if (brandIds.isEmpty() || visibility.visibleCategoryIds().isEmpty()) {
      return Map.of();
    }
    Map<Long, Map<Long, Category>> rootsByBrand = new HashMap<>();
    for (ProductRepository.BrandCategoryRow row :
        productRepository.findPublicBrandCategoryPairs(brandIds, visibility.visibleCategoryIds())) {
      Category category = visibility.categoryById().get(row.getCategoryId());
      if (category == null) {
        continue;
      }
      List<Long> ancestors = category.ancestorInternalIds();
      Long rootId = ancestors.isEmpty() ? category.getId() : ancestors.get(0);
      Category rootCategory = visibility.categoryById().get(rootId);
      if (rootCategory != null && rootCategory.visible()) {
        rootsByBrand
            .computeIfAbsent(row.getBrandId(), ignored -> new HashMap<>())
            .putIfAbsent(rootCategory.getId(), rootCategory);
      }
    }
    Collator viCollator = Collator.getInstance(Locale.forLanguageTag("vi-VN"));
    Comparator<Category> comparator = Comparator
        .comparing((Category category) -> category.getName() == null ? "" : category.getName(), viCollator)
        .thenComparing(Category::getSlug, Comparator.nullsLast(String::compareTo));

    Map<Long, List<BrandResponse.CategoryLine>> result = new HashMap<>(rootsByBrand.size());
    for (Map.Entry<Long, Map<Long, Category>> entry : rootsByBrand.entrySet()) {
      List<BrandResponse.CategoryLine> lines = entry.getValue().values().stream()
          .sorted(comparator)
          .map(root -> new BrandResponse.CategoryLine(root.getSlug(), root.getName()))
          .toList();
      result.put(entry.getKey(), lines);
    }
    return result;
  }

  private Map<Long, List<BrandResponse.PreviewProduct>> loadPreviewProducts(
      List<Long> brandIds, List<Long> visibleCategoryIds) {
    if (brandIds.isEmpty() || visibleCategoryIds.isEmpty()) {
      return Map.of();
    }
    Map<Long, List<BrandResponse.PreviewProduct>> result = new HashMap<>();
    for (ProductRepository.BrandPreviewProductRow row :
        productRepository.findPublicPreviewProductsByBrandIds(brandIds, visibleCategoryIds)) {
      long minPrice = row.getMinPrice() == null ? 0L : row.getMinPrice().longValue();
      boolean inStock = row.getInStock() != null && row.getInStock() > 0;
      BrandResponse.PreviewProduct preview = new BrandResponse.PreviewProduct(
          UUID.fromString(row.getProductPublicId()),
          row.getSlug(),
          row.getName(),
          row.getPrimaryImageUrl(),
          minPrice,
          inStock);
      List<BrandResponse.PreviewProduct> items =
          result.computeIfAbsent(row.getBrandId(), ignored -> new ArrayList<>(MAX_PREVIEW_PRODUCTS));
      if (items.size() < MAX_PREVIEW_PRODUCTS) {
        items.add(preview);
      }
    }
    return result;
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

  private static String normalizeBoundedParam(String value, String lengthErrorMessage) {
    if (value == null || value.isBlank()) {
      return null;
    }
    String trimmed = value.trim();
    if (trimmed.length() > MAX_QUERY_LENGTH) {
      throw AppException.validation(lengthErrorMessage);
    }
    return trimmed;
  }

  private static String resolveSortKey(String sortParam) {
    if (sortParam == null || sortParam.isBlank()) {
      return DEFAULT_SORT_KEY;
    }
    String trimmed = sortParam.trim();
    if (PRODUCT_COUNT_DESC_SORT.equals(trimmed) || ALLOWED_SORTS.containsKey(trimmed)) {
      return trimmed;
    }
    throw AppException.validation("Tham số sắp xếp không hợp lệ");
  }

  private static String escapeLikeBang(String raw) {
    return raw
        .replace("!", "!!")
        .replace("%", "!%")
        .replace("_", "!_");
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

  private record BrandPageWithCounts(
      Page<Brand> brandPage,
      Map<Long, Long> productCounts) {
  }

  private record CategoryVisibilitySnapshot(
      Map<Long, Category> categoryById,
      List<Category> visibleCategories,
      List<Long> visibleCategoryIds) {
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
