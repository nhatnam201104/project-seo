import type { ProductDetail } from "~/features/product/api/product.types";

type ProductFitGuideProps = {
  product: ProductDetail;
  selectedSize?: string | null;
};

type FrameDimensions = {
  lensWidth: number;
  bridgeWidth: number;
  templeLength: number;
};

const DEFAULT_TEMPLE_MM = 145;

function parseFrameDimensions(rawSize: string | null | undefined): FrameDimensions | null {
  if (!rawSize) return null;
  const matches = rawSize.match(/\d{2,3}/g);
  if (!matches || matches.length < 2) return null;
  const lensWidth = Number.parseInt(matches[0]!, 10);
  const bridgeWidth = Number.parseInt(matches[1]!, 10);
  const templeLength =
    matches[2] !== undefined
      ? Number.parseInt(matches[2], 10)
      : DEFAULT_TEMPLE_MM;
  if (
    !Number.isFinite(lensWidth) ||
    !Number.isFinite(bridgeWidth) ||
    !Number.isFinite(templeLength)
  ) {
    return null;
  }
  return { lensWidth, bridgeWidth, templeLength };
}

function fitCategory(lensWidth: number): "small" | "medium" | "wide" {
  if (lensWidth < 50) return "small";
  if (lensWidth <= 52) return "medium";
  return "wide";
}

export function ProductFitGuide({
  product,
  selectedSize,
}: ProductFitGuideProps) {
  const rawSize = selectedSize ?? product.options.size[0] ?? null;
  const dimensions = parseFrameDimensions(rawSize);
  const activeFit = dimensions ? fitCategory(dimensions.lensWidth) : "medium";
  const headingId = `${product.id}-fit-guide-title`;

  return (
    <div className="pdp-fit-card" aria-labelledby={headingId}>
      <div>
        <p className="pdp-section__eyebrow">FIT GUIDE</p>
        <h2 className="pdp-section__title" id={headingId}>
          Tư vấn chọn size &amp; dáng mặt
        </h2>
      </div>

      <div>
        <p className="pdp-axis__label">Gợi ý phù hợp với dáng khuôn mặt:</p>
        {product.face_tags.length > 0 ? (
          <div className="pdp-fit-tags">
            {product.face_tags.map((tag) => (
              <span key={tag} className="pdp-fit-tag">
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="pdp-fit-note">
            Phom kính cân đối, phù hợp đa số dáng khuôn mặt châu Á.
          </p>
        )}
      </div>

      {dimensions ? (
        <>
          <div className="pdp-fit-dims">
            <div className="pdp-fit-dim">
              <strong>{dimensions.lensWidth} mm</strong>
              <span>Chiều rộng tròng</span>
            </div>
            <div className="pdp-fit-dim">
              <strong>{dimensions.bridgeWidth} mm</strong>
              <span>Cầu mũi</span>
            </div>
            <div className="pdp-fit-dim">
              <strong>{dimensions.templeLength} mm</strong>
              <span>Chiều dài càng</span>
            </div>
          </div>

          <div className="pdp-fit-scale">
            <p className="pdp-axis__label">
              Thang đo độ vừa vặn theo chiều rộng tròng:
            </p>
            <div className="pdp-fit-scale__track">
              <span
                className={
                  activeFit === "small"
                    ? "pdp-fit-scale__seg is-active"
                    : "pdp-fit-scale__seg"
                }
              >
                Nhỏ (&lt; 50 mm)
              </span>
              <span
                className={
                  activeFit === "medium"
                    ? "pdp-fit-scale__seg is-active"
                    : "pdp-fit-scale__seg"
                }
              >
                Trung bình (50–52 mm)
              </span>
              <span
                className={
                  activeFit === "wide"
                    ? "pdp-fit-scale__seg is-active"
                    : "pdp-fit-scale__seg"
                }
              >
                Rộng (&gt; 52 mm)
              </span>
            </div>
          </div>
        </>
      ) : (
        <p className="pdp-fit-note">
          Kích cỡ gọng tiêu chuẩn dễ đeo — đội ngũ kỹ thuật hỗ trợ cân chỉnh miễn
          phí theo tỷ lệ khuôn mặt khi nhận kính.
        </p>
      )}
    </div>
  );
}
