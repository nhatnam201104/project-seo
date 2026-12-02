import type { ProductListItem } from "~/features/admin-products/api/product.types";

export type CuratedShowcaseGroupId =
  | "office-blue-light"
  | "ultralight-frames"
  | "outdoor-uv-photochromic"
  | "everyday-shapes";

export type CuratedShowcaseGroup = {
  readonly id: CuratedShowcaseGroupId;
  readonly title: string;
  readonly description: string;
  readonly posterUrl: string;
  readonly posterAlt: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly products: readonly ProductListItem[];
};

const MAX_GROUP_PRODUCTS = 8;
const FALLBACK_GROUP_PRODUCTS = 6;

const EVERYDAY_CATEGORY_SLUGS = new Set([
  "gong-kinh",
  "gong-kinh-tron",
  "gong-kinh-vuong",
  "gong-kinh-mat-meo",
]);

function includesAny(value: string | null | undefined, keywords: readonly string[]): boolean {
  if (!value) return false;
  const normalized = value.normalize("NFC").toLowerCase();
  return keywords.some((kw) => normalized.includes(kw));
}

function matchesOfficeBlueLight(product: ProductListItem): boolean {
  if (product.category.slug === "trong-chong-anh-sang-xanh") return true;
  if (includesAny(product.name, ["ánh sáng xanh", "blue-light", "blue light", "blue-cut"])) {
    return true;
  }
  const variants = product.quick_variants ?? [];
  return variants.some(
    (v) =>
      includesAny(v.lens_option, ["ánh sáng xanh", "blue-light", "blue light", "blue-cut"]) ||
      (product.category.slug.startsWith("gong-kinh") &&
        includesAny(v.material, ["tr90", "titanium", "beta-titanium"])),
  );
}

function matchesUltralightFrames(product: ProductListItem): boolean {
  if (includesAny(product.name, ["titanium", "beta-titanium", "acetate", "siêu nhẹ"])) {
    return true;
  }
  const variants = product.quick_variants ?? [];
  return variants.some((v) =>
    includesAny(v.material, ["titanium", "beta-titanium", "acetate"]),
  );
}

function matchesOutdoorUvPhotochromic(product: ProductListItem): boolean {
  if (
    product.category.slug === "kinh-mat" ||
    product.category.slug.startsWith("kinh-mat-") ||
    product.category.slug === "trong-doi-mau"
  ) {
    return true;
  }
  if (includesAny(product.name, ["polarized", "uv400", "đổi màu", "kính mát"])) {
    return true;
  }
  const variants = product.quick_variants ?? [];
  return variants.some((v) =>
    includesAny(v.lens_option, ["polarized", "uv400", "đổi màu"]),
  );
}

function matchesEverydayShapes(product: ProductListItem): boolean {
  return (
    EVERYDAY_CATEGORY_SLUGS.has(product.category.slug) ||
    product.category.slug.startsWith("gong-kinh-")
  );
}

export function buildCuratedShowcaseGroups(
  products: readonly ProductListItem[],
): readonly CuratedShowcaseGroup[] {
  const activeProducts = products.filter((item) => item.status === "ACTIVE");
  const fallbackList = activeProducts.slice(0, FALLBACK_GROUP_PRODUCTS);

  const pickProducts = (predicate: (item: ProductListItem) => boolean) => {
    const matched = activeProducts.filter(predicate).slice(0, MAX_GROUP_PRODUCTS);
    return matched.length > 0 ? matched : fallbackList;
  };

  return [
    {
      id: "office-blue-light",
      title: "Văn phòng & Lọc ánh sáng xanh",
      description:
        "Giảm mỏi mắt trước màn hình với tròng lọc ánh sáng xanh thế hệ mới kết hợp gọng nhẹ đeo suốt ngày dài.",
      posterUrl: "/landing/panel-shell-800.webp",
      posterAlt: "Gọng kính thanh mảnh đặt trên mặt phẳng giấy ấm dành cho dân văn phòng",
      ctaLabel: "Xem kính văn phòng",
      ctaHref:
        "/products?lensOption=L%E1%BB%8Dc%20%C3%A1nh%20s%C3%A1ng%20xanh,Tr%C3%B2ng%20ch%E1%BB%91ng%20blue-light,Ch%E1%BB%91ng%20UV420%20%2B%20Blue-Cut",
      products: pickProducts(matchesOfficeBlueLight),
    },
    {
      id: "ultralight-frames",
      title: "Gọng siêu nhẹ · Titanium & Acetate",
      description:
        "Chế tác từ Beta-Titanium không gỉ và Cellulose Acetate đánh bóng thủ công, giữ độ cân bằng êm ái trên sống mũi.",
      posterUrl: "/landing/panel-boot-800.webp",
      posterAlt: "Gọng kính Titanium và Acetate tối giản với đường nét thanh thoát",
      ctaLabel: "Khám phá gọng siêu nhẹ",
      ctaHref: "/products?material=Titanium,Beta-Titanium,Acetate",
      products: pickProducts(matchesUltralightFrames),
    },
    {
      id: "outdoor-uv-photochromic",
      title: "Ngoài trời · UV400 & Đổi màu",
      description:
        "Chống tia cực tím toàn phần UV400, giảm chói lóa với tròng Polarized và đổi màu linh hoạt theo cường độ nắng.",
      posterUrl: "/landing/panel-lake-800.webp",
      posterAlt: "Người đeo kính mát UV400 trong ánh nắng dịu ngoài trời",
      ctaLabel: "Xem kính ngoài trời",
      ctaHref: "/products?category=kinh-mat",
      products: pickProducts(matchesOutdoorUvPhotochromic),
    },
    {
      id: "everyday-shapes",
      title: "Dáng kính dễ đeo mỗi ngày",
      description:
        "Những tỷ lệ gọng tròn, vuông và mắt mèo cân đối giúp gương mặt hài hòa, dễ phối với mọi trang phục thường nhật.",
      posterUrl: "/landing/panel-ridge-800.webp",
      posterAlt: "Chân dung người mẫu đeo gọng kính dáng thanh lịch hàng ngày",
      ctaLabel: "Chọn theo dáng kính",
      ctaHref: "/categories/gong-kinh",
      products: pickProducts(matchesEverydayShapes),
    },
  ];
}
