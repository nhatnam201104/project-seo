package com.projectsale.api.brand.controller;

import com.projectsale.api.brand.dto.BrandRequest;
import com.projectsale.api.brand.dto.BrandResponse;
import com.projectsale.api.brand.service.BrandService;
import com.projectsale.common.response.ApiResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/brands")
@RequiredArgsConstructor
public class BrandController {

  private final BrandService brandService;

  @GetMapping
  public ApiResponse<List<BrandResponse.Item>> list(
      @RequestParam(name = "q", required = false) String query,
      @RequestParam(name = "status", required = false) String status,
      @RequestParam(name = "category", required = false) String category,
      @RequestParam(name = "sort", required = false) String sort,
      @RequestParam(name = "includePreview", defaultValue = "false") boolean includePreview,
      @RequestParam(name = "page", defaultValue = "0") int page,
      @RequestParam(name = "size", defaultValue = "20") int size) {
    if (category == null && !includePreview) {
      return ApiResponse.page(brandService.list(query, status, sort, page, size));
    }
    return ApiResponse.page(
        brandService.list(query, status, category, sort, includePreview, page, size));
  }

  @GetMapping("/id/{id}")
  public ApiResponse<BrandResponse.Item> getById(@PathVariable UUID id) {
    return ApiResponse.ok(brandService.getById(id));
  }

  @GetMapping("/{slug}")
  public ApiResponse<BrandResponse.Item> getBySlug(@PathVariable String slug) {
    return ApiResponse.ok(brandService.getBySlug(slug));
  }

  @PostMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<ApiResponse<BrandResponse.Item>> create(
      @Valid @RequestBody BrandRequest.SaveBrand request) {
    BrandResponse.Item created = brandService.create(request);
    return ResponseEntity
        .created(URI.create("/api/v1/brands/id/" + created.id()))
        .body(ApiResponse.ok(created));
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public ApiResponse<BrandResponse.Item> update(
      @PathVariable UUID id, @Valid @RequestBody BrandRequest.SaveBrand request) {
    return ApiResponse.ok(brandService.update(id, request));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public ApiResponse<Void> delete(@PathVariable UUID id) {
    brandService.delete(id);
    return ApiResponse.ok(null);
  }
}
