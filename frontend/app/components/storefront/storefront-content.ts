export interface PolicySection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export interface PolicyPage {
  readonly slug: string;
  readonly title: string;
  readonly group: "policy" | "service";
  readonly metaDescription: string;
  readonly summary: string;
  readonly sections: readonly PolicySection[];
}

export const POLICY_PAGES: readonly PolicyPage[] = [
  {
    slug: "doi-tra",
    title: "Chính sách đổi trả",
    group: "policy",
    metaDescription:
      "Chính sách đổi trả kính mắt trong 30 ngày tại ProjectSale: hỗ trợ đổi mẫu miễn phí, điều kiện áp dụng và quy trình xử lý nhanh chóng, minh bạch.",
    summary:
      "Khách hàng được hỗ trợ đổi sản phẩm trong vòng 30 ngày kể từ ngày nhận hàng nếu gọng chưa qua chỉnh sửa nhiệt hoặc cắt tròng theo đơn riêng.",
    sections: [
      {
        heading: "Điều kiện áp dụng đổi trả",
        paragraphs: [
          "Sản phẩm còn nguyên vẹn gọng kính, hộp đựng, khăn lau và tem kiểm định chính hãng của ProjectSale.",
        ],
        bullets: [
          "Đổi miễn phí 100% trong 30 ngày nếu sản phẩm có lỗi kỹ thuật từ nhà sản xuất.",
          "Hỗ trợ đổi sang mẫu gọng có giá trị tương đương hoặc cao hơn khi chọn chưa vừa dáng mặt.",
          "Tròng kính cắt theo số đo riêng được bảo hành sai số độ trong 14 ngày đầu sử dụng.",
        ],
      },
      {
        heading: "Quy trình tiếp nhận và hoàn tất",
        paragraphs: [
          "Liên hệ bộ phận hỗ trợ qua hotline hoặc mang sản phẩm trực tiếp đến cửa hàng ProjectSale để kiểm tra tình trạng và thực hiện đổi ngay trong ngày.",
        ],
      },
    ],
  },
  {
    slug: "bao-hanh",
    title: "Chính sách bảo hành",
    group: "policy",
    metaDescription:
      "Bảo hành gọng kính và tròng kính chính hãng từ 6 đến 24 tháng tại ProjectSale, kèm vệ sinh siêu âm và căn chỉnh bản lề trọn đời miễn phí.",
    summary:
      "Mỗi sản phẩm tại ProjectSale đều đi kèm thời hạn bảo hành từ 6 đến 24 tháng cho mối hàn, bản lề và lớp phủ tròng kính tiêu chuẩn.",
    sections: [
      {
        heading: "Phạm vi bảo hành tiêu chuẩn",
        paragraphs: [
          "Áp dụng cho mọi sản phẩm mua trực tiếp trên website hoặc tại hệ thống cửa hàng ProjectSale.",
        ],
        bullets: [
          "Bảo hành lỗi kỹ thuật bản lề, ốc vít, ve mũi và lớp mạ gọng kim loại trong thời hạn ghi trên phiếu.",
          "Miễn phí vệ sinh bằng sóng siêu âm, thay ve mũi silicone và nắn chỉnh gọng trọn đời.",
        ],
      },
      {
        heading: "Các trường hợp không thuộc bảo hành",
        paragraphs: [
          "Các hư hỏng do va đập mạnh, trầy xước bề mặt tròng do vật sắc nhọn hoặc biến dạng do tiếp xúc nhiệt độ cao sẽ được hỗ trợ sửa chữa với chi phí linh kiện ưu đãi.",
        ],
      },
    ],
  },
  {
    slug: "van-chuyen",
    title: "Chính sách vận chuyển",
    group: "policy",
    metaDescription:
      "Miễn phí giao hàng toàn quốc tại ProjectSale với hộp bảo vệ chống sốc chuyên dụng, kiểm tra đơn hàng minh bạch và hỗ trợ giao nhanh nội thành.",
    summary:
      "ProjectSale giao hàng toàn quốc với quy trình đóng gói chống sốc hai lớp và theo dõi trạng thái vận đơn rõ ràng.",
    sections: [
      {
        heading: "Thời gian và phạm vi giao nhận",
        paragraphs: [
          "Đơn hàng gọng kính tiêu chuẩn được xác nhận và bàn giao cho đơn vị vận chuyển ngay trong ngày làm việc.",
        ],
        bullets: [
          "Nội thành TP. Hồ Chí Minh và Hà Nội: giao nhanh trong 24 giờ làm việc.",
          "Các tỉnh thành khác: dự kiến 2 đến 4 ngày làm việc tùy khu vực.",
          "Đơn có cắt tròng theo toa: cần thêm 24 giờ kiểm tra quang tâm trước khi xuất kho.",
        ],
      },
      {
        heading: "Đồng kiểm khi nhận hàng",
        paragraphs: [
          "Khách hàng được kiểm tra ngoại quan hộp kính, đúng mã sản phẩm và phụ kiện đi kèm trước khi thanh toán.",
        ],
      },
    ],
  },
  {
    slug: "thanh-toan",
    title: "Chính sách thanh toán",
    group: "policy",
    metaDescription:
      "Các phương thức thanh toán an toàn tại ProjectSale: thanh toán khi nhận hàng COD, chuyển khoản ngân hàng và xuất hóa đơn điện tử minh bạch.",
    summary:
      "Giá niêm yết trên website đã tách rõ giá gọng và tùy chọn tròng kính, không phát sinh phụ phí ẩn khi thanh toán.",
    sections: [
      {
        heading: "Hình thức thanh toán hỗ trợ",
        paragraphs: [
          "Khách hàng có thể lựa chọn phương thức thuận tiện nhất tại bước đặt hàng.",
        ],
        bullets: [
          "Thanh toán khi nhận hàng (COD) trên toàn quốc.",
          "Chuyển khoản ngân hàng hoặc ví điện tử qua cổng xác thực bảo mật.",
          "Thanh toán trực tiếp bằng thẻ hoặc tiền mặt tại cửa hàng.",
        ],
      },
      {
        heading: "Minh bạch hóa đơn",
        paragraphs: [
          "Hóa đơn điện tử và thông số đơn kính được lưu trực tiếp trong mục Đơn hàng của tôi để tra cứu bất cứ lúc nào.",
        ],
      },
    ],
  },
  {
    slug: "bao-mat",
    title: "Chính sách bảo mật",
    group: "policy",
    metaDescription:
      "Cam kết bảo mật thông tin cá nhân, đơn thuốc thị lực và dữ liệu giao dịch khách hàng tại ProjectSale theo tiêu chuẩn an toàn hiện đại.",
    summary:
      "ProjectSale bảo vệ tuyệt đối thông tin liên hệ, địa chỉ giao nhận và thông số đo mắt của khách hàng, chỉ sử dụng cho mục đích phục vụ đơn hàng.",
    sections: [
      {
        heading: "Mục đích thu thập dữ liệu",
        paragraphs: [
          "Chúng tôi chỉ thu thập các thông tin cần thiết để xác thực tài khoản, giao hàng và lưu giữ lịch sử đơn kính phục vụ bảo hành.",
        ],
        bullets: [
          "Thông tin cá nhân và phiên đăng nhập được mã hóa trong quá trình truyền tải.",
          "Không chia sẻ hay mua bán dữ liệu khách hàng cho bên thứ ba ngoài đối tác vận chuyển.",
        ],
      },
      {
        heading: "Quyền kiểm soát của khách hàng",
        paragraphs: [
          "Bạn có thể cập nhật hồ sơ, quản lý sổ địa chỉ hoặc yêu cầu xóa dữ liệu tài khoản bất kỳ lúc nào qua kênh hỗ trợ chính thức.",
        ],
      },
    ],
  },
];

