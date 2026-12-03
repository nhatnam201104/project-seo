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
  {
    slug: "doi-tra",
    title: "Chính sách đổi trả",
    kicker: "Chính sách khách hàng",
    description:
      "Hỗ trợ đổi trả gọng kính nguyên vẹn trong 30 ngày nếu không hợp dáng mặt hoặc phát sinh lỗi kỹ thuật.",
    sections: [
      {
        heading: "Thời hạn và điều kiện áp dụng",
        body: "Khách hàng có thể đổi sang mẫu gọng khác hoặc hoàn trả trong vòng 30 ngày kể từ ngày nhận hàng với sản phẩm còn nguyên tem, hộp và phụ kiện đi kèm.",
      },
      {
        heading: "Trường hợp tròng cắt theo đơn",
        body: "Với tròng kính gia công riêng theo số đo khúc xạ, ProjectSale hỗ trợ đo lại và thay tròng miễn phí một lần nếu số đo thực tế có sai lệch.",
      },
    ],
  },
  {
    slug: "bao-hanh",
    title: "Chính sách bảo hành",
    kicker: "Chính sách khách hàng",
    description:
      "Bảo hành gọng kính chính hãng đến 12 tháng cho lỗi bản lề, mối hàn và lớp mạ theo tiêu chuẩn nhà sản xuất.",
    sections: [
      {
        heading: "Phạm vi bảo hành kỹ thuật",
        body: "Các lỗi kết cấu như bung mối hàn, kẹt bản lề hoặc bong lớp phủ không do va đập mạnh được sửa chữa hoặc thay linh kiện miễn phí trong thời hạn bảo hành.",
      },
      {
        heading: "Bảo dưỡng trọn đời",
        body: "Mọi sản phẩm mua tại ProjectSale được vệ sinh bằng sóng siêu âm, siết ốc và thay đệm mũi silicone định kỳ miễn phí.",
      },
    ],
  },
  {
    slug: "van-chuyen",
    title: "Chính sách vận chuyển",
    kicker: "Chính sách khách hàng",
    description:
      "Giao hàng toàn quốc đóng gói hộp chống sốc, hỗ trợ kiểm tra ngoại quan trước khi thanh toán.",
    sections: [
      {
        heading: "Thời gian giao nhận dự kiến",
        body: "Đơn nội thành giao trong 24–48 giờ; đơn liên tỉnh giao trong 2–4 ngày làm việc thông qua đối tác vận chuyển có mã theo dõi trực tuyến.",
      },
      {
        heading: "Đóng gói an toàn quang học",
        body: "Kính luôn đi kèm hộp cứng, khăn sợi siêu mịn và lớp đệm chống va đập để bảo vệ phom gọng nguyên vẹn khi đến tay bạn.",
      },
    ],
  },
  {
    slug: "thanh-toan",
    title: "Chính sách thanh toán",
    kicker: "Chính sách khách hàng",
    description:
      "Thanh toán minh bạch, tách rõ giá gọng và tròng kính cùng nhiều phương thức linh hoạt.",
    sections: [
      {
        heading: "Minh bạch chi phí trước khi xác nhận",
        body: "Mọi đơn hàng hiển thị rõ đơn giá gọng, tùy chọn tròng và ưu đãi áp dụng trước bước thanh toán cuối cùng.",
      },
      {
        heading: "Phương thức thanh toán được hỗ trợ",
        body: "Hỗ trợ thanh toán khi nhận hàng (COD), chuyển khoản ngân hàng nhanh QR và thẻ thanh toán nội địa/quốc tế tại cửa hàng.",
      },
    ],
  },
  {
    slug: "bao-mat",
    title: "Chính sách bảo mật",
    kicker: "Chính sách khách hàng",
    description:
      "Cam kết bảo vệ thông tin tài khoản, địa chỉ giao hàng và hồ sơ thị lực cá nhân của khách hàng.",
    sections: [
      {
        heading: "Mục đích lưu trữ dữ liệu",
        body: "Thông tin liên hệ và lịch sử đơn hàng chỉ được sử dụng cho giao nhận, bảo hành và hỗ trợ kỹ thuật theo yêu cầu của khách hàng.",
      },
      {
        heading: "Quyền kiểm soát tài khoản",
        body: "Bạn có thể cập nhật thông tin cá nhân, địa chỉ giao hàng hoặc yêu cầu ngừng nhận thông báo tiếp thị bất kỳ lúc nào trong trang tài khoản.",
      },
    ],
  },
];

