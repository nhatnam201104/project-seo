package com.projectsale.api.category.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.projectsale.api.category.dto.CategoryRequest;
import com.projectsale.api.category.dto.CategoryResponse;
import com.projectsale.api.category.mapper.CategoryMapper;
import com.projectsale.api.category.repository.CategoryRepository;
import com.projectsale.api.product.repository.ProductRepository;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import com.projectsale.entity.Category;
import com.projectsale.enums.StatusEnum;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.support.TransactionOperations;

class CategoryServiceTest {

  private CategoryRepository categoryRepository;
  private ProductRepository productRepository;
  private CategoryService categoryService;

  @BeforeEach
  void setUp() {
    categoryRepository = mock(CategoryRepository.class);
    productRepository = mock(ProductRepository.class);
    categoryService = new CategoryService(
        categoryRepository,
        productRepository,
        new CategorySlugGenerator(),
        new CategoryMapper(),
        TransactionOperations.withoutTransaction());
    SecurityContextHolder.clearContext();
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @SuppressWarnings("unchecked")
  void listForGuestForcesActiveScopeResolvesParentIdsAndCountsActiveProductsInBatch() {
    Category root = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    Category child = category(5L, "/1/5/", "Kính râm", "kinh-ram", StatusEnum.ACTIVE);
    when(categoryRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(child)));
    when(categoryRepository.findAllByIdIn(Set.of(1L))).thenReturn(List.of(root));
    ProductRepository.CategoryProductCount row = mock(ProductRepository.CategoryProductCount.class);
    when(row.getCategoryId()).thenReturn(5L);
    when(row.getProductCount()).thenReturn(9L);
    when(productRepository.countByCategoryIdsAndStatus(List.of(5L), StatusEnum.ACTIVE))
        .thenReturn(List.of(row));

    Page<CategoryResponse.Item> result = categoryService.list(null, "INACTIVE", "name,asc", 0, 20);

    assertThat(result.getContent()).hasSize(1);
    CategoryResponse.Item item = result.getContent().get(0);
    assertThat(item.slug()).isEqualTo("kinh-ram");
    assertThat(item.parentId()).isEqualTo(root.getPublicId());
    assertThat(item.depth()).isEqualTo(2);
    assertThat(item.productCount()).isEqualTo(9L);
    verify(productRepository).countByCategoryIdsAndStatus(List.of(5L), StatusEnum.ACTIVE);
    verify(productRepository, never()).countActiveAndInactiveByCategoryIds(any());
  }

  @Test
  @SuppressWarnings("unchecked")
  void listForGuestWithRootOnlyPageReturnsNullParentIdWithoutParentLookup() {
    Category root = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    when(categoryRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(root)));
    ProductRepository.CategoryProductCount row = mock(ProductRepository.CategoryProductCount.class);
    when(row.getCategoryId()).thenReturn(1L);
    when(row.getProductCount()).thenReturn(4L);
    when(productRepository.countByCategoryIdsAndStatus(List.of(1L), StatusEnum.ACTIVE))
        .thenReturn(List.of(row));

    Page<CategoryResponse.Item> result = categoryService.list(null, null, null, 0, 20);

