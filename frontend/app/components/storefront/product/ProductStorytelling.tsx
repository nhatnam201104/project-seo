export function ProductStorytelling({ productId }: { productId: string }) {
  const headingId = `${productId}-storytelling-heading`;

  return (
    <section className="pdp-section" aria-labelledby={headingId}>
      <p className="pdp-section__eyebrow">TRIẾT LÝ CHẾ TÁC</p>
      <h2 className="pdp-section__title" id={headingId}>
        Thiết kế cho sự dễ chịu mỗi ngày
      </h2>
      <div className="pdp-story-grid">
        <article className="pdp-story-card">
          <p className="pdp-story-card__kicker">01 · PHOM KÍNH</p>
          <h3>Đúng gu</h3>
          <p>
            Phom kính được hiệu chỉnh riêng theo tỷ lệ sống mũi và gò má người
            châu Á, tối giản chi tiết thừa để bền dáng qua nhiều mùa.
          </p>
        </article>
        <article className="pdp-story-card">
          <p className="pdp-story-card__kicker">02 · TRẢI NGHIỆM ĐEO</p>
          <h3>Êm cả ngày</h3>
          <p>
            Cân bằng trọng lượng giữa cầu mũi và đuôi càng kính giúp bạn làm
            việc, di chuyển suốt 12 giờ mà không để lại vết hằn.
          </p>
        </article>
        <article className="pdp-story-card">
          <p className="pdp-story-card__kicker">03 · VẬT LIỆU</p>
          <h3>Bền vững</h3>
          <p>
            Sử dụng Acetate thủ công và Beta-Titanium chống ăn mòn, dễ thay mới
            tròng kính và đệm mũi để kéo dài vòng đời sử dụng.
          </p>
        </article>
      </div>
    </section>
  );
}
