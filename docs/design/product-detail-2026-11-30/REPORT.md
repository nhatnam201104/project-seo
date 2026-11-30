# Báo cáo task #22 — mockup trang chi tiết sản phẩm

Phần "Restate" … "Câu hỏi mở" là báo cáo bước S1 (vòng 0). Mục **"Vòng 1 — sửa theo phản hồi của owner"** ngay dưới đây là báo cáo cho vòng sửa đầu tiên; hai bản nháp (a), (b) giữ nguyên.

## Vòng 1 — sửa theo phản hồi của owner

Chỉ sửa trong `docs/design/product-detail-2026-11-30/` (`index.html`, `product-detail.css`, `screenshots/`, file này). Commit: `docs: restack description and reviews in #22 mockup` — **chưa push**, chờ owner duyệt lại.

| # | Owner yêu cầu | Đã làm gì | Nhìn thấy ở screenshot nào |
| --- | --- | --- | --- |
| 1 | Bỏ khung (border/box) quanh Mô tả và Đánh giá | Bỏ `border` 1px ink, nền ink và ô nền trắng của `.pdp-sections` / `.pdp-section`; hai phần nay nằm thẳng trên nền giấy của trang, chỉ giữ gạch chân dưới tiêu đề mục | `1440.png`, `1024.png`, `768.png`, `320.png` (toàn trang), `1440-description-expanded.png` |
| 2 | Mô tả và Đánh giá thành hai hàng riêng xếp chồng dọc, mỗi hàng full chiều rộng | `.pdp-sections` thành một cột (`display: grid; gap: 48px`), gỡ rule hai cột ở ≥768px; Mô tả ở trên, Đánh giá ở dưới, cả hai rộng đúng bằng chiều rộng nội dung (1184px ở 1440) | `1440.png`, `1024.png`, `768.png`, `320.png`; `1440-description-expanded.png` thấy rõ hai hàng |
| 3 | Mô tả dài thì thu gọn, có nút "Xem thêm" / "Thu gọn", HTML/CSS thuần, không JS | Dùng checkbox ẩn + `label` + `-webkit-line-clamp: 3`: đoạn mở đầu bị cắt sau 3 dòng có dấu "…"; tick checkbox thì bỏ clamp và hiện phần còn lại (đoạn 2, gạch đầu dòng, bảng "Chi tiết sản phẩm"); nhãn đổi chữ "XEM THÊM" ↔ "THU GỌN" chỉ bằng CSS `:checked`. Không đụng vào đoạn script có sẵn của trang | Thu gọn: `1440.png`, `1024.png`, `768.png`, `320.png` (đoạn cắt 3 dòng + "XEM THÊM"). Mở: `1440-description-expanded.png` (đủ 4 dòng mở đầu, đoạn 2, 4 gạch đầu dòng, bảng chi tiết, "THU GỌN") |
| 4 | Các review tách bạch, có khoảng cách dọc rõ và một đường kẻ giữa từng review | Mỗi `.pdp-review` có `padding: 24px 0` + `border-top: 1px solid rule` (đường kẻ giữa tóm tắt và review đầu, và giữa mọi cặp review); tên + sao xếp sát nhau bên trái, ngày sang phải bằng `margin-left: auto` | `1440.png`, `1440-description-expanded.png` (rõ nhất), `1024.png`, `768.png`, `320.png` |

Kiểm tra tự động (Playwright, cả 4 viewport + 3 trạng thái): `.pdp-sections` không có border, nền trong suốt; hai phần không giao nhau theo chiều ngang (`sectionsSideBySide = false`); thu gọn → nhãn "Xem thêm", lead bị clamp, phần "more" `display: none`; mở → nhãn "Thu gọn", lead không clamp, phần "more" hiển thị; 5/5 review có `border-top 1px` + `padding-top 24px`; không lỗi JS, không tràn ngang; 6 screenshot cũ đã ghi đè, thêm `1440-description-expanded.png`.

