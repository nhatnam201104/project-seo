package com.projectsale.api.product.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Set;
import java.util.function.Predicate;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class ProductSlugGenerator {

  public static final int MAX_SLUG_LENGTH = 220;
  private static final String FALLBACK_SLUG = "product";
  private static final Set<String> RESERVED_SEGMENTS = Set.of("id", "facets");
  private static final String RESERVED_SUFFIX = "-product";
  private static final Pattern COMBINING_MARKS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
  private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^a-z0-9]+");

  public String normalize(String rawName) {
    if (rawName == null) {
      return FALLBACK_SLUG;
    }
    String normalized = rawName.trim()
        .replace('đ', 'd')
        .replace('Đ', 'D');
    normalized = Normalizer.normalize(normalized, Normalizer.Form.NFD);
    normalized = COMBINING_MARKS.matcher(normalized).replaceAll("");
    normalized = normalized.toLowerCase(Locale.ROOT);
    normalized = NON_ALPHANUMERIC.matcher(normalized).replaceAll("-");
    normalized = trimHyphens(normalized);

    if (normalized.isEmpty()) {
      return FALLBACK_SLUG;
    }
    if (RESERVED_SEGMENTS.contains(normalized)) {
      return normalized + RESERVED_SUFFIX;
    }
    if (normalized.length() > MAX_SLUG_LENGTH) {
      normalized = trimTrailingHyphens(normalized.substring(0, MAX_SLUG_LENGTH));
      if (normalized.isEmpty()) {
        return FALLBACK_SLUG;
      }
      if (RESERVED_SEGMENTS.contains(normalized)) {
        return normalized + RESERVED_SUFFIX;
      }
    }
    return normalized;
  }

  public String generateUnique(String rawName, Predicate<String> slugExists) {
    String baseSlug = normalize(rawName);
    if (!slugExists.test(baseSlug)) {
      return baseSlug;
    }
    int counter = 2;
    while (true) {
      String suffix = "-" + counter;
      int maxBaseLength = MAX_SLUG_LENGTH - suffix.length();
      String candidateBase = baseSlug.length() > maxBaseLength
          ? trimTrailingHyphens(baseSlug.substring(0, maxBaseLength))
          : baseSlug;
      if (candidateBase.isEmpty()) {
        candidateBase = FALLBACK_SLUG;
      }
      String candidate = candidateBase + suffix;
      if (!slugExists.test(candidate)) {
        return candidate;
      }
      counter++;
    }
  }

  private static String trimHyphens(String value) {
    int start = 0;
    int end = value.length();
    while (start < end && value.charAt(start) == '-') {
      start++;
    }
    while (end > start && value.charAt(end - 1) == '-') {
      end--;
    }
    return value.substring(start, end);
  }

  private static String trimTrailingHyphens(String value) {
    int end = value.length();
    while (end > 0 && value.charAt(end - 1) == '-') {
      end--;
    }
    return value.substring(0, end);
  }
}
