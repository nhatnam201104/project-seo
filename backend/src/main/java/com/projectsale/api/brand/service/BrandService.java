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
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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
  private static final Pattern SAFE_LOGO_URL = Pattern.compile("^(https?://|/)\\S*$");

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
    if ((categoryParam != null && !categoryParam.isBlank())
        || includePreview
        || "productCount,desc".equals(sortParam == null ? null : sortParam.trim())) {
      throw new UnsupportedOperationException("NOT_IMPLEMENTED");
    }
    return list(query, statusParam, sortParam, page, size);
  }

  @Transactional(readOnly = true)
  public Page<BrandResponse.Item> list(
      String query, String statusParam, String sortParam, int page, int size) {
    validatePagination(page, size);
    String normalizedQuery = normalizeQuery(query);
    Sort sort = resolveSort(sortParam);
    boolean admin = isAdmin();
    StatusEnum effectiveStatus = resolveFilterStatus(admin, statusParam);

    Page<Brand> brandPage = brandRepository.findAll(
        BrandSpecifications.filter(normalizedQuery, effectiveStatus),
        PageRequest.of(page, size, sort));

    if (brandPage.isEmpty()) {
      return brandPage.map(brand -> brandMapper.toItem(brand, 0L));
    }

    List<Long> brandIds = brandPage.getContent().stream().map(Brand::getId).toList();
    Map<Long, Long> productCounts = loadProductCounts(brandIds, admin);
    return brandPage.map(
        brand -> brandMapper.toItem(brand, productCounts.getOrDefault(brand.getId(), 0L)));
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

  private BrandResponse.Item toVisibleItem(Brand brand, boolean admin) {
    if (!admin && !brand.visible()) {
      throw new AppException(ErrorCode.BRAND_NOT_FOUND);
    }
    long productCount = admin
        ? productRepository.countByBrandIdAndDeletedAtIsNull(brand.getId())
        : productRepository.countByBrandIdAndStatusAndDeletedAtIsNull(
            brand.getId(), StatusEnum.ACTIVE);
    return brandMapper.toItem(brand, productCount);
  }

  private Map<Long, Long> loadProductCounts(List<Long> brandIds, boolean admin) {
    List<ProductRepository.BrandProductCount> rows = admin
        ? productRepository.countActiveAndInactiveByBrandIds(brandIds)
        : productRepository.countByBrandIdsAndStatus(brandIds, StatusEnum.ACTIVE);
    return rows.stream()
        .collect(
            Collectors.toMap(
                ProductRepository.BrandProductCount::getBrandId,
                ProductRepository.BrandProductCount::getProductCount));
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

  private record NormalizedBrandInput(
      String name,
      String logoUrl,
      String info,
      String metaTitle,
      String metaDescription,
      StatusEnum status) {
  }
}
