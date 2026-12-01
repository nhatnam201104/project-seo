import { useState } from "react";
import { Link } from "react-router";
import type {
  ProductDetail,
  ProductVariant,
} from "~/features/product/api/product.types";
import {
  parseDescription,
  type DescriptionBlock,
} from "~/features/product/lib/product-description";
import {
  formatProductGender,
  formatProductSize,
  formatWarranty,
} from "~/features/product/lib/product-format";

type ProductAccordionProps = {
  product: ProductDetail;
  selectedVariant: ProductVariant | null;
};

type SectionKey = "highlights" | "specs" | "materials" | "care";

function DescriptionBlockView({ block }: { block: DescriptionBlock }) {
  if (block.kind === "list") {
    return (
      <ul className="pdp-accordion__list">
        {block.items.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    );
  }
  return <p>{block.text}</p>;
}

export function ProductAccordion({
  product,
  selectedVariant,
}: ProductAccordionProps) {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    highlights: true,
    specs: false,
    materials: false,
    care: false,
  });

  const toggle = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const descriptionBlocks = parseDescription(product.description);
  const genderText = formatProductGender(product.gender) || "Unisex";
  const sizeText = selectedVariant?.size
    ? `${formatProductSize(selectedVariant.size)} mm`
    : product.options.size.length > 0
      ? product.options.size.map(formatProductSize).join(", ")
      : "Tiêu chuẩn";
  const materialSummary =
    product.options.material.length > 0
      ? product.options.material.join(", ")
      : "Vật liệu gọng nhẹ đạt chuẩn kiểm định";
  const lensSummary =
    product.options.lens_option.length > 0
      ? product.options.lens_option.join(", ")
      : product.has_lens
        ? "Đã kèm tròng hoàn thiện"
        : "Hỗ trợ cắt tròng cận, viễn, loạn và tròng chống ánh sáng xanh";

  return (
    <div
      className="pdp-accordion"
      aria-label="Thông tin sản phẩm có cấu trúc"
    >
      <div className="pdp-accordion__item">
        <button
          type="button"
          className="pdp-accordion__trigger"
          aria-expanded={openSections.highlights}
          aria-controls={`${product.id}-acc-highlights`}
          onClick={() => toggle("highlights")}
        >
          <span>Điểm nổi bật</span>
          <span aria-hidden="true">{openSections.highlights ? "−" : "+"}</span>
        </button>
        <div
          id={`${product.id}-acc-highlights`}
          className="pdp-accordion__panel"
          hidden={!openSections.highlights}
        >
          {descriptionBlocks.length > 0 ? (
            descriptionBlocks.map((block, index) => (
              <DescriptionBlockView key={index} block={block} />
            ))
          ) : (
            <p>
              Thiết kế tinh gọn từ {product.brand.name}, tập trung vào sự êm nhẹ
              và tỷ lệ cân đối cho nhu cầu đeo hằng ngày.
            </p>
          )}
        </div>
      </div>

      <div className="pdp-accordion__item">
        <button
          type="button"
          className="pdp-accordion__trigger"
          aria-expanded={openSections.specs}
          aria-controls={`${product.id}-acc-specs`}
          onClick={() => toggle("specs")}
        >
          <span>Thông số kỹ thuật</span>
          <span aria-hidden="true">{openSections.specs ? "−" : "+"}</span>
        </button>
        <div
          id={`${product.id}-acc-specs`}
          className="pdp-accordion__panel"
          hidden={!openSections.specs}
        >
          <ul className="pdp-spec-list">
            <li>
              <strong>Thương hiệu:</strong>{" "}
              <Link to={`/brands/${encodeURIComponent(product.brand.slug)}`}>
                {product.brand.name}
              </Link>
            </li>
            <li>
              <strong>Danh mục:</strong> {product.category.name}
            </li>
            <li>
              <strong>Giới tính:</strong> {genderText}
            </li>
            {selectedVariant ? (
              <li>
                <strong>Mã SKU:</strong> {selectedVariant.sku}
              </li>
            ) : null}
            <li>
              <strong>Kích cỡ gọng:</strong> {sizeText}
            </li>
            <li>
              <strong>Tròng kính:</strong>{" "}
              {product.has_lens ? "Đã kèm tròng" : "Chưa kèm, hỗ trợ cắt tròng"}
            </li>
            {product.face_tags.length > 0 ? (
              <li>
                <strong>Dáng mặt phù hợp:</strong>{" "}
                {product.face_tags.join(", ")}
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="pdp-accordion__item">
        <button
          type="button"
          className="pdp-accordion__trigger"
          aria-expanded={openSections.materials}
          aria-controls={`${product.id}-acc-materials`}
          onClick={() => toggle("materials")}
        >
          <span>Chất liệu gọng &amp; Tròng kính</span>
          <span aria-hidden="true">{openSections.materials ? "−" : "+"}</span>
        </button>
        <div
          id={`${product.id}-acc-materials`}
          className="pdp-accordion__panel"
          hidden={!openSections.materials}
        >
          <p>
            <strong>Chất liệu gọng:</strong> {materialSummary}.
          </p>
          <p>
            <strong>Tùy chọn tròng:</strong> {lensSummary}.
          </p>
        </div>
      </div>

      <div className="pdp-accordion__item">
        <button
          type="button"
          className="pdp-accordion__trigger"
          aria-expanded={openSections.care}
          aria-controls={`${product.id}-acc-care`}
          onClick={() => toggle("care")}
        >
          <span>Hướng dẫn bảo quản &amp; Bảo hành</span>
          <span aria-hidden="true">{openSections.care ? "−" : "+"}</span>
        </button>
        <div
          id={`${product.id}-acc-care`}
          className="pdp-accordion__panel"
          hidden={!openSections.care}
        >
          <p>
            Vệ sinh tròng kính bằng dung dịch chuyên dụng và khăn microfiber đi
            kèm, tránh để kính tại nơi nhiệt độ cao trên 50°C hoặc tiếp xúc hóa
            chất mạnh.
          </p>
          <p>
            <strong>Bảo hành:</strong> {formatWarranty(product.warranty_months)} ·
            Đổi trả linh hoạt trong 30 ngày và hỗ trợ cân chỉnh gọng miễn phí.
          </p>
        </div>
      </div>
    </div>
  );
}