Finish condition vòng 1 (chạy nguyên văn sau commit): `[1] scope OK` · `[2] comment grep OK (no matches)` · `[3] font-family grep OK (only Arial)` · `ls` liệt kê đủ 6 file 320 / 768 / 1024 / 1440 / 1440-selected / 1440-sold-out · **exit 0**. `git diff --name-only origin/main...HEAD` chỉ có file trong thư mục mockup.

Lưu ý về nhánh: `git fetch` lúc bắt đầu vòng này cho thấy `origin/main` đã tiến 4 commit (`5c0fcb6` → `1879fbf`: brand API, migration `V7__unify_status_and_audit_timestamps.sql`, trang `/brands`, thêm link `BRANDS` vào header và footer). Tôi **không** merge/rebase vì task yêu cầu giữ nguyên nhánh và finish condition dùng diff từ merge-base nên vẫn đúng. Hai hệ quả khi merge main: (1) header/footer thật có thêm `BRANDS` / "Thương hiệu" — mockup chưa mirror vì nằm ngoài yêu cầu vòng này; (2) V7 chỉ thêm cột audit timestamp và chuẩn hoá `users.status`, không đổi field nào của product / variant / review, nên contract mock vẫn đúng.

Screenshot mới của vòng 1: `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-description-expanded.png`

## Restate (vòng 0)

Mục tiêu: trang chi tiết sản phẩm storefront `/products/:slug` cho ProjectSale (cửa hàng kính) — người xem chọn variant (màu / size / chất liệu / tròng), thấy đúng **giá và tồn kho theo variant**, và thêm vào giỏ. Vấn đề cần giải ở bước này: chốt bố cục + các trạng thái UI (chưa chọn, còn hàng, sắp hết, hết hàng) bằng mockup tĩnh để user duyệt giao diện **trước khi** đụng `frontend/app`. Bước này chỉ có mockup, chưa implement, chưa push.

## Kết quả

- Nhánh `feature/22-product-detail-page`, base `origin/main` (lúc bắt đầu vòng 0 `git rev-list --count HEAD..origin/main` = 0; sang vòng 1 `origin/main` đã tiến 4 commit — xem mục Vòng 1).
- Commit vòng 0: `docs: add product detail mockup for #22`; commit vòng 1: `docs: restack description and reviews in #22 mockup` — **chưa push**.
- Mockup: `docs/design/product-detail-2026-11-30/index.html` (mở thẳng bằng trình duyệt, không cần build server).

### Đường dẫn mockup

