package com.projectsale.api.product.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

class ProductSlugGeneratorTest {

  private final ProductSlugGenerator generator = new ProductSlugGenerator();

  @Test
  void normalizesVietnameseDiacriticsAndSpecialCharacters() {
    assertThat(generator.normalize("Gọng kính tròn Acetate – Titanium"))
        .isEqualTo("gong-kinh-tron-acetate-titanium");
    assertThat(generator.normalize("Đồi mồi & Kính mát UV400!"))
        .isEqualTo("doi-moi-kinh-mat-uv400");
    assertThat(generator.normalize("  ---  Tròng ĐỔI màu 1.67  ---  "))
        .isEqualTo("trong-doi-mau-1-67");
  }

  @Test
  void fallsBackForBlankSymbolsAndReservedIdSegment() {
    assertThat(generator.normalize(null)).isEqualTo("product");
    assertThat(generator.normalize("   ")).isEqualTo("product");
    assertThat(generator.normalize("!!!@@@###")).isEqualTo("product");
    assertThat(generator.normalize("id")).isEqualTo("id-product");
    assertThat(generator.normalize("  ID  ")).isEqualTo("id-product");
    assertThat(generator.normalize("facets")).isEqualTo("facets-product");
    assertThat(generator.normalize("  FACETS  ")).isEqualTo("facets-product");
  }

  @Test
  void truncatesToMaxLengthAndAppendsIncrementingUniqueSuffixes() {
    String longName = "a".repeat(250);
    assertThat(generator.normalize(longName)).hasSize(ProductSlugGenerator.MAX_SLUG_LENGTH);

    Set<String> existing = Set.of("gong-kinh-tron", "gong-kinh-tron-2", "gong-kinh-tron-3");
    assertThat(generator.generateUnique("Gọng kính tròn", existing::contains))
        .isEqualTo("gong-kinh-tron-4");

    String maxBase = "b".repeat(ProductSlugGenerator.MAX_SLUG_LENGTH);
    String suffixed = generator.generateUnique(maxBase, maxBase::equals);
    assertThat(suffixed).hasSize(ProductSlugGenerator.MAX_SLUG_LENGTH);
    assertThat(suffixed).endsWith("-2");
  }
}
