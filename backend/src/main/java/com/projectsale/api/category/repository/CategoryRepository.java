package com.projectsale.api.category.repository;

import com.projectsale.entity.Category;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategoryRepository
    extends JpaRepository<Category, Long>, JpaSpecificationExecutor<Category> {

  Optional<Category> findByPublicIdAndDeletedAtIsNull(UUID publicId);

  Optional<Category> findBySlugAndDeletedAtIsNull(String slug);

  boolean existsBySlug(String slug);

  List<Category> findAllByDeletedAtIsNull();

  List<Category> findAllByIdIn(Collection<Long> ids);

  @Query("""
      select c
      from Category c
      where c.path like concat(:pathPrefix, '%')
        and c.deletedAt is null
      """)
  List<Category> findAllByPathPrefixAndDeletedAtIsNull(@Param("pathPrefix") String pathPrefix);

  @Query("""
      select case when count(c.id) > 0 then true else false end
      from Category c
      where c.path like concat(:pathPrefix, '%')
        and c.id <> :excludeId
        and c.deletedAt is null
      """)
  boolean hasActiveChildren(
      @Param("pathPrefix") String pathPrefix, @Param("excludeId") Long excludeId);

  @Query("""
      select c
      from Category c
      where lower(trim(c.name)) = :normalizedLowerName
        and c.deletedAt is null
      """)
  List<Category> findAllByNormalizedLowerNameAndDeletedAtIsNull(
      @Param("normalizedLowerName") String normalizedLowerName);
}
