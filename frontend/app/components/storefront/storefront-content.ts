export interface PolicySection {
  readonly heading: string;
  readonly body: string;
}

export interface PolicyPage {
  slug: string;
  title: string;
  kicker?: string;
  description?: string;
  sections?: readonly PolicySection[];
}

export const POLICY_PAGES: readonly PolicyPage[] = [
  { slug: "doi-tra", title: "Chính sách đổi trả" },
  { slug: "bao-hanh", title: "Chính sách bảo hành" },
  { slug: "van-chuyen", title: "Chính sách vận chuyển" },
  { slug: "thanh-toan", title: "Chính sách thanh toán" },
  { slug: "bao-mat", title: "Chính sách bảo mật" },
];

export const SERVICE_POLICY_PAGES: readonly PolicyPage[] = [];

export const ALL_POLICY_PAGES: readonly PolicyPage[] = [
  ...POLICY_PAGES,
  ...SERVICE_POLICY_PAGES,
];

export const STORE_ABOUT = {
  summary:
    "Gọng đẹp — giá minh bạch. Chọn kính theo khuôn mặt, tròng đúng nhu cầu, giao hàng toàn quốc.",
  links: [
    { label: "Về ProjectSale", href: "/#manifesto" },
    { label: "Sản phẩm", href: "/products" },
    { label: "Thương hiệu", href: "/brands" },
    { label: "Danh mục sản phẩm", href: "/categories" },
  ],
} as const;

export const STORE_CONTACT = {
  email: "hotro@projectsale.vn",
  phone: { display: "0900 000 000", tel: "+84900000000" },
  address: "123 Đường Mẫu, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
} as const;

export function findPolicy(slug: string | undefined): PolicyPage | undefined {
  return POLICY_PAGES.find((policy) => policy.slug === slug);
}
