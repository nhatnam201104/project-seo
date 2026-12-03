package com.projectsale.api.brand.repository;

import com.projectsale.entity.Brand;
import com.projectsale.enums.StatusEnum;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BrandRepository
    extends JpaRepository<Brand, Long>, JpaSpecificationExecutor<Brand> {

  Optional<Brand> findByPublicIdAndDeletedAtIsNull(UUID publicId);

  Optional<Brand> findBySlugAndDeletedAtIsNull(String slug);

  boolean existsBySlug(String slug);

  @Query("""
      select b, count(p.id)
      from Brand b
      left join Product p
        on p.brand.id = b.id
        and p.deletedAt is null
        and (:publicOnly = false or (p.status = com.projectsale.enums.StatusEnum.ACTIVE and p.category.id in :visibleCategoryIds))
      where b.deletedAt is null
        and (:hasStatus = false or b.status = :status)
        and (:hasQuery = false or lower(b.name) like :likePattern escape '!' or lower(b.slug) like :likePattern escape '!')
        and (:hasCategoryFilter = false or exists (
          select 1
          from Product fp
          where fp.brand.id = b.id
            and fp.status = com.projectsale.enums.StatusEnum.ACTIVE
            and fp.deletedAt is null
            and fp.category.id in :filterCategoryIds
        ))
      group by b
      order by count(p.id) desc, b.name asc, b.id asc
      """)
  List<Object[]> findBrandsSortedByProductCountDesc(
      @Param("publicOnly") boolean publicOnly,
      @Param("visibleCategoryIds") Collection<Long> visibleCategoryIds,
      @Param("hasStatus") boolean hasStatus,
      @Param("status") StatusEnum status,
      @Param("hasQuery") boolean hasQuery,
      @Param("likePattern") String likePattern,
      @Param("hasCategoryFilter") boolean hasCategoryFilter,
      @Param("filterCategoryIds") Collection<Long> filterCategoryIds,
      Pageable pageable);

  @Query("""
      select count(b.id)
      from Brand b
      where b.deletedAt is null
        and (:hasStatus = false or b.status = :status)
        and (:hasQuery = false or lower(b.name) like :likePattern escape '!' or lower(b.slug) like :likePattern escape '!')
        and (:hasCategoryFilter = false or exists (
          select 1
          from Product fp
          where fp.brand.id = b.id
            and fp.status = com.projectsale.enums.StatusEnum.ACTIVE
            and fp.deletedAt is null
            and fp.category.id in :filterCategoryIds
        ))
      """)
  long countBrandsForFilter(
      @Param("hasStatus") boolean hasStatus,
      @Param("status") StatusEnum status,
      @Param("hasQuery") boolean hasQuery,
      @Param("likePattern") String likePattern,
      @Param("hasCategoryFilter") boolean hasCategoryFilter,
      @Param("filterCategoryIds") Collection<Long> filterCategoryIds);
}
