import { Link } from "react-router";
import type { ProductCategory } from "~/features/product/api/product.types";

export function ProductBreadcrumb({ category }: { category: ProductCategory }) {
  return (
    <nav className="sf-product__breadcrumb" aria-label="Đường dẫn">
      <ol>
        <li>
          <Link to="/">Trang chủ</Link>
        </li>
        {category.breadcrumb.map((crumb, index) => {
          const isLeaf = index === category.breadcrumb.length - 1;
          if (isLeaf) {
            return (
              <li key={crumb.id} aria-current="page">
                {crumb.name}
              </li>
            );
          }
          return (
            <li key={crumb.id}>
              <Link to={`/products?category=${encodeURIComponent(crumb.slug)}`}>
                {crumb.name}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