export const SERVICE_POLICY_PAGES: readonly PolicyPage[] = [
  {
    slug: "tu-van-chon-kinh",
    title: "Tư vấn chọn kính",
    kicker: "Dịch vụ chăm sóc thị lực",
    description:
      "Tư vấn chọn dáng gọng cân đối theo hình dáng khuôn mặt, độ rộng cầu mũi và thói quen sử dụng.",
    sections: [
      {
        heading: "Chọn gọng hài hòa tỷ lệ gương mặt",
        body: "Kỹ thuật viên và chuyên viên tư vấn giúp bạn đối chiếu thông số cầu mũi, bề ngang tròng và độ dài càng kính để đạt cảm giác đeo cân đối, không trượt hay ép thái dương.",
      },
      {
        heading: "Đề xuất chất liệu theo tần suất đeo",
        body: "Gợi ý Beta-Titanium siêu nhẹ cho người đeo cả ngày, Acetate nguyên khối cho độ bền màu cao hoặc TR90 linh hoạt cho hoạt động năng động.",
      },
    ],
  },
  {
    slug: "do-mat-mien-phi",
    title: "Đo mắt miễn phí",
    kicker: "Dịch vụ chăm sóc thị lực",
    description:
      "Đo khúc xạ và kiểm tra thị lực hoàn toàn miễn phí bằng hệ thống máy đo chuẩn xác tại cửa hàng.",
    sections: [
      {
        heading: "Quy trình đo mắt tiêu chuẩn",
        body: "Thực hiện đo khúc xạ khách quan kết hợp thử kính thực tế trong điều kiện ánh sáng đọc chữ và nhìn xa để bảo đảm độ cầu, độ loạn và khoảng cách đồng tử chính xác.",
      },
      {
        heading: "Không bắt buộc mua hàng",
        body: "Bạn luôn được chào đón kiểm tra mắt định kỳ mỗi 6 tháng hoàn toàn miễn phí và nhận phiếu thông số khúc xạ rõ ràng.",
      },
    ],
  },
  {
    slug: "minh-bach-xuat-xu",
    title: "Minh bạch xuất xứ",
    kicker: "Dịch vụ chăm sóc thị lực",
    description:
      "100% gọng và tròng kính phân phối chính hãng, công khai nguồn gốc, chất liệu và thông số kỹ thuật.",
    sections: [
      {
        heading: "Kiểm định rõ ràng từng thương hiệu",
        body: "Mỗi sản phẩm đều ghi rõ thương hiệu, mã SKU, chất liệu cấu thành, kích thước 3 thông số và xuất xứ nhập khẩu chính ngạch.",
      },
      {
        heading: "Bao bì và tem xác thực nguyên bản",
        body: "Tròng cắt đơn được bàn giao kèm bao bì niêm phong gốc từ hãng tròng kính để khách hàng kiểm chứng chiết suất và lớp phủ tính năng.",
      },
    ],
  },
  {
    slug: "dich-vu-tan-tam",
    title: "Dịch vụ tận tâm",
    kicker: "Dịch vụ chăm sóc thị lực",
    description:
      "Đồng hành bảo dưỡng, căn chỉnh gọng, thay đệm mũi và vệ sinh siêu âm miễn phí trọn đời sử dụng.",
    sections: [
      {
        heading: "Căn chỉnh phom gọng cá nhân hóa",
        body: "Khi nhận kính hoặc sau thời gian sử dụng, bạn có thể ghé cửa hàng để nắn chỉnh độ nghiêng càng kính và độ ôm vành tai hoàn toàn miễn phí.",
      },
      {
        heading: "Chăm sóc sau bán hàng nhanh chóng",
        body: "Mọi thắc mắc về thích nghi tròng mới, bảo hành linh kiện hoặc đổi mẫu đều được tiếp nhận và xử lý rõ ràng qua hotline hoặc tại quầy.",
      },
    ],
  },
];

export const ALL_POLICY_PAGES: readonly PolicyPage[] = [
  ...POLICY_PAGES,
  ...SERVICE_POLICY_PAGES,
];

export const STORE_ABOUT = {
  summary:
    "Gọng đẹp — giá minh bạch. Chọn kính theo khuôn mặt, tròng đúng nhu cầu, giao hàng toàn quốc.",
  links: [
    { label: "Về ProjectSale", href: "/#curated-showcase" },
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
  return ALL_POLICY_PAGES.find((policy) => policy.slug === slug);
}
