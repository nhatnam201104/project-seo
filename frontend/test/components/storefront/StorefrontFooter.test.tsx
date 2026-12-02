import { cleanup, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { StorefrontFooter } from "~/components/storefront/StorefrontFooter";
import {
  POLICY_PAGES,
  STORE_CONTACT,
} from "~/components/storefront/storefront-content";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";

const sampleCategories: CategoryTreeNode[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Kính cận",
    slug: "kinh-can",
    parent_id: null,
    path: "/1/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 10,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Kính râm",
    slug: "kinh-ram",
    parent_id: null,
    path: "/2/",
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 6,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    children: [],
  },
];

function renderFooter(categories: ReadonlyArray<CategoryTreeNode> = sampleCategories) {
  const router = createMemoryRouter([
    { path: "*", element: <StorefrontFooter categories={categories} /> },
  ]);
  return render(<RouterProvider router={router} />);
}

afterEach(cleanup);

describe("StorefrontFooter", () => {
  it("renders the four footer columns with plain, unnumbered headings", () => {
    renderFooter();

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveClass("sf-footer");
    const headings = within(footer).getAllByRole("heading", { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Giới thiệu",
      "Chính sách",
      "Danh mục",
      "Liên hệ",
    ]);
  });

  it("links every policy to its policy page", () => {
    renderFooter();

    const column = screen.getByRole("region", { name: /Chính sách/ });
    for (const policy of POLICY_PAGES) {
      expect(within(column).getByRole("link", { name: policy.title })).toHaveAttribute(
        "href",
        `/policies/${policy.slug}`,
      );
    }
  });

  it("links dynamic categories to /categories/:slug and includes /categories without dead /products?category links", () => {
    renderFooter();

    const column = screen.getByRole("region", { name: /Danh mục/ });
    expect(within(column).getByRole("link", { name: "Kính cận" })).toHaveAttribute(
      "href",
      "/categories/kinh-can",
    );
    expect(within(column).getByRole("link", { name: "Kính râm" })).toHaveAttribute(
      "href",
      "/categories/kinh-ram",
    );
    expect(within(column).getByRole("link", { name: "Tất cả danh mục" })).toHaveAttribute(
      "href",
      "/categories",
    );
    const allLinks = within(column).getAllByRole("link");
    expect(
      allLinks.some((link) => (link.getAttribute("href") ?? "").includes("/products?")),
    ).toBe(false);
  });

  it("falls back cleanly to /categories when no active categories are available", () => {
    renderFooter([]);

    const column = screen.getByRole("region", { name: /Danh mục/ });
    const links = within(column).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent("Tất cả danh mục");
    expect(links[0]).toHaveAttribute("href", "/categories");
  });

  it("exposes email, phone and store address as contact details", () => {
    renderFooter();

    const column = screen.getByRole("region", { name: /Liên hệ/ });
    expect(within(column).getByRole("link", { name: STORE_CONTACT.email })).toHaveAttribute(
      "href",
      `mailto:${STORE_CONTACT.email}`,
    );
    expect(within(column).getByRole("link", { name: STORE_CONTACT.phone.display })).toHaveAttribute(
      "href",
      `tel:${STORE_CONTACT.phone.tel}`,
    );
    const address = column.querySelector("address");
    expect(address).not.toBeNull();
    expect(address).toHaveTextContent(STORE_CONTACT.address);
  });

  it("links Về ProjectSale to /#curated-showcase instead of /#manifesto", () => {
    renderFooter();

    const aboutRegion = screen.getByRole("region", { name: /Giới thiệu/ });
    expect(within(aboutRegion).getByRole("link", { name: "Về ProjectSale" })).toHaveAttribute(
      "href",
      "/#curated-showcase",
    );
  });

  it("does not render the oversized brand wordmark", () => {
    const { container } = renderFooter();

    expect(container.querySelector(".sf-footer__wordmark")).toBeNull();
    expect(screen.queryByText("PROJECTSALE")).toBeNull();
  });
});
