package com.projectsale.api.category.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

class CategorySlugGeneratorTest {

  private final CategorySlugGenerator generator = new CategorySlugGenerator();

  @Test
  void normalizeConvertsVietnameseDiacriticsAndSpecialCharacters() {
    assertThat(generator.normalize("Kính Râm Thời Trang")).isEqualTo("kinh-ram-thoi-trang");
    assertThat(generator.normalize("Đồ dùng & Kính 2026!!!")).isEqualTo("do-dung-kinh-2026");
    assertThat(generator.normalize("  Gọng   Kính   Titan  ")).isEqualTo("gong-kinh-titan");
  }

  @Test
  void normalizeUsesFallbackForEmptyOrSymbolsOnly() {
    assertThat(generator.normalize(null)).isEqualTo("category");
    assertThat(generator.normalize("   ")).isEqualTo("category");
    assertThat(generator.normalize("---!!!***")).isEqualTo("category");
  }

  @Test
  void normalizeAvoidsReservedRouteSegments() {
    assertThat(generator.normalize("id")).isEqualTo("id-category");
    assertThat(generator.normalize("  ID  ")).isEqualTo("id-category");
    assertThat(generator.normalize("tree")).isEqualTo("tree-category");
    assertThat(generator.normalize("  Tree  ")).isEqualTo("tree-category");
  }

  @Test
  void normalizeTruncatesToMaxLengthWithoutTrailingHyphen() {
    String raw = "a".repeat(149) + " " + "b".repeat(20);
    String result = generator.normalize(raw);

    assertThat(result).hasSize(149);
    assertThat(result).doesNotEndWith("-");
  }

  @Test
  void generateUniqueAppendsIncrementalSuffixOnCollision() {
    Set<String> existing = Set.of("kinh-ram", "kinh-ram-2");

    String slug = generator.generateUnique("Kính râm", existing::contains);

    assertThat(slug).isEqualTo("kinh-ram-3");
  }

  @Test
  void generateUniqueKeepsMaxLengthWhenAppendingSuffix() {
    String base = "x".repeat(CategorySlugGenerator.MAX_SLUG_LENGTH);
    Set<String> existing = Set.of(base);

    String slug = generator.generateUnique(base, existing::contains);

    assertThat(slug).hasSize(CategorySlugGenerator.MAX_SLUG_LENGTH);
    assertThat(slug).endsWith("-2");
  }
}