`C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\`

| File | Nội dung |
| --- | --- |
| `index.html` | Trang chi tiết: header guest, breadcrumb, gallery, variant picker, giá + tồn kho, nút thêm vào giỏ, mô tả, đánh giá, footer |
| `product-detail.css` | Toàn bộ style; font khai báo duy nhất là Arial cho cả trang |
| `images/*.webp` | 5 ảnh mẫu sao chép từ `frontend/public/landing` (Unsplash License) |
| `CREDITS.md` | Nguồn ảnh |
| `screenshots/` | 7 ảnh chụp full-page (6 ảnh vòng 0 đã chụp lại ở vòng 1 + `1440-description-expanded.png`) |

### Screenshot (đường dẫn tuyệt đối)

| Viewport | Trạng thái | File |
| --- | --- | --- |
| 320 | Mặc định (chưa chọn variant) | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\320.png` |
| 768 | Mặc định | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\768.png` |
| 1024 | Mặc định | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1024.png` |
| 1440 | Mặc định | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440.png` |
| 1440 | **Variant hết hàng** — nút thêm vào giỏ bị disable, nhãn "HẾT HÀNG" | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-sold-out.png` |
| 1440 | Đã chọn đủ, còn hàng (thêm) | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-selected.png` |
| 1440 | Mô tả đã bấm "Xem thêm" (vòng 1) | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-description-expanded.png` |

Chụp bằng Playwright 1.65.1 (chromium headless, deviceScaleFactor 1, `fullPage: true`). Kiểm tra tự động: không lỗi JS, không tràn ngang ở 4 viewport (`scrollWidth == clientWidth`); trạng thái đã chọn → `disabled=false`, "Còn 14 sản phẩm", `1.790.000 ₫`; trạng thái hết hàng → `disabled=true`, "Hết hàng", `1.590.000 ₫`.

### Output finish condition (chạy nguyên văn sau khi commit)

```
[1] scope OK
[2] comment grep OK (no matches)
[3] font-family grep OK (only Arial)
docs/design/product-detail-2026-11-30/screenshots/1024.png
docs/design/product-detail-2026-11-30/screenshots/1440.png
docs/design/product-detail-2026-11-30/screenshots/1440-selected.png
docs/design/product-detail-2026-11-30/screenshots/1440-sold-out.png
docs/design/product-detail-2026-11-30/screenshots/320.png
docs/design/product-detail-2026-11-30/screenshots/768.png
[4] screenshots listed
FINISH CONDITION exit=0
```

Grep `//` **không** khớp nhầm nào (mockup không có URL ngoài, không CDN, không Google Fonts). Lần chạy đầu tôi bọc sai dấu ngoặc kép nên `grep -v` không lọc được file nào và khối trả 1 — đó là lỗi của wrapper, không phải của mockup; chạy lại từ file script thì pass.

## Contract mock đã bám (schema tới V6, không dùng V7/V8)

| Trường | Cách mockup dùng |
| --- | --- |
| `products.min_price` | Hiển thị "Từ 1.290.000 ₫" khi **chưa chọn đủ** variant |
| `products.name/slug/description` | H1, `<title>`, khối "Mô tả sản phẩm" |
| `products.gender` | Dòng "Giới tính: Unisex" |
| `products.has_lens` | `false` → dòng "Tròng: Chưa kèm, chọn loại tròng bên dưới" |
| `products.warranty_months` | Dòng "Bảo hành: 12 tháng" |
| `products.rating_avg`, `review_count` | 4,6 sao + "128 đánh giá", tóm tắt ở khối đánh giá |
| `product_face_tags` | "Phù hợp khuôn mặt: Oval, Vuông, Tim" (giữ `tag_order`) |
| `product_variants` | 72 variant thật (4 màu × 3 size × 2 chất liệu × 3 tròng), mỗi variant có `sku`, `price`, `stock_qty` riêng |
| `product_images` | 5 ảnh, thứ tự `sort_order`; **không** đổi ảnh theo variant |
| `brands` | `{name, slug}` → "Atelier Mắt" |
| `categories.path` (V6) | Breadcrumb 3 cấp: Kính gọng › Gọng tròn › Unisex |
| `reviews` | Chỉ PUBLISHED; `rating` 1–5, `content`, `created_at` (dd/mm/yyyy), tên người dùng; không có form viết review |
| `products.status` | Không hiển thị, không phụ thuộc |

Tiền VND: `1.290.000 ₫` (`toLocaleString("vi-VN")`).

## Component style tái dùng được từ export

Mockup dùng **giá trị đã implement** trong `frontend/app/components/storefront/storefront.css` (dành cho header/footer/nút) vì trang thật sẽ nằm trong shell đó; component riêng của trang lấy đúng ngôn ngữ hình khối của export. Khác biệt nhỏ về hex giữa export và bản implement (cần user xác nhận, xem câu hỏi mở):

| Token | Stitch export | Đã implement (`--sf-*`) |
| --- | --- | --- |
| Nền | surface `#f9f9f9` | paper `#f7f6f2` |
| Chữ chính | primary `#000000` | ink `#101010` |
| Chữ phụ | secondary `#5d5f5f` | muted `#6e6d68` |
| Viền | outline-variant `#cfc4c5` | rule `#c8c6be` |
| Lỗi | error `#ba1a1a` | danger `#b42318` |

| Thành phần | Trong export | Trong mockup |
| --- | --- | --- |
| Header | `TopNavBar`: cao 64px, nền surface, hairline dưới, nav 14px/700/0.05em uppercase | `.sf-header*` — mirror `StorefrontHeader` đang chạy: sticky 72px (64px ở ≤680), grid 3 cột, hover gạch chân, breakpoint 980/680 |
| Nút chính | `bg-primary text-on-primary border border-primary hover:bg-background`, 14px/600, uppercase, radius 0 | `.pdp-add` — min-height 52px, .74rem/750, tracking .1em; hover đảo màu; `:disabled` opacity .55 + not-allowed |
| Nút viền / pill | `border-1px binary-hover` (EDIT PROFILE), active sidebar `bg-primary text-on-primary` | `.pdp-pill` (size / chất liệu / tròng): viền 1px rule, chọn = nền ink chữ trắng |
| Swatch màu | không có trong export — cùng ngôn ngữ vuông, viền 1px, chọn = outline 2px ink | `.pdp-swatch` |
| Nhãn field | `font-body-sm font-semibold` → implement `.auth-field label` (.7rem/650, uppercase .04em, muted) | `.pdp-option legend` (kèm giá trị đang chọn) |
| Tiêu đề mục / nav label | `font-navigation` 14px/700/0.05em uppercase; `font-label-mono` 12px/500/0.02em cho metadata | `.pdp-section__title`, `.pdp-breadcrumb`, `.pdp-brand`, `.pdp-specs dt`, `.pdp-review__date` |
| Bento hairline | account-overview: `grid gap-1px bg-primary border-1px`, ô nền surface | **Đã gỡ ở vòng 1** theo yêu cầu owner: `.pdp-sections` nay là một cột không viền, không nền |
| Danh sách chia hairline | account recent orders `divide-y divide-outline-variant` | `.pdp-review` (vòng 1: `border-top` 1px + `padding 24px 0` cho từng review), `.pdp-specs > div` |
| Nút chữ "Xem thêm / Thu gọn" | account: `font-label-mono underline` (VIEW ALL) | `.pdp-expand__label` (vòng 1): 0.72rem/700 uppercase tracking .1em, gạch chân ink, min-height 44px |
| Spacing | stack-xs 4 / sm 8 / md 16 / lg 32 / xl 64; margin-mobile 20 / desktop 40 | gap 8 / 20 / 24 / 32; padding ngang `clamp(20px,3vw,48px)` |
| Footer | `border-t border-primary`, nhãn mono | `.sf-footer*` — mirror `StorefrontFooter` (nền ink, 4 cột, breakpoint 1100/680/400) |

## Bản nháp — CHƯA đăng, user duyệt trước

### (a) Body cho issue #22 — `design detail product page`

```markdown
## Mục tiêu
Trang chi tiết sản phẩm storefront `/products/:slug` cho ProjectSale (cửa hàng kính): người xem chọn được variant (màu / size / chất liệu / tròng), thấy đúng giá và tồn kho theo variant, và thêm vào giỏ.

## Phạm vi v1
**Gồm:** gallery, variant picker (color / size / material / lens_option), giá + tồn kho theo variant, nút Thêm vào giỏ (có trạng thái disabled khi hết hàng), tóm tắt rating, bảo hành, breadcrumb, danh sách review.
**Không gồm:** sản phẩm liên quan, Q&A, form viết review, Mua ngay, bộ chọn số lượng.

## Contract dữ liệu (schema tới V6)
- Product: `name`, `slug`, `description`, `min_price` (hiển thị "Từ …" khi chưa chọn đủ variant), `gender`, `has_lens`, `warranty_months`, `rating_avg`, `review_count`, `product_face_tags`.
- Variants: `color`, `size`, `material`, `lens_option`, `price`, `stock_qty` — giá và tồn kho nằm ở **variant**, không ở product.
- Images: theo product, xếp theo `sort_order`; không có ảnh theo variant.
- Brand `{name, slug}`. Breadcrumb dựng từ `categories.path` (tối đa 3 cấp).
- Reviews: chỉ `status = PUBLISHED`; `rating` 1–5, `content`, `created_at`, tên người dùng.
- Tiền VND, định dạng `1.290.000 ₫`.
- Không hiển thị và không phụ thuộc `status` của product (API public tự lọc ACTIVE).

## Trạng thái UI
| Trạng thái | Giá | Tồn kho | Nút |
| --- | --- | --- | --- |
| Chưa chọn đủ variant | Từ {min_price} | "Chọn đủ màu, size, chất liệu và tròng để xem tồn kho" | disabled |
| Đã chọn đủ, còn hàng | price của variant | "Còn n sản phẩm" (≤ 5: "Chỉ còn n sản phẩm") | enabled |
| Đã chọn đủ, hết hàng | price của variant | "Hết hàng" | disabled, nhãn "HẾT HÀNG" |

## Mockup
`docs/design/product-detail-2026-11-30/` — `index.html` + `product-detail.css`, screenshot 320 / 768 / 1024 / 1440 và 1440 hết hàng trong `screenshots/`. Style bám export đã duyệt ở `docs/design/projectsale-approved-2026-08-28/exports/`; font Arial; heading 1.5rem.

## API
Contract đề xuất `GET /api/v1/products/{slug}` và `GET /api/v1/products/{slug}/reviews` xem ở #25.
```

### (b) Comment cho issue #25 — `handle product api`: contract `ProductDetail` đề xuất

```markdown
## Contract đề xuất cho trang chi tiết sản phẩm (#22)

Bám schema tới V6. Response dùng envelope `ApiResponse` (luôn có `error` / `data` / `pagination`), field snake_case, `id` là `public_id`.

### `GET /api/v1/products/{slug}` → `ApiResponse<ProductResponse.Detail>`

Public, không cần đăng nhập. Chỉ trả về product `status = 'ACTIVE'` và `deleted_at IS NULL`; ngoài ra trả 404. Response **không** có field `status`.

{
  "error": null,
  "pagination": null,
  "data": {
    "id": "6f1c…",
    "slug": "gong-kinh-tron-acetate-titanium",
    "name": "Gọng kính tròn Acetate – Titanium",
    "description": "…",
    "min_price": 1290000,
    "gender": "UNISEX",
    "has_lens": false,
    "warranty_months": 12,
    "rating_avg": 4.6,
    "review_count": 128,
    "thumbnail_url": "https://…/thumb.webp",
    "face_tags": ["Oval", "Vuông", "Tim"],
    "brand": { "id": "…", "name": "Atelier Mắt", "slug": "atelier-mat" },
    "category": {
      "id": "…", "name": "Unisex", "slug": "unisex",
      "breadcrumb": [
        { "id": "…", "name": "Kính gọng", "slug": "kinh-gong" },
        { "id": "…", "name": "Gọng tròn", "slug": "gong-tron" },
        { "id": "…", "name": "Unisex", "slug": "unisex" }
      ]
    },
    "options": {
      "color": ["Đen hổ phách", "Đỏ gạch", "Xám khói", "Be sừng"],
      "size": ["48□20", "50□20", "52□20"],
      "material": ["Acetate", "Titanium"],
      "lens_option": ["Chỉ gọng", "Tròng chống blue-light", "Tròng đổi màu"]
    },
    "images": [
      { "id": "…", "url": "https://…/01.webp", "alt": "…", "sort_order": 0 }
    ],
    "variants": [
      {
        "id": "…", "sku": "ATM-RT-DEN-48-AC-FR",
        "color": "Đen hổ phách", "size": "48□20", "material": "Acetate", "lens_option": "Chỉ gọng",
        "price": 1290000, "stock_qty": 12, "in_stock": true
      }
    ]
  }
}

Ghi chú từng field:
- `min_price`: đề xuất **tính từ `MIN(variants.price)`** lúc đọc (loại variant `deleted_at IS NULL`) thay vì tin cột `products.min_price` — tránh lệch khi admin sửa giá variant. Nếu muốn giữ cột thì cần đồng bộ khi upsert variant.
- `options`: giá trị distinct của 4 thuộc tính **kèm thứ tự hiển thị**; client không tự suy ra thứ tự từ `variants`.
- `variants`: đầy đủ mọi tổ hợp đang bán; không có `version`, `deleted_at`. `in_stock = stock_qty > 0` để client không phải tự suy.
- `images`: xếp theo `sort_order` tăng dần; `url` là URL tuyệt đối.
- `category.breadcrumb`: backend tự gỡ `categories.path` (`/1/5/12/`) thành names + slugs theo thứ tự gốc → lá; **không** trả `path` vì chứa id nội bộ.
- `gender`: cột là VARCHAR tự do — cần chốt bộ giá trị (đề xuất `MALE` / `FEMALE` / `UNISEX`).
- `face_tags`: giữ thứ tự `product_face_tags.tag_order`.

### `GET /api/v1/products/{slug}/reviews?page=0&size=10` → `ApiResponse.page<ReviewResponse.Item>`

Chỉ `status = 'PUBLISHED'`, xếp `created_at` giảm dần.

{
  "error": null,
  "data": [
    { "id": "…", "rating": 5, "content": "…", "created_at": "2026-10-18T09:12:00Z", "user": { "id": "…", "full_name": "Nguyễn Minh Anh" } }
  ],
  "pagination": { "page": 0, "size": 10, "totalElements": 128, "totalPages": 13 }
}

Tách endpoint riêng (không nhét vào Detail) để phân trang; `rating_avg` + `review_count` đã có trong Detail nên UI không cần gọi reviews ngay khi mở trang.

### Cần chốt trước khi code
1. `stock_qty`: trả **số chính xác** (UI đang hiện "Còn 14 sản phẩm") hay chỉ boolean? Mockup đang giả định số chính xác.
2. Tên người review: `full_name` đầy đủ hay che một phần (`Nguyễn M. A`)?
3. Có cần phân bố sao (5→1) không? Schema không có sẵn, phải `COUNT(*) GROUP BY rating` — nếu có, đề xuất field `rating_breakdown` ở endpoint reviews.
4. Thiếu tổ hợp (vd. Titanium không có màu Be sừng): `variants` chỉ chứa tổ hợp tồn tại; client disable lựa chọn không khả dụng. Mockup đang giả định đủ 72 tổ hợp.
5. `price` / `min_price`: số nguyên đồng (không decimal) — đúng ý mọi người không?
```

## Câu hỏi mở cho user

1. **Trạng thái mặc định**: hiện là *chưa chọn gì* → "Từ 1.290.000 ₫", nút disabled. Có muốn preselect tổ hợp còn hàng đầu tiên để nút sẵn sàng bấm không?
2. **Tồn kho**: hiện số chính xác ("Còn 14 sản phẩm") hay chỉ "Còn hàng" / "Hết hàng"?
3. **Ngưỡng sắp hết**: ≤ 5 sản phẩm báo "Chỉ còn n sản phẩm" — hợp lý?
4. **Nút Mua ngay + số lượng**: v1 không có. Có cần ở v1?
5. **Tên người review**: đầy đủ hay che một phần?
6. **Biểu đồ phân bố sao**: có cần không (API phải aggregate)?
7. **Thiếu tổ hợp variant**: disable lựa chọn không khả dụng ngay, hay chỉ báo lỗi khi bấm?
8. **Màu**: mockup dùng hex đã implement (`--sf-*`) thay vì hex trong Stitch export (bảng ở trên) để khớp header thật. Bám nguyên export hay giữ như hiện tại?
9. **Khoảng cách header → nội dung**: 24px (trang account là 64px). OK?
10. **Breadcrumb**: hiện dừng ở danh mục lá, không thêm tên sản phẩm. Có muốn thêm?
11. **Ảnh**: ảnh mẫu lấy từ repo (Unsplash) nên không đúng "gọng acetate tròn" — chỉ để xem bố cục.
12. **`.gitignore`**: `/docs` đang bị ignore, thư mục design cũ và mockup này đều phải `git add -f`. Có nên gỡ `/docs` khỏi `.gitignore`? (Nằm ngoài phạm vi ghi của tôi, chưa sửa.)

## Ghi chú kỹ thuật

- Mockup có một đoạn script inline nhỏ: chỉ xử lý đổi giá / tồn kho / nút khi chọn variant và đổi ảnh khi bấm thumbnail. Trạng thái mặc định render sẵn trong HTML, tắt JS vẫn xem được.
- Screenshot chạy bằng Playwright lấy từ checkout chính `E:/Code/ProjectSale/frontend/node_modules` (worktree này không có `node_modules`); script nằm ngoài repo.
