import type {
  ApiProductReview,
  ProductDetail,
  ProductImage,
  ProductOptions,
  ProductVariant,
  VariantAttribute,
} from "./product.types";

type ColorSpec = {
  code: string;
  name: string;
};

type MaterialSpec = {
  code: string;
  name: string;
};

type LensSpec = {
  code: string;
  name: string;
  surcharge: number;
};

type VariantSeed = {
  color: ColorSpec;
  size: string;
  material: MaterialSpec;
  lens: LensSpec | null;
};

type VariantCatalog = {
  idNamespace: string;
  colors: readonly ColorSpec[];
  sizes: readonly string[];
  materials: readonly MaterialSpec[];
  lenses: readonly LensSpec[] | null;
  soldOutCombos: readonly string[];
  allSoldOut: boolean;
};

const SIZES: readonly string[] = ["48□20", "50□20", "52□20"];

const MATERIALS: readonly MaterialSpec[] = [
  { code: "AC", name: "Acetate" },
  { code: "TI", name: "Titanium" },
];

const LENSES: readonly LensSpec[] = [
  { code: "FR", name: "Chỉ gọng", surcharge: 0 },
  { code: "BL", name: "Tròng chống blue-light", surcharge: 500_000 },
  { code: "PH", name: "Tròng đổi màu", surcharge: 1_000_000 },
];

const FRAME_PRICE: Readonly<Record<string, number>> = {
  Acetate: 1_290_000,
  Titanium: 1_590_000,
  "Acetate râm": 1_190_000,
};

const MISSING_MATERIALS: Readonly<Record<string, readonly string[]>> = {
  "Be sừng": ["Titanium"],
};

const ROUND_FRAME_CATALOG: VariantCatalog = {
  idNamespace: "7a1e4c60-2a53-4a8f-9d0e",
  colors: [
    { code: "DEN", name: "Đen hổ phách" },
    { code: "GACH", name: "Đỏ gạch" },
    { code: "KHOI", name: "Xám khói" },
    { code: "SUNG", name: "Be sừng" },
  ],
  sizes: SIZES,
  materials: MATERIALS,
  lenses: LENSES,
  soldOutCombos: [
    "Đen hổ phách|52□20|Acetate|Tròng chống blue-light",
    "Đỏ gạch|48□20|Acetate|Tròng đổi màu",
    "Đỏ gạch|50□20|Titanium|Tròng chống blue-light",
    "Xám khói|48□20|Titanium|Chỉ gọng",
    "Be sừng|50□20|Acetate|Chỉ gọng",
  ],
  allSoldOut: false,
};

const SQUARE_FRAME_CATALOG: VariantCatalog = {
  idNamespace: "3c9d2f71-8b04-4e6a-b1c7",
  colors: [
    { code: "DEN", name: "Đen hổ phách" },
    { code: "KHOI", name: "Xám khói" },
  ],
  sizes: SIZES,
  materials: MATERIALS,
  lenses: LENSES,
  soldOutCombos: [],
  allSoldOut: true,
};

const SUNGLASSES_CATALOG: VariantCatalog = {
  idNamespace: "9b5e7a12-6c3d-4f8e-2a1b",
  colors: [
    { code: "DEN", name: "Đen hổ phách" },
    { code: "KHOI", name: "Xám khói" },
  ],
  sizes: SIZES,
  materials: [{ code: "AC", name: "Acetate râm" }],
  lenses: null,
  soldOutCombos: ["Xám khói|52□20|Acetate râm|"],
  allSoldOut: false,
};

function comboKey(seed: VariantSeed): string {
  return [seed.color.name, seed.size, seed.material.name, seed.lens?.name ?? ""].join(
    "|",
  );
}

function variantId(namespace: string, index: number): string {
  return `${namespace}-${String(index).padStart(12, "0")}`;
}

function buildVariants(catalog: VariantCatalog): ProductVariant[] {
  const soldOut = new Set(catalog.soldOutCombos);
  const lenses: readonly (LensSpec | null)[] = catalog.lenses ?? [null];
  const variants: ProductVariant[] = [];
  for (const color of catalog.colors) {
    for (const size of catalog.sizes) {
      for (const material of catalog.materials) {
        if (MISSING_MATERIALS[color.name]?.includes(material.name)) continue;
        for (const lens of lenses) {
          const seed = { color, size, material, lens };
          const index = variants.length + 1;
          variants.push({
            id: variantId(catalog.idNamespace, index),
            sku: `ATM-${color.code}-${size.slice(0, 2)}-${material.code}${lens ? `-${lens.code}` : ""}`,
            color: color.name,
            size,
            material: material.name,
            lens_option: lens?.name ?? null,
            price: (FRAME_PRICE[material.name] ?? 0) + (lens?.surcharge ?? 0),
            in_stock:
              !catalog.allSoldOut && !soldOut.has(comboKey(seed)),
          });
        }
      }
    }
  }
  return variants;
}

