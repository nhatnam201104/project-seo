package com.projectsale.entity;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class CategoryPathTest {

  @Test
  void rootCategoryHasNoParent() {
    var category = categoryWithPath("/7/");

    assertThat(category.parentInternalId()).isNull();
  }

  @Test
  void childCategoryParentIsSecondLastSegment() {
    var category = categoryWithPath("/1/5/");

    assertThat(category.parentInternalId()).isEqualTo(1L);
  }

  @Test
  void deepCategoryParentIsDirectAncestorNotRoot() {
    var category = categoryWithPath("/1/5/12/");

    assertThat(category.parentInternalId()).isEqualTo(5L);
  }

  @Test
  void depthAndAncestorInternalIdsReflectMaterializedPath() {
    var root = categoryWithPath("/7/");
    var child = categoryWithPath("/1/5/");
    var grandChild = categoryWithPath("/1/5/12/");

    assertThat(root.depth()).isEqualTo(1);
    assertThat(root.ancestorInternalIds()).isEmpty();

    assertThat(child.depth()).isEqualTo(2);
    assertThat(child.ancestorInternalIds()).containsExactly(1L);

    assertThat(grandChild.depth()).isEqualTo(3);
    assertThat(grandChild.ancestorInternalIds()).containsExactly(1L, 5L);
  }

  private Category categoryWithPath(String path) {
    var category = new Category();
    ReflectionTestUtils.setField(category, "path", path);
    return category;
  }
}
