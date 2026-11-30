import { Link } from "react-router";
import type { ProductDetail } from "~/features/product/api/product.types";
import {
  splitDescription,
  type DescriptionBlock,
} from "~/features/product/lib/product-description";

function DescriptionBlockView({
  block,
  className,
}: {
  block: DescriptionBlock;
  className?: string;
}) {
  if (block.kind === "list") {
    return (
      <ul className={className}>
        {block.items.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    );
  }
  return <p className={className}>{block.text}</p>;
}

export function ProductDescription({ product }: { product: ProductDetail }) {
  const { lead, more, expandable } = splitDescription(product.description);
  const titleId = `${product.id}-description-title`;
  const subtitleId = `${product.id}-facts-title`;
  const toggleId = `${product.id}-description-toggle`;
  const brandHref = `/brands/${encodeURIComponent(product.brand.slug)}`;

  const facts = (
    <>
      <h3 className="sf-description__subtitle" id={subtitleId}>
        Chi tiết sản phẩm
      </h3>
      <dl className="sf-specs sf-specs--facts" aria-labelledby={subtitleId}>
        <div>
          <dt>Thương hiệu</dt>
          <dd>
            <Link to={brandHref}>{product.brand.name}</Link>
          </dd>
        </div>
      </dl>
    </>
  );

  if (!lead) {
    return (
      <section className="sf-product__section sf-description" aria-labelledby={titleId}>
        <h2 className="sf-product__section-title" id={titleId}>
          Mô tả sản phẩm
        </h2>
        {facts}
      </section>
    );
  }

  if (!expandable) {
    return (
      <section className="sf-product__section sf-description" aria-labelledby={titleId}>
        <h2 className="sf-product__section-title" id={titleId}>
          Mô tả sản phẩm
        </h2>
        <div className="sf-description__body">
          <DescriptionBlockView block={lead} />
          {more.map((block, index) => (
            <DescriptionBlockView key={index} block={block} />
          ))}
          {facts}
        </div>
      </section>
    );
  }

  return (
    <section className="sf-product__section sf-description" aria-labelledby={titleId}>
      <h2 className="sf-product__section-title" id={titleId}>
        Mô tả sản phẩm
      </h2>
      <input
        type="checkbox"
        id={toggleId}
        className="sf-description__toggle-input"
      />
      <div className="sf-description__body">
        <DescriptionBlockView block={lead} className="sf-description__lead" />
        <div className="sf-description__more">
          {more.map((block, index) => (
            <DescriptionBlockView key={index} block={block} />
          ))}
          {facts}
        </div>
      </div>
      <label className="sf-description__toggle" htmlFor={toggleId}>
        <span className="sf-description__toggle-label sf-description__toggle-label--more">
          Xem thêm
        </span>
        <span className="sf-description__toggle-label sf-description__toggle-label--less">
          Thu gọn
        </span>
      </label>
    </section>
  );
}