function valuesOf(
  variants: readonly ProductVariant[],
  attr: VariantAttribute,
): string[] {
  return Array.from(
    new Set(
      variants
        .map((variant) => variant[attr])
        .filter((value): value is string => value !== null),
    ),
  );
}

function optionsOf(variants: readonly ProductVariant[]): ProductOptions {
  return {
    color: valuesOf(variants, "color"),
    size: valuesOf(variants, "size"),
    material: valuesOf(variants, "material"),
    lens_option: valuesOf(variants, "lens_option"),
  };
}

function minPriceOf(variants: readonly ProductVariant[]): number {
  return Math.min(...variants.map((variant) => variant.price));
}

const ROUND_FRAME_IMAGES: readonly ProductImage[] = [
  {
    id: "img-round-flatlay",
    url: "/landing/panel-shell-800.webp",
    alt: "Gọng kính tròn màu đen hổ phách đặt trên nền giấy hồng",
    sort_order: 0,
  },
  {
    id: "img-round-worn",
    url: "/landing/hero-800.webp",
    alt: "Phụ nữ đeo gọng kính tròn đen, chân dung trên nền tối",
    sort_order: 1,
  },
  {
    id: "img-round-angled",
    url: "/landing/panel-boot-800.webp",
    alt: "Gọng kính tròn đen đặt nghiêng trên mặt bàn xám",
    sort_order: 2,
  },
  {
    id: "img-round-profile",
    url: "/landing/final-800.webp",
    alt: "Phụ nữ đeo gọng kính tròn, chụp nghiêng trước nền cây xanh",
    sort_order: 3,
  },
  {
    id: "img-round-lifestyle",
    url: "/landing/panel-lake-800.webp",
    alt: "Phụ nữ đeo gọng kính tròn bên bờ hồ lúc hoàng hôn",
    sort_order: 4,
  },
];

const SQUARE_FRAME_IMAGES: readonly ProductImage[] = [
  {
    id: "img-square-flatlay",
    url: "/landing/panel-boot-800.webp",
    alt: "Gọng kính vuông đen đặt trên mặt bàn xám",
    sort_order: 0,
  },
  {
    id: "img-square-worn",
    url: "/landing/window-forest-800.webp",
    alt: "Người mẫu nam đeo gọng kính vuông trước bức tường đỏ",
    sort_order: 1,
  },
];

const SUNGLASSES_IMAGES: readonly ProductImage[] = [
  {
    id: "img-sun-worn",
    url: "/landing/statement-800.webp",
    alt: null,
    sort_order: 0,
  },
  {
    id: "img-sun-worn-red",
    url: "/landing/window-forest-800.webp",
    alt: "Người mẫu nam đeo kính râm trước bức tường đỏ",
    sort_order: 1,
  },
];

const ROUND_FRAME_DESCRIPTION = `Gọng tròn bo mềm làm từ acetate Ý nhập khẩu, nhẹ và bền, kết hợp bản lề titanium năm mắt không gây dị ứng, trọng lượng chỉ khoảng 18 gram nên đeo cả ngày không hằn tai hay trượt mũi. Đường kính 48–52 mm cùng cầu mắt 20 mm và độ rộng 145 mm phù hợp với nhiều khuôn mặt, đặc biệt là mặt tròn, oval và hơi vuông. Mỗi gọng được đánh bóng thủ công ba lớp để giữ độ trong và bề mặt mịn, sau đó kiểm tra độ cân bằng, độ vặn và độ khít của bản lề trước khi đóng hộp. Khung trước được ghép từ hai lớp acetate trong suốt, tạo chiều sâu cho màu hổ phách và không phai màu theo thời gian.

Gọng được bán riêng tròng. Bạn có thể chọn tròng chống ánh sáng xanh hoặc tròng đổi màu ngay trên trang, hoặc mang đơn kính đến cửa hàng để lắp theo đo.
- Acetate Ý nhẹ, bề mặt đánh bóng thủ công
- Bản lề titanium năm mắt, mở đóng chắc chắn
- Lắp tròng theo đơn tại cửa hàng, giữ nguyên gọng
- Kèm hộp đựng, khăn lau và tua vít nhỏ`;

