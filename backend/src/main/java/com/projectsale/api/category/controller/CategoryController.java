package com.projectsale.api.category.controller;

import com.projectsale.api.category.dto.CategoryRequest;
import com.projectsale.api.category.dto.CategoryResponse;
import com.projectsale.api.category.service.CategoryService;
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
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

  private final CategoryService categoryService;

  @GetMapping
  public ApiResponse<List<CategoryResponse.Item>> list(
      @RequestParam(name = "q", required = false) String query,
      @RequestParam(name = "status", required = false) String status,
      @RequestParam(name = "sort", required = false) String sort,
      @RequestParam(name = "page", defaultValue = "0") int page,
      @RequestParam(name = "size", defaultValue = "20") int size) {
    return ApiResponse.page(categoryService.list(query, status, sort, page, size));
  }

  @GetMapping("/tree")
  public ApiResponse<List<CategoryResponse.TreeNode>> tree(
      @RequestParam(name = "status", required = false) String status) {
    return ApiResponse.ok(categoryService.tree(status));
  }

  @GetMapping("/id/{id}")
  public ApiResponse<CategoryResponse.Item> getById(@PathVariable UUID id) {
    return ApiResponse.ok(categoryService.getById(id));
  }

  @GetMapping("/{slug}")
  public ApiResponse<CategoryResponse.Detail> getBySlug(@PathVariable String slug) {
    return ApiResponse.ok(categoryService.getBySlug(slug));
  }

  @PostMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<ApiResponse<CategoryResponse.Item>> create(
      @Valid @RequestBody CategoryRequest.SaveCategory request) {
    CategoryResponse.Item created = categoryService.create(request);
    return ResponseEntity
        .created(URI.create("/api/v1/categories/id/" + created.id()))
        .body(ApiResponse.ok(created));
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public ApiResponse<CategoryResponse.Item> update(
      @PathVariable UUID id, @Valid @RequestBody CategoryRequest.SaveCategory request) {
    return ApiResponse.ok(categoryService.update(id, request));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public ApiResponse<Void> delete(@PathVariable UUID id) {
    categoryService.delete(id);
    return ApiResponse.ok(null);
  }
}
