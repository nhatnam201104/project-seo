package com.projectsale.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

import com.projectsale.enums.StatusEnum;

import lombok.*;

@Entity
@Table(name = "categories")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Category {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "public_id", nullable = false, unique = true, updatable = false)
  private UUID publicId;

  /** Materialized path: "/gốc/…/cha/chính-nó/", tính theo id nội bộ. */
  @Column(nullable = false, length = 255)
  private String path;

  @Column(nullable = false, length = 120)
  private String name;

  @Column(nullable = false, unique = true, length = 150)
  private String slug;

  @Column(name = "image_url")
  private String imageUrl;

  @Column(name = "meta_title")
  private String metaTitle;

  @Column(name = "meta_description")
  private String metaDescription;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 16)
  private StatusEnum status;

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @Column(name = "updated_at")
  private Instant updatedAt;

  @Column(name = "deleted_at")
  private Instant deletedAt;

  @PrePersist
  void assignPublicId() {
    if (publicId == null) {
      publicId = UUID.randomUUID();
    }
    Instant now = Instant.now();
    if (createdAt == null) {
      createdAt = now;
    }
    if (updatedAt == null) {
      updatedAt = now;
    }
  }

  @PreUpdate
  void onUpdate() {
    updatedAt = Instant.now();
  }

  public boolean visible() {
    return status == StatusEnum.ACTIVE && deletedAt == null;
  }

  /** Id nội bộ của danh mục cha, lấy từ path; null nếu là danh mục gốc. */
  public Long parentInternalId() {
    String[] ids = path.split("/");
    return ids.length > 2 ? Long.valueOf(ids[ids.length - 2]) : null;
  }
}