const SQUARE_FRAME_DESCRIPTION = `Gọng vuông góc bo nhẹ làm từ titanium nguyên khối, nặng khoảng 14 gram, bền và không bị oxy hóa theo thời gian. Bản lề năm mắt linh hoạt, phần đệm mũi silicone trong suốt không để lại vết hằn.

Gọng phù hợp với mặt tròn và oval, tạo cảm giác gương mặt thon gọn hơn. Gọng bán riêng tròng, có thể lắp tròng theo đơn tại cửa hàng.`;

const SUNGLASSES_DESCRIPTION = `Kính râm tròng polarized chặn tia UV400, giảm chói lóa khi lái xe và hoạt động ngoài trời. Gọng acetate râm nhẹ, bản lề năm mắt bền chắc, đệm mũi silicone chống trượt.`;

const EYEWEAR_CATEGORY = {
  id: "c3f1a2b4-0000-4000-8000-000000000012",
  name: "Unisex",
  slug: "unisex",
  breadcrumb: [
    {
      id: "c3f1a2b4-0000-4000-8000-000000000001",
      name: "Kính gọng",
      slug: "kinh-gong",
    },
    {
      id: "c3f1a2b4-0000-4000-8000-000000000005",
      name: "Gọng tròn",
      slug: "gong-tron",
    },
    {
      id: "c3f1a2b4-0000-4000-8000-000000000012",
      name: "Unisex",
      slug: "unisex",
    },
  ],
};

const SUNGLASSES_CATEGORY = {
  id: "c3f1a2b4-0000-4000-8000-000000000021",
  name: "Polarized",
  slug: "polarized",
  breadcrumb: [
    {
      id: "c3f1a2b4-0000-4000-8000-000000000002",
      name: "Kính râm",
      slug: "kinh-ram",
    },
    {
      id: "c3f1a2b4-0000-4000-8000-000000000021",
      name: "Polarized",
      slug: "polarized",
    },
  ],
};

const ROUND_FRAME_REVIEWS: readonly ApiProductReview[] = [
  {
    id: "rev-0004",
    rating: 4,
    content:
      "Titanium nhẹ hơn acetate hẳn. Hơi rộng với mặt nhỏ, nên chọn size 48.",
    created_at: "2026-09-05T11:30:00Z",
    status: "PUBLISHED",
    user: { id: "usr-058", full_name: "Phạm Gia Huy" },
  },
  {
    id: "rev-0001",
    rating: 5,
    content:
      "Gọng nhẹ, đeo cả ngày không hằn tai. Màu đỏ gạch lên mặt rất tự nhiên.",
    created_at: "2026-10-18T09:12:00Z",
    status: "PUBLISHED",
    user: { id: "usr-011", full_name: "Nguyễn Minh Anh" },
  },
  {
    id: "rev-0006",
    rating: 2,
    content: "Đang chờ duyệt: giao hàng chậm hơn dự kiến ba ngày.",
    created_at: "2026-10-20T08:00:00Z",
    status: "PENDING",
    user: { id: "usr-090", full_name: "Đặng Hoàng Long" },
  },
  {
    id: "rev-0003",
    rating: 5,
    content: "Mình mặt tròn mà đeo vẫn hợp, bản lề chắc. Hộp đựng đẹp, đáng tiền.",
    created_at: "2026-09-21T04:05:00Z",
    status: "PUBLISHED",
    user: { id: "usr-042", full_name: "Lê Thu Hà" },
  },
  {
    id: "rev-0005",
    rating: 3,
    content: "Gọng đẹp nhưng màu xám khói thực tế nhạt hơn ảnh một chút.",
    created_at: "2026-08-14T16:20:00Z",
    status: "PUBLISHED",
    user: { id: "usr-073", full_name: "Vũ Ngọc Mai" },
  },
  {
    id: "rev-0002",
    rating: 4,
    content:
      "Chất lượng gọng tốt ở tầm giá. Tròng chống blue-light lắp nhanh, giao hơi chậm một ngày.",
    created_at: "2026-10-02T14:40:00Z",
    status: "PUBLISHED",
    user: { id: "usr-027", full_name: "Trần Quốc Bảo" },
  },
  {
    id: "rev-0007",
    rating: 1,
    content: "Đã ẩn vì vi phạm quy định cộng đồng.",
    created_at: "2026-10-19T08:00:00Z",
    status: "HIDDEN",
    user: { id: "usr-091", full_name: "Bùi Ngọc Sơn" },
  },
];

