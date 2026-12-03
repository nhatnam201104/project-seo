import type { ProductListItem } from "~/features/admin-products/api/product.types";
import type { CuratedGroup } from "./homepage.types";

const MAX_CURATED_ITEMS = 8;

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").normalize("NFC").toLowerCase();
}

function collectProductTokens(product: ProductListItem): {
  categorySlug: string;
  name: string;
  materials: string[];
  lensOptions: string[];
} {
  const variants = product.quick_variants ?? [];
  return {
    categorySlug: normalizeText(product.category?.slug),
    name: normalizeText(product.name),
    materials: variants.map((v) => normalizeText(v.material)),
    lensOptions: variants.map((v) => normalizeText(v.lens_option)),
  };
}

function pickGroupProducts(
  allProducts: readonly ProductListItem[],
  predicate: (product: ProductListItem) => boolean,
): ProductListItem[] {
  const primary = allProducts.filter(predicate);
  if (primary.length >= 4 || allProducts.length === 0) {
    return primary.slice(0, MAX_CURATED_ITEMS);
  }
  const seen = new Set(primary.map((item) => item.id));
  const padded = [...primary];
  for (const item of allProducts) {
    if (!seen.has(item.id)) {
      padded.push(item);
      seen.add(item.id);
    }
    if (padded.length >= Math.min(4, allProducts.length)) {
      break;
    }
  }
  return padded.slice(0, MAX_CURATED_ITEMS);
}

export function buildCuratedGroups(
  products: readonly ProductListItem[],
): CuratedGroup[] {
  const safeProducts = Array.isArray(products) ? products : [];

  const officeProducts = pickGroupProducts(safeProducts, (product) => {
    const tokens = collectProductTokens(product);
    return (
      tokens.categorySlug.includes("trong-chong-anh-sang-xanh") ||
      tokens.categorySlug.includes("trong-kinh") ||
      tokens.lensOptions.some(
        (opt) => opt.includes("ánh sáng xanh") || opt.includes("blue"),
      ) ||
      tokens.name.includes("ánh sáng xanh") ||
      tokens.name.includes("blue")
    );
  });

  const lightweightProducts = pickGroupProducts(safeProducts, (product) => {
    const tokens = collectProductTokens(product);
    return (
      tokens.materials.some(
        (mat) => mat.includes("titanium") || mat.includes("acetate") || mat.includes("tr90"),
      ) ||
      tokens.name.includes("titanium") ||
      tokens.name.includes("acetate") ||
      tokens.name.includes("siêu nhẹ")
    );
  });

  const outdoorProducts = pickGroupProducts(safeProducts, (product) => {
    const tokens = collectProductTokens(product);
    return (
      tokens.categorySlug.includes("kinh-mat") ||
      tokens.categorySlug.includes("kinh-ram") ||
      tokens.categorySlug.includes("doi-mau") ||
      tokens.lensOptions.some(
        (opt) =>
          opt.includes("đổi màu") || opt.includes("polarized") || opt.includes("uv"),
      ) ||
      tokens.name.includes("kính mát") ||
      tokens.name.includes("kính râm") ||
      tokens.name.includes("uv400") ||
      tokens.name.includes("đổi màu")
    );
  });

  const everydayProducts = pickGroupProducts(safeProducts, (product) => {
    const tokens = collectProductTokens(product);
    return (
      tokens.categorySlug.includes("gong-kinh") ||
      tokens.name.includes("gọng") ||
      tokens.name.includes("tròn") ||
      tokens.name.includes("vuông") ||
      tokens.name.includes("mắt mèo")
    );
  });

  return [
    {
      key: "office-blue-light",
      eyebrow: "Nhu cầu làm việc",
      title: "Văn phòng & Lọc ánh sáng xanh",
      description:
        "Giảm căng mỏi thị lực trước màn hình dài giờ với gọng nhẹ và tròng lọc ánh sáng xanh dịu mắt.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/products?lensOption=L%E1%BB%8Dc+%C3%A1nh+s%C3%A1ng+xanh",
      posterUrl: "/landing/hero-1600.webp",
      posterAlt: "Kính văn phòng và tròng lọc ánh sáng xanh ProjectSale",
      products: officeProducts,
    },
    {
      key: "lightweight-frames",
      eyebrow: "Chất liệu tinh tuyển",
      title: "Gọng siêu nhẹ · Titanium & Acetate",
      description:
        "Độ đàn hồi cao, giữ phom ổn định và giảm áp lực lên sống mũi khi đeo suốt cả ngày.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/products?material=Titanium,Beta-Titanium,Acetate",
      posterUrl: "/landing/panel-shell-800.webp",
      posterAlt: "Bộ sưu tập gọng Titanium và Acetate siêu nhẹ",
      products: lightweightProducts,
    },
    {
      key: "outdoor-uv-photochromic",
      eyebrow: "Di chuyển ngoài trời",
      title: "Ngoài trời · UV400 & Đổi màu",
      description:
        "Chống tia UV400 toàn diện, giảm chói lóa và linh hoạt chuyển sắc khi bước ra nắng.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/categories/kinh-mat",
      posterUrl: "/landing/statement-800.webp",
      posterAlt: "Kính mát UV400 và tròng đổi màu ngoài trời",
      products: outdoorProducts,
    },
    {
      key: "everyday-face-shapes",
      eyebrow: "Phù hợp gương mặt",
      title: "Dáng kính dễ đeo mỗi ngày",
      description:
        "Tuyển chọn dáng gọng tròn, vuông và mắt mèo cân đối cho đường nét gương mặt Á Đông.",
      ctaLabel: "Xem tất cả",
      ctaHref: "/categories/gong-kinh",
      posterUrl: "/landing/panel-boot-800.webp",
      posterAlt: "Gọng kính tròn vuông mắt mèo dễ đeo hằng ngày",
      products: everydayProducts,
    },
  ];
}