    assertThat(result.getContent()).hasSize(1);
    CategoryResponse.Item item = result.getContent().get(0);
    assertThat(item.slug()).isEqualTo("mat-kinh");
    assertThat(item.parentId()).isNull();
    assertThat(item.depth()).isEqualTo(1);
    assertThat(item.productCount()).isEqualTo(4L);
    verify(categoryRepository, never()).findAllByIdIn(any());
    verify(productRepository).countByCategoryIdsAndStatus(List.of(1L), StatusEnum.ACTIVE);
  }

  @Test
  @SuppressWarnings("unchecked")
  void listForAdminSupportsInactiveFilterAndCountsAllNonDeletedProducts() {
    authenticateAs("ROLE_ADMIN");
    Category hidden = category(2L, "/2/", "Phụ kiện cũ", "phu-kien-cu", StatusEnum.INACTIVE);
    when(categoryRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(hidden)));
    ProductRepository.CategoryProductCount row = mock(ProductRepository.CategoryProductCount.class);
    when(row.getCategoryId()).thenReturn(2L);
    when(row.getProductCount()).thenReturn(3L);
    when(productRepository.countActiveAndInactiveByCategoryIds(List.of(2L)))
        .thenReturn(List.of(row));

    Page<CategoryResponse.Item> result =
        categoryService.list("phu", "INACTIVE", "updatedAt,desc", 0, 10);

    assertThat(result.getContent()).hasSize(1);
    assertThat(result.getContent().get(0).parentId()).isNull();
    assertThat(result.getContent().get(0).depth()).isEqualTo(1);
    assertThat(result.getContent().get(0).status()).isEqualTo(StatusEnum.INACTIVE);
    assertThat(result.getContent().get(0).productCount()).isEqualTo(3L);
    verify(categoryRepository, never()).findAllByIdIn(any());
    verify(productRepository).countActiveAndInactiveByCategoryIds(List.of(2L));
  }

  @Test
  void listForAdminRejectsInvalidStatusSortPaginationAndQuery() {
    authenticateAs("ROLE_ADMIN");

    assertThatThrownBy(() -> categoryService.list(null, "PENDING", null, 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> categoryService.list(null, null, "slug,asc", 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> categoryService.list(null, null, "name,asc", -1, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> categoryService.list(null, null, "name,asc", 0, 101))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> categoryService.list("a".repeat(121), null, "name,asc", 0, 20))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);
  }

  @Test
  void treeForGuestHidesInactiveRootAndEntireSubtreeEvenWhenStatusInactiveRequested() {
    Category activeRoot = category(1L, "/1/", "Gọng kính", "gong-kinh", StatusEnum.ACTIVE);
    Category activeChildB = category(2L, "/1/2/", "Titan", "titan", StatusEnum.ACTIVE);
    Category activeChildA = category(3L, "/1/3/", "Axetat", "axetat", StatusEnum.ACTIVE);
    Category inactiveRoot = category(4L, "/4/", "Kính râm", "kinh-ram", StatusEnum.INACTIVE);
    Category activeChildOfInactive =
        category(5L, "/4/5/", "Kính râm nam", "kinh-ram-nam", StatusEnum.ACTIVE);
    Category activeGrandChildOfInactive =
        category(6L, "/4/5/6/", "Polarized", "polarized", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull())
        .thenReturn(List.of(
            activeRoot,
            activeChildB,
            activeChildA,
            inactiveRoot,
            activeChildOfInactive,
            activeGrandChildOfInactive));
    when(productRepository.countByCategoryIdsAndStatus(any(), any())).thenReturn(List.of());

    List<CategoryResponse.TreeNode> result = categoryService.tree("INACTIVE");

    assertThat(result).hasSize(1);
    assertThat(result.get(0).slug()).isEqualTo("gong-kinh");
    assertThat(result.get(0).children())
        .extracting(CategoryResponse.TreeNode::slug)
        .containsExactly("axetat", "titan");
    assertThat(result.get(0).children().get(0).children()).isEmpty();
  }

  @Test
  void treeForAdminReturnsAllAndPromotesOrphanedInactiveNodesWhenFilteredByInactive() {
    authenticateAs("ROLE_ADMIN");
    Category activeRoot = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    Category inactiveChild = category(2L, "/1/2/", "Kính lỗi", "kinh-loi", StatusEnum.INACTIVE);
    when(categoryRepository.findAllByDeletedAtIsNull()).thenReturn(List.of(activeRoot, inactiveChild));
    when(productRepository.countActiveAndInactiveByCategoryIds(any())).thenReturn(List.of());

    List<CategoryResponse.TreeNode> fullTree = categoryService.tree(null);
    assertThat(fullTree).hasSize(1);
    assertThat(fullTree.get(0).children()).hasSize(1);
    assertThat(fullTree.get(0).children().get(0).status()).isEqualTo(StatusEnum.INACTIVE);

    List<CategoryResponse.TreeNode> inactiveTree = categoryService.tree("INACTIVE");
    assertThat(inactiveTree).hasSize(1);
    assertThat(inactiveTree.get(0).slug()).isEqualTo("kinh-loi");
    assertThat(inactiveTree.get(0).parentId()).isEqualTo(activeRoot.getPublicId());
  }

  @Test
  void getBySlugAndIdHideCategoryWithInactiveAncestorFromPublicButExposeToAdmin() {
    Category inactiveRoot = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.INACTIVE);
    Category activeChild = category(5L, "/1/5/", "Kính râm", "kinh-ram", StatusEnum.ACTIVE);
    Category activeGrandChild =
        category(9L, "/1/5/9/", "Kính râm nam", "kinh-ram-nam", StatusEnum.ACTIVE);
    when(categoryRepository.findBySlugAndDeletedAtIsNull("kinh-ram"))
        .thenReturn(Optional.of(activeChild));
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(activeChild.getPublicId()))
        .thenReturn(Optional.of(activeChild));
    when(categoryRepository.findBySlugAndDeletedAtIsNull("kinh-ram-nam"))
        .thenReturn(Optional.of(activeGrandChild));
    when(categoryRepository.findAllByIdIn(List.of(1L))).thenReturn(List.of(inactiveRoot));
    when(categoryRepository.findAllByIdIn(List.of(1L, 5L)))
        .thenReturn(List.of(inactiveRoot, activeChild));

    assertThatThrownBy(() -> categoryService.getBySlug("kinh-ram"))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_NOT_FOUND);

    assertThatThrownBy(() -> categoryService.getById(activeChild.getPublicId()))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_NOT_FOUND);

    authenticateAs("ROLE_USER");
    assertThatThrownBy(() -> categoryService.getBySlug("kinh-ram-nam"))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_NOT_FOUND);

    authenticateAs("ROLE_ADMIN");
    when(categoryRepository.findAllByPathPrefixAndDeletedAtIsNull("/1/5/"))
        .thenReturn(List.of(activeChild, activeGrandChild));
    when(productRepository.countActiveAndInactiveByCategoryIds(any())).thenReturn(List.of());
    when(productRepository.countByCategoryIdAndDeletedAtIsNull(5L)).thenReturn(2L);

    CategoryResponse.Detail detail = categoryService.getBySlug("kinh-ram");
    assertThat(detail.slug()).isEqualTo("kinh-ram");
    assertThat(detail.breadcrumb())
        .extracting(CategoryResponse.Crumb::slug)
        .containsExactly("mat-kinh", "kinh-ram");
    assertThat(detail.children())
        .extracting(CategoryResponse.Item::slug)
        .containsExactly("kinh-ram-nam");

    CategoryResponse.Item byId = categoryService.getById(activeChild.getPublicId());
    assertThat(byId.parentId()).isEqualTo(inactiveRoot.getPublicId());
    assertThat(byId.productCount()).isEqualTo(2L);
  }

  @Test
  void getBySlugForPublicReturnsOrderedBreadcrumbAndOnlyActiveDirectChildren() {
    Category root = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    Category child = category(5L, "/1/5/", "Kính râm", "kinh-ram", StatusEnum.ACTIVE);
    Category activeDirectB = category(8L, "/1/5/8/", "Nữ", "nu", StatusEnum.ACTIVE);
    Category activeDirectA = category(9L, "/1/5/9/", "Nam", "nam", StatusEnum.ACTIVE);
    Category inactiveDirect = category(10L, "/1/5/10/", "Ẩn", "an", StatusEnum.INACTIVE);
    when(categoryRepository.findBySlugAndDeletedAtIsNull("kinh-ram")).thenReturn(Optional.of(child));
    when(categoryRepository.findAllByIdIn(List.of(1L))).thenReturn(List.of(root));
    when(categoryRepository.findAllByPathPrefixAndDeletedAtIsNull("/1/5/"))
        .thenReturn(List.of(child, activeDirectB, activeDirectA, inactiveDirect));
    when(productRepository.countByCategoryIdsAndStatus(any(), any())).thenReturn(List.of());

    CategoryResponse.Detail detail = categoryService.getBySlug("kinh-ram");

    assertThat(detail.breadcrumb())
        .extracting(CategoryResponse.Crumb::slug)
        .containsExactly("mat-kinh", "kinh-ram");
    assertThat(detail.children())
        .extracting(CategoryResponse.Item::slug)
        .containsExactly("nam", "nu");
  }

  @Test
  void createPersistsPlaceholderPathThenFinalPathAndDefaultsActive() {
    Category parent = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(parent.getPublicId()))
        .thenReturn(Optional.of(parent));
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("kính râm"))
        .thenReturn(List.of());
    when(categoryRepository.existsBySlug("kinh-ram")).thenReturn(false);

    List<String> capturedPaths = new ArrayList<>();
    when(categoryRepository.saveAndFlush(any(Category.class))).thenAnswer(invocation -> {
      Category entity = invocation.getArgument(0);
      capturedPaths.add(entity.getPath());
      if (entity.getId() == null) {
        entity.setId(15L);
        entity.setPublicId(UUID.randomUUID());
        Instant now = Instant.now();
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);
      }
      return entity;
    });

    CategoryResponse.Item created = categoryService.create(new CategoryRequest.SaveCategory(
        "  Kính râm  ",
        parent.getPublicId(),
        "   ",
        "  Meta Title ",
        "",
        null));

    assertThat(capturedPaths).containsExactly("/0/", "/1/15/");
    assertThat(created.name()).isEqualTo("Kính râm");
    assertThat(created.slug()).isEqualTo("kinh-ram");
    assertThat(created.parentId()).isEqualTo(parent.getPublicId());
    assertThat(created.path()).isEqualTo("/1/15/");
    assertThat(created.depth()).isEqualTo(2);
    assertThat(created.imageUrl()).isNull();
    assertThat(created.metaTitle()).isEqualTo("Meta Title");
    assertThat(created.metaDescription()).isNull();
    assertThat(created.status()).isEqualTo(StatusEnum.ACTIVE);
  }

  @Test
  void createRejectsDepthAboveThreeAndDuplicateSiblingNameButAllowsSameNameUnderDifferentParent() {
    Category depthThree = category(9L, "/1/5/9/", "Cháu", "chau", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(depthThree.getPublicId()))
        .thenReturn(Optional.of(depthThree));

    assertThatThrownBy(() -> categoryService.create(
        new CategoryRequest.SaveCategory("Cấp 4", depthThree.getPublicId(), null, null, null, null)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_DEPTH_EXCEEDED);

    Category parentA = category(1L, "/1/", "Kính cận", "kinh-can", StatusEnum.ACTIVE);
    Category parentB = category(2L, "/2/", "Kính râm", "kinh-ram", StatusEnum.ACTIVE);
    Category existingUnderA = category(10L, "/1/10/", "Nam", "nam", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(parentA.getPublicId()))
        .thenReturn(Optional.of(parentA));
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(parentB.getPublicId()))
        .thenReturn(Optional.of(parentB));
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("nam"))
        .thenReturn(List.of(existingUnderA));

    assertThatThrownBy(() -> categoryService.create(
        new CategoryRequest.SaveCategory("  NAM ", parentA.getPublicId(), null, null, null, null)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_NAME_CONFLICT);

    when(categoryRepository.existsBySlug("nam")).thenReturn(true);
    when(categoryRepository.existsBySlug("nam-2")).thenReturn(false);
    when(categoryRepository.saveAndFlush(any(Category.class))).thenAnswer(invocation -> {
      Category entity = invocation.getArgument(0);
      if (entity.getId() == null) {
        entity.setId(20L);
        entity.setPublicId(UUID.randomUUID());
        Instant now = Instant.now();
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);
      }
      return entity;
    });

    CategoryResponse.Item createdUnderB = categoryService.create(
        new CategoryRequest.SaveCategory("Nam", parentB.getPublicId(), null, null, null, null));

    assertThat(createdUnderB.slug()).isEqualTo("nam-2");
    assertThat(createdUnderB.path()).isEqualTo("/2/20/");
  }

  @Test
  void createAllowsDistinctVietnameseAccentedSiblingNameWhenDbReturnsAccentInsensitiveMatch() {
    Category existingKinhMat = category(11L, "/11/", "Kính mắt", "kinh-mat", StatusEnum.ACTIVE);
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("kính mát"))
        .thenReturn(List.of(existingKinhMat));
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("kính mắt"))
        .thenReturn(List.of(existingKinhMat));
    when(categoryRepository.existsBySlug("kinh-mat")).thenReturn(true);
    when(categoryRepository.existsBySlug("kinh-mat-2")).thenReturn(false);
    when(categoryRepository.saveAndFlush(any(Category.class))).thenAnswer(invocation -> {
      Category entity = invocation.getArgument(0);
      if (entity.getId() == null) {
        entity.setId(12L);
        entity.setPublicId(UUID.randomUUID());
        Instant now = Instant.now();
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);
      }
      return entity;
    });

    CategoryResponse.Item created = categoryService.create(
        new CategoryRequest.SaveCategory("Kính mát", null, null, null, null, null));

    assertThat(created.name()).isEqualTo("Kính mát");
    assertThat(created.slug()).isEqualTo("kinh-mat-2");
    assertThat(created.path()).isEqualTo("/12/");
    assertThat(created.parentId()).isNull();

    assertThatThrownBy(() -> categoryService.create(
        new CategoryRequest.SaveCategory("  KÍNH MẮT ", null, null, null, null, null)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_NAME_CONFLICT);
  }

  @Test
  void createRetriesSlugCollisionAndThrowsConflictAfterMaxRetries() {
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("mắt kính"))
        .thenReturn(List.of());
    when(categoryRepository.existsBySlug(any())).thenReturn(false);
    when(categoryRepository.saveAndFlush(any(Category.class)))
        .thenThrow(new DataIntegrityViolationException("duplicate slug"));

    assertThatThrownBy(() -> categoryService.create(
        new CategoryRequest.SaveCategory("Mắt kính", null, null, null, null, StatusEnum.ACTIVE)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CONFLICT);

    verify(categoryRepository, times(3)).saveAndFlush(any(Category.class));
  }

  @Test
  void updatePreservesSlugDoesNotOverwriteChildStatusAndReparentsEntireSubtree() {
    Category nodeA = category(1L, "/1/", "Gọng kính", "gong-kinh", StatusEnum.ACTIVE);
    Category childB = category(5L, "/1/5/", "Titan", "titan", StatusEnum.ACTIVE);
    Category targetRootC = category(9L, "/9/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(nodeA.getPublicId()))
        .thenReturn(Optional.of(nodeA));
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(targetRootC.getPublicId()))
        .thenReturn(Optional.of(targetRootC));
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("gọng kính mới"))
        .thenReturn(List.of());
    when(categoryRepository.findAllByPathPrefixAndDeletedAtIsNull("/1/"))
        .thenReturn(List.of(nodeA, childB));
    when(categoryRepository.saveAndFlush(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));
    when(categoryRepository.saveAllAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
    when(productRepository.countByCategoryIdAndDeletedAtIsNull(1L)).thenReturn(4L);

    CategoryResponse.Item updated = categoryService.update(
        nodeA.getPublicId(),
        new CategoryRequest.SaveCategory(
            "Gọng kính mới",
            targetRootC.getPublicId(),
            "/images/gong.webp",
            "Meta",
            "Desc",
            StatusEnum.INACTIVE));

    assertThat(updated.name()).isEqualTo("Gọng kính mới");
    assertThat(updated.slug()).isEqualTo("gong-kinh");
    assertThat(updated.path()).isEqualTo("/9/1/");
    assertThat(updated.depth()).isEqualTo(2);
    assertThat(updated.status()).isEqualTo(StatusEnum.INACTIVE);
    assertThat(updated.productCount()).isEqualTo(4L);
    assertThat(childB.getPath()).isEqualTo("/9/1/5/");
    assertThat(childB.getStatus()).isEqualTo(StatusEnum.ACTIVE);
  }

  @Test
  void updateRejectsSelfCycleDescendantCycleExcessiveSubtreeDepthAndNullStatus() {
    Category rootA = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    Category childB = category(5L, "/1/5/", "Kính râm", "kinh-ram", StatusEnum.ACTIVE);
    Category otherDepthTwo = category(8L, "/7/8/", "Nhánh 2", "nhanh-2", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(rootA.getPublicId()))
        .thenReturn(Optional.of(rootA));
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(childB.getPublicId()))
        .thenReturn(Optional.of(childB));
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(otherDepthTwo.getPublicId()))
        .thenReturn(Optional.of(otherDepthTwo));
    when(categoryRepository.findAllByNormalizedLowerNameAndDeletedAtIsNull("mắt kính"))
        .thenReturn(List.of(rootA));
    when(categoryRepository.findAllByPathPrefixAndDeletedAtIsNull("/1/"))
        .thenReturn(List.of(rootA, childB));

    assertThatThrownBy(() -> categoryService.update(
        rootA.getPublicId(),
        new CategoryRequest.SaveCategory("Mắt kính", null, null, null, null, null)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.VALIDATION_ERROR);

    assertThatThrownBy(() -> categoryService.update(
        rootA.getPublicId(),
        new CategoryRequest.SaveCategory(
            "Mắt kính", rootA.getPublicId(), null, null, null, StatusEnum.ACTIVE)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_CYCLE_DETECTED);

    assertThatThrownBy(() -> categoryService.update(
        rootA.getPublicId(),
        new CategoryRequest.SaveCategory(
            "Mắt kính", childB.getPublicId(), null, null, null, StatusEnum.ACTIVE)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_CYCLE_DETECTED);

    assertThatThrownBy(() -> categoryService.update(
        rootA.getPublicId(),
        new CategoryRequest.SaveCategory(
            "Mắt kính", otherDepthTwo.getPublicId(), null, null, null, StatusEnum.ACTIVE)))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_DEPTH_EXCEEDED);
  }

  @Test
  void deleteRejectsWhenChildrenOrProductsExistAndSoftDeletesLeafOtherwise() {
    Category parent = category(1L, "/1/", "Mắt kính", "mat-kinh", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(parent.getPublicId()))
        .thenReturn(Optional.of(parent));
    when(categoryRepository.hasActiveChildren("/1/", 1L)).thenReturn(true);

    assertThatThrownBy(() -> categoryService.delete(parent.getPublicId()))
        .isInstanceOf(AppException.class)
        .extracting("errorCode")
        .isEqualTo(ErrorCode.CATEGORY_HAS_CHILDREN);
    verify(categoryRepository, never()).save(any());

    Category leafWithProducts = category(2L, "/2/", "Kính râm", "kinh-ram", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(leafWithProducts.getPublicId()))
        .thenReturn(Optional.of(leafWithProducts));
    when(categoryRepository.hasActiveChildren("/2/", 2L)).thenReturn(false);
    when(productRepository.countByCategoryIdAndDeletedAtIsNull(2L)).thenReturn(3L);

    assertThatThrownBy(() -> categoryService.delete(leafWithProducts.getPublicId()))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> {
          AppException appException = (AppException) ex;
          assertThat(appException.errorCode()).isEqualTo(ErrorCode.CATEGORY_IN_USE);
          assertThat(appException.getMessage()).contains("3");
        });
    verify(categoryRepository, never()).save(any());

    Category emptyLeaf = category(3L, "/3/", "Phụ kiện", "phu-kien", StatusEnum.ACTIVE);
    when(categoryRepository.findByPublicIdAndDeletedAtIsNull(emptyLeaf.getPublicId()))
        .thenReturn(Optional.of(emptyLeaf));
    when(categoryRepository.hasActiveChildren("/3/", 3L)).thenReturn(false);
    when(productRepository.countByCategoryIdAndDeletedAtIsNull(3L)).thenReturn(0L);

    categoryService.delete(emptyLeaf.getPublicId());

    ArgumentCaptor<Category> captor = ArgumentCaptor.forClass(Category.class);
    verify(categoryRepository).save(captor.capture());
    assertThat(captor.getValue().getDeletedAt()).isNotNull();
    assertThat(captor.getValue().getUpdatedAt()).isNotNull();
  }

  private static void authenticateAs(String authority) {
    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(
            UUID.randomUUID(), null, List.of(new SimpleGrantedAuthority(authority))));
  }

  private static Category category(
      Long id, String path, String name, String slug, StatusEnum status) {
    Category category = new Category();
    category.setId(id);
    category.setPublicId(UUID.randomUUID());
    category.setPath(path);
    category.setName(name);
    category.setSlug(slug);
    category.setStatus(status);
    Instant now = Instant.parse("2026-12-01T02:00:00Z");
    category.setCreatedAt(now);
    category.setUpdatedAt(now);
    return category;
  }
}