const SUNGLASSES_REVIEWS: readonly ApiProductReview[] = [
  {
    id: "rev-1002",
    rating: 5,
    content: "Tròng polarized hết chói, đeo lái xe rất ổn.",
    created_at: "2026-11-02T10:00:00Z",
    status: "PUBLISHED",
    user: { id: "usr-120", full_name: "Hoàng Minh Tú" },
  },
  {
    id: "rev-1001",
    rating: 5,
    content: null,
    created_at: "2026-11-12T10:00:00Z",
    status: "PUBLISHED",
    user: { id: "usr-121", full_name: null },
  },
  {
    id: "rev-1003",
    rating: 4,
    content: "Đang chờ duyệt.",
    created_at: "2026-11-15T10:00:00Z",
    status: "PENDING",
    user: { id: "usr-122", full_name: "Ngô Bảo Châu" },
  },
];

const ATELIER_MAT_BRAND = { name: "Atelier Mắt", slug: "atelier-mat" };

const ROUND_FRAME_VARIANTS = buildVariants(ROUND_FRAME_CATALOG);
const SQUARE_FRAME_VARIANTS = buildVariants(SQUARE_FRAME_CATALOG);
const SUNGLASSES_VARIANTS = buildVariants(SUNGLASSES_CATALOG);

export const PRODUCT_FIXTURES: readonly ProductDetail[] = [
  {
    id: "p-1001",
    slug: "gong-kinh-tron-acetate-titanium",
    name: "Gọng kính tròn Acetate – Titanium",
    description: ROUND_FRAME_DESCRIPTION,
    min_price: minPriceOf(ROUND_FRAME_VARIANTS),
    gender: "UNISEX",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.6,
    review_count: 128,
    thumbnail_url: "/landing/panel-shell-800.webp",
    face_tags: ["Oval", "Vuông", "Tim"],
    brand: ATELIER_MAT_BRAND,
    category: EYEWEAR_CATEGORY,
    options: optionsOf(ROUND_FRAME_VARIANTS),
    images: [...ROUND_FRAME_IMAGES],
    variants: ROUND_FRAME_VARIANTS,
  },
  {
    id: "p-2002",
    slug: "gong-kinh-vuong-titanium",
    name: "Gọng kính vuông Titanium",
    description: SQUARE_FRAME_DESCRIPTION,
    min_price: minPriceOf(SQUARE_FRAME_VARIANTS),
    gender: "Unisex",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 0,
    review_count: 0,
    thumbnail_url: "/landing/panel-boot-800.webp",
    face_tags: ["Tròn", "Oval"],
    brand: ATELIER_MAT_BRAND,
    category: EYEWEAR_CATEGORY,
    options: optionsOf(SQUARE_FRAME_VARIANTS),
    images: [...SQUARE_FRAME_IMAGES],
    variants: SQUARE_FRAME_VARIANTS,
  },
  {
    id: "p-3003",
    slug: "kinh-ram-uv400-polarized",
    name: "Kính râm UV400 Polarized",
    description: SUNGLASSES_DESCRIPTION,
    min_price: minPriceOf(SUNGLASSES_VARIANTS),
    gender: "UNISEX",
    has_lens: true,
    warranty_months: 6,
    rating_avg: 4.8,
    review_count: 36,
    thumbnail_url: "/landing/statement-800.webp",
    face_tags: ["Oval", "Vuông"],
    brand: ATELIER_MAT_BRAND,
    category: SUNGLASSES_CATEGORY,
    options: optionsOf(SUNGLASSES_VARIANTS),
    images: [...SUNGLASSES_IMAGES],
    variants: SUNGLASSES_VARIANTS,
  },
];

export type ProductReviewFixture = {
  total: number;
  items: readonly ApiProductReview[];
};

export const PRODUCT_REVIEW_FIXTURES: Readonly<
  Record<string, ProductReviewFixture>
> = {
  "gong-kinh-tron-acetate-titanium": {
    total: 128,
    items: ROUND_FRAME_REVIEWS,
  },
  "gong-kinh-vuong-titanium": { total: 0, items: [] },
  "kinh-ram-uv400-polarized": { total: 36, items: SUNGLASSES_REVIEWS },
};
