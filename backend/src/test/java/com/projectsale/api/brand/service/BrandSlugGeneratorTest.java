package com.projectsale.api.brand.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

class BrandSlugGeneratorTest {

  private final BrandSlugGenerator generator = new BrandSlugGenerator();

  @Test
  void normalizeConvertsVietnameseDiacriticsAndSpecialCharacters() {
    assertThat(generator.normalize("Mắt Kính Việt")).isEqualTo("mat-kinh-viet");
    assertThat(generator.normalize("Đặng & Cộng Sự — 2026!!!")).isEqualTo("dang-cong-su-2026");
    assertThat(generator.normalize("  Ray-Ban   Official  ")).isEqualTo("ray-ban-official");
  }

  @Test
  void normalizeUsesFallbackForEmptyOrSymbolsOnly() {
    assertThat(generator.normalize(null)).isEqualTo("brand");
    assertThat(generator.normalize("   ")).isEqualTo("brand");
    assertThat(generator.normalize("---!!!***")).isEqualTo("brand");
  }

  @Test
  void normalizeAvoidsReservedIdSegment() {
    assertThat(generator.normalize("id")).isEqualTo("id-brand");
    assertThat(generator.normalize("  ID  ")).isEqualTo("id-brand");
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
    Set<String> existing = Set.of("mat-kinh-viet", "mat-kinh-viet-2");

    String slug = generator.generateUnique("Mắt Kính Việt", existing::contains);

    assertThat(slug).isEqualTo("mat-kinh-viet-3");
  }

  @Test
  void generateUniqueKeepsMaxLengthWhenAppendingSuffix() {
    String base = "x".repeat(BrandSlugGenerator.MAX_SLUG_LENGTH);
    Set<String> existing = Set.of(base);

    String slug = generator.generateUnique(base, existing::contains);

    assertThat(slug).hasSize(BrandSlugGenerator.MAX_SLUG_LENGTH);
    assertThat(slug).endsWith("-2");
  }
}
