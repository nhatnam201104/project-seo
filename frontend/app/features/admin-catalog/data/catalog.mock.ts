import type { AdminResourceRecord } from "~/features/admin-shared/lib/admin-resource.types";

export const ADMIN_CATALOG_MOCK: ReadonlyArray<AdminResourceRecord> = [
  {
    id: "b-01",
    title: "RayBan",
    subtitle: "Thương hiệu quốc tế",
    status: "ACTIVE",
    attributes: { slug: "rayban", items: 28 },
    updatedAt: "2026-08-06T14:00:00Z",
  },
  {
    id: "b-02",
    title: "Gentle Monster",
    subtitle: "Thương hiệu quốc tế",
    status: "ACTIVE",
    attributes: { slug: "gentle-monster", items: 19 },
    updatedAt: "2026-08-05T10:15:00Z",
  },
  {
    id: "b-03",
    title: "Bolon",
    subtitle: "Thương hiệu quốc tế",
    status: "ACTIVE",
    attributes: { slug: "bolon", items: 16 },
    updatedAt: "2026-08-04T08:45:00Z",
  },
];
