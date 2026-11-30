import type {
  ProductDetail,
  ProductVariant,
} from "../api/product.types";

type VariantInput = Pick<
  ProductVariant,
  "color" | "size" | "material" | "lens_option" | "price" | "in_stock"
>;

export function buildVariant(input: VariantInput): ProductVariant {
  return {
    id: `${input.color}-${input.size}-${input.material}-${input.lens_option}`,
    sku: `${input.color}-${input.size}-${input.material}-${input.lens_option}`,
    ...input,
  };
}

export function buildProduct(
  overrides: Partial<ProductDetail> = {},
): ProductDetail {
  const variants = overrides.variants ?? [
    buildVariant({
      color: "Đen",
      size: "S",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      price: 1_000_000,
      in_stock: false,
    }),
    buildVariant({
      color: "Đen",
      size: "S",
      material: "Acetate",
      lens_option: "Tròng đổi màu",
      price: 1_500_000,
      in_stock: true,
    }),
    buildVariant({
      color: "Đen",
      size: "M",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      price: 1_050_000,
      in_stock: true,
    }),
    buildVariant({
      color: "Đỏ",
      size: "S",
      material: "Titanium",
      lens_option: "Chỉ gọng",
      price: 1_900_000,
      in_stock: true,
    }),
  ];
  return {
    id: "product-1",
    slug: "product-1",
    name: "Gọng kính thử",
    description: null,
    min_price: Math.min(...variants.map((variant) => variant.price)),
    gender: "Unisex",
    has_lens: false,
    warranty_months: 12,
    rating_avg: 4.6,
    review_count: 128,
    thumbnail_url: null,
    face_tags: ["Oval"],
    brand: { name: "Atelier Mắt", slug: "atelier-mat" },
    category: {
      id: "category-1",
      name: "Unisex",
      slug: "unisex",
      breadcrumb: [{ id: "category-1", name: "Unisex", slug: "unisex" }],
    },
    options: {
      color: ["Đen", "Đỏ"],
      size: ["S", "M"],
      material: ["Acetate", "Titanium"],
      lens_option: ["Chỉ gọng", "Tròng đổi màu"],
    },
    images: [],
    variants,
    ...overrides,
  };
}
