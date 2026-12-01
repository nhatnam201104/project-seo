import { Link } from "react-router";
import type { ProductCategory } from "~/features/product/api/product.types";

type ProductBreadcrumbProps = {
  category: ProductCategory;
  productName: string;
};

export function ProductBreadcrumb({
  category,
  productName,
}: ProductBreadcrumbProps) {
  return (
    <nav className="wl-breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link to="/">Trang chủ</Link>
        </li>
        <li>
          <Link to="/products">Sản phẩm</Link>
        </li>
        {category.breadcrumb.map((crumb) => (
          <li key={crumb.id}>
            <Link to={`/products?category=${encodeURIComponent(crumb.slug)}`}>
              {crumb.name}
            </Link>
          </li>
        ))}
        <li>
          <span aria-current="page">{productName}</span>
        </li>
      </ol>
    </nav>
  );
}
