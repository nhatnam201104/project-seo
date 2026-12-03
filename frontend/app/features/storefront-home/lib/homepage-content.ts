import type {
  HeaderNavItem,
  HomeBannerItem,
  HomeCategoryItem,
  HomeFeaturedTab,
  HomeServiceItem,
} from "./homepage.types";

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  {
    key: "gong-kinh",
    label: "Gọng kính",
    href: "/categories/gong-kinh",
    testId: "sf-nav-gong-kinh",
    hasMegaMenu: true,
  },
  {
    key: "trong-kinh",
    label: "Tròng kính",
    href: "/categories/trong-kinh",
    testId: "sf-nav-trong-kinh",
    hasMegaMenu: true,
  },
  {
    key: "kinh-mat",
    label: "Kính mát",
    href: "/categories/kinh-mat",
    testId: "sf-nav-kinh-mat",
    hasMegaMenu: true,
  },
  {
    key: "phu-kien-mat-kinh",
    label: "Phụ kiện",
    href: "/categories/phu-kien-mat-kinh",
    testId: "sf-nav-phu-kien-mat-kinh",
    hasMegaMenu: true,
  },
  {
    key: "about",
    label: "About",
    href: "/#curated-showcase",
    testId: "sf-nav-about",
    hasMegaMenu: false,
  },
];

export const HOME_MAIN_BANNER: HomeBannerItem = {
  id: "main",
  testId: "home-hero-main",
  eyebrow: "Bộ sưu tập Quang học Ấm áp",
  title: "Gọng kính tinh gọn cho nhịp sống mỗi ngày",
  description:
    "Tuyển chọn gọng Acetate thủ công, Beta-Titanium siêu nhẹ và tròng bảo vệ thị lực minh bạch giá.",
  ctaLabel: "Khám phá bộ sưu tập",
  ctaHref: "/products",
  imageUrl: "/landing/hero-1600.webp",
  imageAlt: "Bộ sưu tập gọng kính thanh lịch ProjectSale Eyewear",
};

export const HOME_SUB_BANNERS: readonly HomeBannerItem[] = [
  {
    id: "sub-1",
    testId: "home-hero-sub-1",
    eyebrow: "Gọng nhẹ mỗi ngày",
    title: "Acetate & Titanium tối giản",
    description: "Phom gọng cân bằng sống mũi, đeo êm suốt ngày dài làm việc.",
    ctaLabel: "Xem gọng kính",
    ctaHref: "/categories/gong-kinh",
    imageUrl: "/landing/panel-shell-1600.webp",
    imageAlt: "Gọng kính kim loại và Acetate tinh tế tại ProjectSale",
  },
  {
    id: "sub-2",
    testId: "home-hero-sub-2",
    eyebrow: "Bảo vệ ngoài trời",
    title: "Kính mát UV400 & Tròng đổi màu",
    description: "Chắn tia cực tím dịu mắt khi di chuyển dưới nắng gắt.",
    ctaLabel: "Xem kính mát",
    ctaHref: "/categories/kinh-mat",
    imageUrl: "/landing/statement-1600.webp",
    imageAlt: "Kính mát chống UV400 ngoài trời ProjectSale",
  },
];

export const HOME_SERVICES: readonly HomeServiceItem[] = [
  {
    slug: "tu-van-chon-kinh",
    testId: "home-service-card-tu-van",
    title: "Tư vấn chọn kính",
    summary: "Định hình phom gọng hài hòa với tỷ lệ gương mặt và phong cách cá nhân.",
    href: "/policies/tu-van-chon-kinh",
    imageUrl: "/landing/panel-boot-800.webp",
    imageAlt: "Tư vấn chọn dáng gọng kính phù hợp khuôn mặt",
  },
  {
    slug: "do-mat-mien-phi",
    testId: "home-service-card-do-mat",
    title: "Đo mắt miễn phí",
    summary: "Kiểm tra khúc xạ chuẩn xác cùng kỹ thuật viên giàu kinh nghiệm tại cửa hàng.",
    href: "/policies/do-mat-mien-phi",
    imageUrl: "/landing/panel-ridge-800.webp",
    imageAlt: "Dịch vụ đo khám thị lực miễn phí tiêu chuẩn quang học",
  },
  {
    slug: "minh-bach-xuat-xu",
    testId: "home-service-card-xuat-xu",
    title: "Minh bạch xuất xứ",
    summary: "100% gọng và tròng kính rõ nguồn gốc, niêm yết đầy đủ thông số kỹ thuật.",
    href: "/policies/minh-bach-xuat-xu",
    imageUrl: "/landing/panel-lake-800.webp",
    imageAlt: "Cam kết minh bạch nguồn gốc gọng và tròng kính chính hãng",
  },
  {
    slug: "dich-vu-tan-tam",
    testId: "home-service-card-tan-tam",
    title: "Dịch vụ tận tâm",
    summary: "Cân chỉnh gọng, thay đệm mũi, vệ sinh siêu âm và bảo hành đồng hành lâu dài.",
    href: "/policies/dich-vu-tan-tam",
    imageUrl: "/landing/final-800.webp",
    imageAlt: "Chăm sóc và bảo dưỡng kính tận tâm trọn vòng đời sử dụng",
  },
];

export const HOME_CATEGORIES: readonly HomeCategoryItem[] = [
  {
    slug: "gong-kinh",
    testId: "home-category-card-gong-kinh",
    title: "Gọng kính",
    subtitle: "Acetate, Titanium & dáng gọng thanh thoát",
    href: "/categories/gong-kinh",
    imageUrl: "/landing/panel-shell-800.webp",
    imageAlt: "Danh mục gọng kính ProjectSale",
  },
  {
    slug: "trong-kinh",
    testId: "home-category-card-trong-kinh",
    title: "Tròng kính",
    subtitle: "Lọc ánh sáng xanh, đổi màu & chiết suất cao",
    href: "/categories/trong-kinh",
    imageUrl: "/landing/chip-parka.webp",
    imageAlt: "Danh mục tròng kính quang học ProjectSale",
  },
  {
    slug: "kinh-mat",
    testId: "home-category-card-kinh-mat",
    title: "Kính mát",
    subtitle: "Chống UV400 & phân cực Polarized",
    href: "/categories/kinh-mat",
    imageUrl: "/landing/statement-800.webp",
    imageAlt: "Danh mục kính mát thời trang ProjectSale",
  },
  {
    slug: "phu-kien-mat-kinh",
    testId: "home-category-card-phu-kien-mat-kinh",
    title: "Phụ kiện",
    subtitle: "Hộp da mềm, khăn lau & dung dịch chuyên dụng",
    href: "/categories/phu-kien-mat-kinh",
    imageUrl: "/landing/chip-boot-top.webp",
    imageAlt: "Danh mục phụ kiện chăm sóc kính ProjectSale",
  },
];

export const HOME_FEATURED_TABS: readonly HomeFeaturedTab[] = [
  { key: "all", label: "Tất cả", categorySlug: null },
  { key: "gong-kinh", label: "Gọng kính", categorySlug: "gong-kinh" },
  { key: "trong-kinh", label: "Tròng kính", categorySlug: "trong-kinh" },
  { key: "kinh-mat", label: "Kính mát", categorySlug: "kinh-mat" },
  { key: "phu-kien-mat-kinh", label: "Phụ kiện", categorySlug: "phu-kien-mat-kinh" },
];