export const SERVICE_POLICY_PAGES: readonly PolicyPage[] = [
  {
    slug: "tu-van-chon-kinh",
    title: "Tư vấn chọn kính",
    group: "service",
    metaDescription:
      "Dịch vụ tư vấn chọn gọng kính theo tỷ lệ khuôn mặt, cầu mũi và phong cách cá nhân bởi đội ngũ chuyên viên quang học ProjectSale.",
    summary:
      "Chuyên viên của ProjectSale giúp bạn chọn đúng phom gọng, kích thước cầu mũi và độ rộng càng kính để đeo êm suốt cả ngày.",
    sections: [
      {
        heading: "Chọn gọng theo cấu trúc khuôn mặt",
        paragraphs: [
          "Mỗi dáng mặt tròn, vuông, trái xoan hay trái tim đều có tỷ lệ khung kính tương ứng giúp cân đối đường nét tự nhiên.",
        ],
        bullets: [
          "Đo kiểm thông số mắt kính, khoảng cách đồng tử và độ nghiêng gọng phù hợp.",
          "Gợi ý chất liệu Acetate, Titanium hoặc TR90 dựa trên tần suất sử dụng.",
        ],
      },
      {
        heading: "Trải nghiệm không áp lực",
        paragraphs: [
          "Khách hàng được thử nhiều mẫu gọng thực tế tại cửa hàng hoặc nhận tư vấn trực tuyến dựa trên số đo gọng đang đeo.",
        ],
      },
    ],
  },
  {
    slug: "do-mat-mien-phi",
    title: "Đo mắt miễn phí",
    group: "service",
    metaDescription:
      "Quy trình đo khám khúc xạ miễn phí chuẩn quang học tại ProjectSale: kiểm tra thị lực chính xác bằng thiết bị hiện đại không cần mua hàng.",
    summary:
      "ProjectSale cung cấp dịch vụ đo khúc xạ và kiểm tra sức khỏe thị lực định kỳ hoàn toàn miễn phí với kỹ thuật viên chuyên môn cao.",
    sections: [
      {
        heading: "Quy trình đo thị lực chuẩn xác",
        paragraphs: [
          "Thời gian đo kéo dài 15–20 phút qua các bước kiểm tra máy tự động, soi khúc xạ chủ quan và thử kính thực tế.",
        ],
        bullets: [
          "Đo độ cận, viễn, loạn thị và kiểm tra điều tiết hai mắt.",
          "Đo khoảng cách đồng tử (PD) chính xác cho từng loại tròng đơn hoặc đa tròng.",
          "Nhận phiếu kết quả thị lực chi tiết hoàn toàn miễn phí.",
        ],
      },
      {
        heading: "Lưu hồ sơ đơn kính dài hạn",
        paragraphs: [
          "Thông số đo mắt được lưu an toàn để tiện đối chiếu sự thay đổi thị lực trong các lần kiểm tra định kỳ mỗi 6 tháng.",
        ],
      },
    ],
  },
  {
    slug: "minh-bach-xuat-xu",
    title: "Minh bạch xuất xứ",
    group: "service",
    metaDescription:
      "Cam kết 100% gọng kính và tròng kính chính hãng tại ProjectSale với đầy đủ tem chống giả, thông số vật liệu và bảng giá công khai.",
    summary:
      "Tất cả gọng kính và tròng kính tại ProjectSale đều công khai nguồn gốc thương hiệu, thông số vật liệu và bảng giá tách biệt.",
    sections: [
      {
        heading: "Kiểm định chất lượng đầu vào",
        paragraphs: [
          "Mỗi lô hàng nhập về đều trải qua bước kiểm tra độ bền bản lề, chứng từ phân phối và thông số chống tia UV400.",
        ],
        bullets: [
          "Cung cấp đầy đủ bao bì, thẻ bảo hành chính hãng và mã sản phẩm đối chiếu.",
          "Tròng kính cắt lắp trực tiếp trước sự quan sát của khách hàng hoặc kèm vỏ bao tròng nguyên seal.",
        ],
      },
      {
        heading: "Báo giá rõ ràng từng hạng mục",
        paragraphs: [
          "Giá gọng và giá các gói tròng chống ánh sáng xanh, tròng đổi màu được hiển thị minh bạch trên từng trang sản phẩm.",
        ],
      },
    ],
  },
  {
    slug: "dich-vu-tan-tam",
    title: "Dịch vụ tận tâm",
    group: "service",
    metaDescription:
      "Dịch vụ chăm sóc kính trọn đời tại ProjectSale: căn chỉnh gọng vừa tai mũi, vệ sinh siêu âm và thay phụ kiện miễn phí cho mọi khách hàng.",
    summary:
      "Trải nghiệm tại ProjectSale tiếp tục sau khi bạn mang kính về nhà với dịch vụ căn chỉnh, bảo dưỡng và vệ sinh kính định kỳ miễn phí.",
    sections: [
      {
        heading: "Chăm sóc kính trọn đời",
        paragraphs: [
          "Gọng kính sau thời gian sử dụng có thể bị lỏng ốc hoặc lệch cân bằng hai bên càng kính.",
        ],
        bullets: [
          "Siết ốc, thay đệm mũi silicone và cân chỉnh độ ôm tai hoàn toàn miễn phí.",
          "Vệ sinh tròng và khe gọng bằng bể siêu âm chuyên dụng chỉ trong 5 phút.",
        ],
      },
      {
        heading: "Hỗ trợ đồng hành nhanh chóng",
        paragraphs: [
          "Đội ngũ kỹ thuật luôn sẵn sàng hỗ trợ trực tiếp tại cửa hàng hoặc hướng dẫn bảo quản đúng cách qua hotline chăm sóc khách hàng.",
        ],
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
