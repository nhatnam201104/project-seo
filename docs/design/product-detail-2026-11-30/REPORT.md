# Báo cáo task #22 — mockup trang chi tiết sản phẩm

Báo cáo có bốn vòng, mới nhất ở trên: **Vòng 3** → Vòng 2 (owner duyệt kèm sửa) → Vòng 1 → Vòng 0. Phần "Restate" … "Câu hỏi mở" là báo cáo vòng 0, đã được cập nhật theo quyết định của owner; hai bản nháp (a), (b) ở cuối phản ánh trạng thái mới nhất và vẫn **CHƯA đăng**.

## Vòng 3 — lựa chọn hết hàng / không tồn tại: xám mờ kiểu Shopee

Chỉ sửa trong `docs/design/product-detail-2026-11-30/`. Commit: `docs: grey out unavailable options in #22 mockup` — **chưa push**, chưa rebase, chờ owner duyệt. Ảnh tham khảo của owner: ô "Màu trắng" trong `22-ref-shopee-disabled.png`.

| Owner yêu cầu | Đã làm gì | Nhìn thấy ở screenshot nào |
| --- | --- | --- |
| Lựa chọn hết hàng hiện xám mờ kiểu Shopee | Thêm token `--sf-option-disabled-bg: #f5f5f5`, `--sf-option-disabled-border: #e0e0e0`, `--sf-option-disabled-text: #bdbdbd`. Pill xám: nền xám nhạt, viền xám nhạt, chữ xám. Swatch xám: chip `opacity: 0.4`, viền xám nhạt, tên chữ xám | `1440-sold-out.png` (đang chọn Đỏ gạch → pill "Tròng đổi màu" xám vì variant đó hết hàng); `1440-disabled-zoom.png` |
| Bỏ gạch chéo và gạch ngang chữ | Gỡ `linear-gradient` gạch chéo trên chip và `text-decoration: line-through` ở pill lẫn tên swatch; CSS không còn `line-through` | `1440-disabled-zoom.png`, `1440-unavailable-combo.png` |
| `cursor: not-allowed`, không hover, vẫn giữ `disabled` cho accessibility | Giữ `input.disabled = true` (không focus được bằng bàn phím, trình đọc màn hình báo "disabled"); hover của ô xám không đổi viền | Kiểm tra computed style: cursor `not-allowed`, hover viền giữ `#e0e0e0` |
| Cùng một style xám cho "dẫn tới variant hết hàng" và "dẫn tới tổ hợp không tồn tại" | Một luật duy nhất trong script: lựa chọn bị disable khi **không có variant còn hàng nào** khớp với nó và các thuộc tính đã chọn — phủ cả hai trường hợp (không có variant, hoặc variant có nhưng hết hàng). Ô đang chọn không bao giờ bị disable và giữ nguyên style | `1440-disabled-zoom.png` — cùng lúc thấy "Be sừng" xám (Titanium × Be sừng không tồn tại) và "Chỉ gọng" xám (Xám khói × 48□20 × Titanium × Chỉ gọng hết hàng), cùng kiểu xám |
| Giữ nguyên mọi thứ khác | Không đổi gì ngoài style ô disabled và luật disable | `320.png`, `768.png`, `1024.png`, `1440.png` (trạng thái mặc định không có ô xám nào) |

Hệ quả hành vi: vì lựa chọn dẫn tới variant hết hàng đã bị khóa, người dùng **không thể** chọn được một tổ hợp hết hàng qua UI nữa; nút "HẾT HÀNG" chỉ còn xuất hiện khi toàn bộ sản phẩm hết hàng (`1440-no-stock-left.png`: cả 12 ô đều xám, "TỪ 1.290.000 ₫", không chọn gì).

Screenshot vòng 3 (thư mục `…\screenshots\`): `320.png`, `768.png`, `1024.png`, `1440.png`, `1440-sold-out.png`, `1440-unavailable-combo.png` (chọn Titanium → "Be sừng" và "Xám khói" xám), `1440-disabled-zoom.png` (zoom 3× variant picker ở trạng thái Xám khói · 48□20 · Titanium · Tròng chống blue-light), cùng `1440-description-expanded.png` và `1440-no-stock-left.png` chụp lại cho đồng bộ. Trạng thái chọn: `1440-sold-out.png` chọn Đỏ gạch; `1440-unavailable-combo.png` chọn Titanium; `1440-disabled-zoom.png` chọn Xám khói + Titanium + Tròng chống blue-light.

Kiểm tra tự động (Playwright): mặc định ở 4 viewport không ô nào disabled; `1440-sold-out` → chỉ `lens-photo` disabled; `1440-unavailable-combo` → `color-khoi` + `color-sung` disabled; trạng thái zoom → `color-sung` + `lens-frame` disabled; `1440-no-stock-left` → cả 12 ô disabled; computed style của pill xám: nền `rgb(245,245,245)`, chữ `rgb(189,189,189)`, viền `rgb(224,224,224)`, `text-decoration: none`, cursor `not-allowed`; chip swatch xám: `opacity 0.4`, không còn background-image gạch chéo; không lỗi JS, không tràn ngang.

Quyết định mới của owner (đã ghi vào bản nháp): `price` / `min_price` là **số nguyên đồng**; câu này đã rời mục "Cần chốt".

## Vòng 2 — owner duyệt kèm sửa

Chỉ sửa trong `docs/design/product-detail-2026-11-30/`. Commit: `docs: apply owner review round 2 to #22 mockup` — **chưa push**, nhánh giữ nguyên (chưa rebase), chờ owner duyệt lần cuối.

| # | Owner yêu cầu | Đã làm gì | Nhìn thấy ở screenshot nào |
| --- | --- | --- | --- |
| 1 | Dòng tóm tắt khối Đánh giá: đổi "4,6 trên 5" → **"4.6/5"**, bỏ chữ "trên"; căn thẳng hàng sao, số, chữ | `.pdp-reviews__score` chỉ còn chuỗi "4.6/5" (1.5rem/800, line-height 1), gỡ `<small>trên 5</small>`; hàng tóm tắt `align-items: center`, "128 đánh giá" đặt `line-height: 1` để tâm dọc của sao / số / chữ trùng nhau | `1440.png`, `1440-description-expanded.png`, `1024.png`, `768.png`, `320.png`; ảnh zoom `1440-rating-zoom.png` (phóng 3× cả hai dòng "4.6/5") |
| 2 | Dòng rating cạnh tiêu đề dùng cùng định dạng "4.6/5" | `.pdp-rating b` đổi thành "4.6/5" (0.875rem/700), các con của hàng đặt `line-height: 1` | `1440.png` (dòng dưới tên sản phẩm); nửa trên của `1440-rating-zoom.png` |
| 3 | Khối "Chi tiết sản phẩm": bỏ Chất liệu / Size / Loại tròng, giữ Thương hiệu | Bảng `pdp-facts` chỉ còn một dòng "Thương hiệu: Atelier Mắt" | `1440-description-expanded.png` (bấm "Xem thêm" mới thấy khối này) |
| 4 | Mặc định chọn sẵn tổ hợp còn hàng đầu tiên theo thứ tự options → giá thật, nút bấm được; "Từ {min_price}" chỉ khi không còn tổ hợp nào còn hàng | HTML tĩnh đã `checked` sẵn Đen hổ phách · 48□20 · Acetate · Chỉ gọng (tổ hợp đầu theo thứ tự options còn hàng), giá 1.290.000 ₫ không có "Từ", "Còn hàng", nút enabled. Script: lúc mở trang, nếu tổ hợp đang chọn không còn hàng thì chọn tổ hợp còn hàng đầu tiên theo thứ tự options; nếu không còn tổ hợp nào còn hàng thì bỏ chọn hết và hiện "Từ {min_price}" | Mặc định: `1440.png`, `1024.png`, `768.png`, `320.png`. Trạng thái "không còn tổ hợp nào còn hàng" (dữ liệu mô phỏng toàn bộ hết hàng): `1440-no-stock-left.png` — "TỪ 1.290.000 ₫", không chọn gì, "Hết hàng", nút disabled |
| 5 | Tồn kho chỉ "Còn hàng" / "Hết hàng", không hiện số, bỏ ngưỡng "Chỉ còn n" | Dòng tồn kho chỉ còn hai nhãn; gỡ `data-level="low"` và mọi số lượng; dữ liệu mock đổi từ `stock_qty` sang `in_stock` (boolean) | `1440.png` ("Còn hàng"), `1440-sold-out.png` ("Hết hàng", nút disabled "HẾT HÀNG") |
| 6 | Tổ hợp không tồn tại thì khóa lựa chọn ngay dựa trên các thuộc tính đã chọn; dữ liệu mock phải có tổ hợp không tồn tại | Bỏ toàn bộ variant Titanium × Be sừng (63 variant thay vì 72). Khi chọn một thuộc tính, mỗi lựa chọn của các thuộc tính khác được kiểm tra: không có variant nào khớp thì `input.disabled = true`, không bấm được và không focus được. Chọn Titanium → màu Be sừng bị khóa (và ngược lại). Vòng 1 của kiểu đánh dấu là gạch chéo; **vòng 3 đã đổi sang xám mờ kiểu Shopee** và mở rộng cho cả lựa chọn dẫn tới variant hết hàng | `1440-unavailable-combo.png` (đang chọn Titanium, swatch Be sừng xám) |

Các điểm giữ nguyên theo yêu cầu: không nút Mua ngay, không ô số lượng; tên người đánh giá đầy đủ; không biểu đồ phân bố sao; màu `--sf-*`; khoảng cách header → nội dung 24px; breadcrumb không thêm tên sản phẩm; không sửa `.gitignore` (vẫn `git add -f`).

Kiểm tra tự động (Playwright, qua local server): cả 4 viewport ở trạng thái mặc định → 4 radio đúng tổ hợp, không option nào disabled, giá `1.290.000 ₫`, không có "Từ", "Còn hàng", nút enabled; `1440-sold-out` → "Hết hàng", nút disabled, Be sừng khóa; `1440-unavailable-combo` → Titanium đang chọn, `input#color-sung` disabled, giá 1.590.000 ₫, "Còn hàng"; `1440-description-expanded` → "Thu gọn", phần more hiển thị; `1440-no-stock-left` → không radio nào checked, có "Từ", "Hết hàng", nút disabled; không lỗi JS, không tràn ngang.

Danh sách screenshot sau vòng 2 (thư mục `…\screenshots\`): `320.png`, `768.png`, `1024.png`, `1440.png`, `1440-sold-out.png`, `1440-unavailable-combo.png`, `1440-description-expanded.png`, `1440-no-stock-left.png`, `1440-rating-zoom.png`. File `1440-selected.png` của vòng 0 đã **xóa** vì trạng thái mặc định giờ chính là trạng thái đã chọn.

Finish condition vòng 2 (chạy nguyên văn sau khi commit): xem mục "Output finish condition" bên dưới.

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
- Commit vòng 0: `docs: add product detail mockup for #22`; vòng 1: `docs: restack description and reviews in #22 mockup`; vòng 2: `docs: apply owner review round 2 to #22 mockup`; vòng 3: `docs: grey out unavailable options in #22 mockup` — **chưa push**.
- Mockup: `docs/design/product-detail-2026-11-30/index.html` (mở thẳng bằng trình duyệt, không cần build server).

### Đường dẫn mockup

`C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\`

| File | Nội dung |
| --- | --- |
| `index.html` | Trang chi tiết: header guest, breadcrumb, gallery, variant picker, giá + tồn kho, nút thêm vào giỏ, mô tả, đánh giá, footer |
| `product-detail.css` | Toàn bộ style; font khai báo duy nhất là Arial cho cả trang |
| `images/*.webp` | 5 ảnh mẫu sao chép từ `frontend/public/landing` (Unsplash License) |
| `CREDITS.md` | Nguồn ảnh |
| `screenshots/` | 9 ảnh full-page + 2 ảnh zoom (danh sách hiện hành ở mục Vòng 3) |

### Screenshot (đường dẫn tuyệt đối, hiện hành sau vòng 3)

| Viewport | Trạng thái | File |
| --- | --- | --- |
| 320 | Mặc định (tổ hợp đầu còn hàng đã chọn sẵn) | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\320.png` |
| 768 | Mặc định | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\768.png` |
| 1024 | Mặc định | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1024.png` |
| 1440 | Mặc định — tổ hợp chọn sẵn, giá thật 1.290.000 ₫, nút bấm được | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440.png` |
| 1440 | **Lựa chọn dẫn tới variant hết hàng** — chọn Đỏ gạch, pill "Tròng đổi màu" xám mờ | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-sold-out.png` |
| 1440 | **Tổ hợp không tồn tại** — chọn Titanium, "Be sừng" xám (cùng kiểu xám với "Xám khói" đã hết hàng) | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-unavailable-combo.png` |
| 1440 (zoom 3×) | Variant picker: ô đang chọn, ô bình thường, ô xám (swatch + pill) | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-disabled-zoom.png` |
| 1440 | Mô tả đã bấm "Xem thêm" | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-description-expanded.png` |
| 1440 | Không còn tổ hợp nào còn hàng — "TỪ 1.290.000 ₫", cả 12 ô xám | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-no-stock-left.png` |
| 1440 (zoom 3×) | Hai dòng "4.6/5" — căn thẳng hàng | `C:\Users\Nhat Nam\orca\workspaces\ProjectSale\feature-22-product-detail-page\docs\design\product-detail-2026-11-30\screenshots\1440-rating-zoom.png` |

Chụp bằng Playwright 1.65.1 (chromium headless, deviceScaleFactor 1, `fullPage: true`; ảnh zoom dùng deviceScaleFactor 3).

### Output finish condition (vòng 3, chạy nguyên văn sau khi commit)

```
[1] scope OK
[2] comment grep OK (no matches)
[3] font-family grep OK (only Arial)
[4] line-through grep OK (no matches)
docs/design/product-detail-2026-11-30/screenshots/1440.png
docs/design/product-detail-2026-11-30/screenshots/1440-disabled-zoom.png
docs/design/product-detail-2026-11-30/screenshots/1440-sold-out.png
docs/design/product-detail-2026-11-30/screenshots/1440-unavailable-combo.png
docs/design/product-detail-2026-11-30/screenshots/320.png
[5] screenshots listed
FINISH CONDITION exit=0
```

Grep `//` không khớp nhầm nào (mockup không có URL ngoài, không CDN, không Google Fonts). Grep `line-through` của vòng 3 không khớp dòng nào trong `product-detail.css`.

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
| `product_variants` | 63 variant thật (4 màu × 3 size × 2 chất liệu × 3 tròng, **bỏ** Titanium × Be sừng để có tổ hợp không tồn tại), mỗi variant có `sku`, `price`, `in_stock` riêng; UI không hiện số lượng |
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
- Product: `name`, `slug`, `description`, `min_price` (chỉ hiển thị "Từ …" khi **không còn tổ hợp nào còn hàng**), `gender`, `has_lens`, `warranty_months`, `rating_avg`, `review_count`, `product_face_tags`.
- Variants: `color`, `size`, `material`, `lens_option`, `price`, `in_stock` (boolean) — giá và tình trạng tồn kho nằm ở **variant**, không ở product; UI không hiện số lượng.
- Images: theo product, xếp theo `sort_order`; không có ảnh theo variant.
- Brand `{name, slug}`. Breadcrumb dựng từ `categories.path` (tối đa 3 cấp).
- Reviews: chỉ `status = PUBLISHED`; `rating` 1–5, `content`, `created_at`, tên người dùng (hiển thị đầy đủ).
- Tiền VND, định dạng `1.290.000 ₫`. Rating hiển thị dạng `4.6/5`.
- Không hiển thị và không phụ thuộc `status` của product (API public tự lọc ACTIVE).

## Trạng thái UI
| Trạng thái | Giá | Tồn kho | Nút |
| --- | --- | --- | --- |
| Mở trang (mặc định) | price của **tổ hợp còn hàng đầu tiên theo thứ tự options**, được chọn sẵn | "Còn hàng" | enabled |
| Không còn tổ hợp nào còn hàng | "Từ {min_price}", không chọn gì | "Hết hàng" | disabled, nhãn "HẾT HÀNG" |

Lựa chọn không còn variant còn hàng nào khớp với các thuộc tính đã chọn — gồm tổ hợp không tồn tại (vd. Titanium × Be sừng) và variant hết hàng — bị **disable ngay**, hiển thị xám mờ (nền `#f5f5f5`, viền xám nhạt, chữ `#bdbdbd`, swatch mờ), `cursor: not-allowed`; vì vậy người dùng không chọn được một tổ hợp hết hàng qua UI.

## Mockup
`docs/design/product-detail-2026-11-30/` — `index.html` + `product-detail.css`; screenshot trong `screenshots/`: 320 / 768 / 1024 / 1440, 1440 hết hàng, 1440 tổ hợp không tồn tại, 1440 mô tả mở rộng, 1440 không còn hàng, zoom dòng "4.6/5", zoom variant picker với ô xám. Style bám export đã duyệt ở `docs/design/projectsale-approved-2026-08-28/exports/`; font Arial; heading 1.5rem.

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
        "price": 1290000, "in_stock": true
      }
    ]
  }
}

Ghi chú từng field:
- `min_price`: đề xuất **tính từ `MIN(variants.price)`** lúc đọc (loại variant `deleted_at IS NULL`) thay vì tin cột `products.min_price` — tránh lệch khi admin sửa giá variant. Nếu muốn giữ cột thì cần đồng bộ khi upsert variant. UI chỉ dùng giá trị này khi không còn variant nào `in_stock`.
- `price` / `min_price`: **số nguyên đồng** (không decimal), đã chốt với owner; client chỉ format `1.290.000 ₫`.
- `options`: giá trị distinct của 4 thuộc tính **kèm thứ tự hiển thị**; client dùng thứ tự này để chọn sẵn tổ hợp còn hàng đầu tiên.
- `variants`: **chỉ chứa các tổ hợp tồn tại** (không đủ ma trận; vd. không có Titanium × Be sừng), không có `version`, `deleted_at`. Tồn kho chỉ trả `in_stock` (boolean, = `stock_qty > 0` ở backend); **không trả `stock_qty`** vì UI chỉ hiện "Còn hàng" / "Hết hàng". Client dựa vào `variants` để disable (xám mờ) mọi lựa chọn không còn variant còn hàng nào khớp với các thuộc tính đã chọn — gồm cả lựa chọn dẫn tới tổ hợp không tồn tại và lựa chọn dẫn tới variant hết hàng.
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

### Đã chốt với owner (không cần hỏi lại)
- Tồn kho: chỉ `in_stock` (boolean), không trả `stock_qty`, không hiện số, không ngưỡng "sắp hết".
- `price` / `min_price`: **số nguyên đồng** (không decimal).
- Tên người review: `full_name` đầy đủ.
- Không có phân bố sao (5→1).
- Thiếu tổ hợp và hết hàng: `variants` chỉ chứa tổ hợp tồn tại; client disable (xám mờ, không chọn được) mọi lựa chọn không còn variant còn hàng nào khớp — phủ cả tổ hợp không tồn tại lẫn variant hết hàng.
- Mặc định chọn sẵn tổ hợp còn hàng đầu tiên theo thứ tự `options`; "Từ {min_price}" chỉ khi không còn tổ hợp nào còn hàng.
- Rating hiển thị `4.6/5`; v1 không có Mua ngay, không có ô số lượng.
```

## Câu hỏi mở cho user — tình trạng sau vòng 2

| # | Câu hỏi gốc (vòng 0) | Tình trạng |
| --- | --- | --- |
| 1 | Trạng thái mặc định: chưa chọn gì hay preselect? | **Đã chốt (vòng 2):** chọn sẵn tổ hợp còn hàng đầu tiên theo thứ tự options; "Từ {min_price}" chỉ khi không còn tổ hợp nào còn hàng. |
| 2 | Tồn kho: số chính xác hay chỉ "Còn hàng" / "Hết hàng"? | **Đã chốt (vòng 2):** chỉ "Còn hàng" / "Hết hàng". |
| 3 | Ngưỡng sắp hết ≤ 5? | **Đã chốt (vòng 2):** bỏ, không có ngưỡng. |
| 4 | Nút Mua ngay + số lượng ở v1? | **Đã chốt (vòng 2):** không có. |
| 5 | Tên người review: đầy đủ hay che? | **Đã chốt (vòng 2):** đầy đủ. |
| 6 | Biểu đồ phân bố sao? | **Đã chốt (vòng 2):** không có. |
| 7 | Thiếu tổ hợp variant: disable ngay hay báo lỗi khi bấm? | **Đã chốt (vòng 2):** disable lựa chọn ngay dựa trên các thuộc tính đã chọn. |
| 8 | Màu: hex của Stitch export hay `--sf-*` đã implement? | **Đã chốt (vòng 2):** giữ `--sf-*`. |
| 9 | Khoảng cách header → nội dung 24px? | **Đã chốt (vòng 2):** giữ 24px. |
| 10 | Breadcrumb có thêm tên sản phẩm? | **Đã chốt (vòng 2):** không thêm. |
| 11 | Ảnh mẫu không đúng "gọng acetate tròn" | Còn mở, không chặn: ảnh chỉ để xem bố cục; thay bằng ảnh thật khi implement. |
| 12 | Gỡ `/docs` khỏi `.gitignore`? | **Đã chốt (vòng 2):** không sửa `.gitignore`, tiếp tục `git add -f`. |

Quyết định bổ sung của owner: vòng 2 — rating hiển thị `4.6/5` ở cả hai chỗ; khối "Chi tiết sản phẩm" chỉ còn dòng Thương hiệu (bỏ Chất liệu / Size / Loại tròng vì trùng variant picker). Vòng 3 — lựa chọn hết hàng xám mờ kiểu Shopee, cùng style với lựa chọn không tồn tại; `price` / `min_price` là số nguyên đồng (đã ghi vào bản nháp (b), mục "Cần chốt" không còn câu nào).

Vẫn còn mở (không thuộc mockup): (a) bộ giá trị của `products.gender`; (b) có merge `origin/main` vào nhánh trước khi mở PR không — hiện behind 4 commit và header/footer thật đã có thêm link `BRANDS` mà mockup chưa mirror.

## Ghi chú kỹ thuật

- Mockup có một đoạn script inline: lúc mở trang chọn sẵn tổ hợp còn hàng đầu tiên (nếu tổ hợp đang chọn không còn hàng), và khi đổi lựa chọn thì cập nhật giá / tồn kho / nút, khóa lựa chọn không tạo ra variant nào, đổi ảnh khi bấm thumbnail. Trạng thái mặc định render sẵn trong HTML, tắt JS vẫn xem được tổ hợp đã chọn sẵn.
- Screenshot chạy bằng Playwright lấy từ checkout chính `E:/Code/ProjectSale/frontend/node_modules` (worktree này không có `node_modules`); script nằm ngoài repo, phục vụ trang qua một local server nhỏ để mô phỏng thêm trạng thái "toàn bộ hết hàng".
