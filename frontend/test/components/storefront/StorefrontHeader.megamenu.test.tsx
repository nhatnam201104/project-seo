import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { StorefrontHeader } from "~/components/storefront/StorefrontHeader";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
} from "~/features/admin-products/api/product.types";
import type { StorefrontNavData } from "~/features/storefront-home/lib/homepage.types";

function makeNode(
  id: string,
  name: string,
  slug: string,
  children: CategoryTreeNode[] = [],
): CategoryTreeNode {
  return {
    id,
    name,
    slug,
    parent_id: null,
    path: `/${id}/`,
    depth: 1,
    image_url: null,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    product_count: 3,
    created_at: null,
    updated_at: null,
    children,
  };
}

const ROUND_FRAME = "Gọng kính tròn";
const SQUARE_FRAME = "Gọng kính vuông";
const CAT_EYE_FRAME = "Gọng kính mắt mèo";
const FRAME_STYLES = [ROUND_FRAME, SQUARE_FRAME, CAT_EYE_FRAME];
const FACE_TAGS = ["Mặt tròn", "Mặt vuông", "Mặt trái xoan", "Mặt dài", "Mặt trái tim"];

const NAV_DATA: StorefrontNavData = {
  categories: [
    makeNode("gk", "Gọng kính", "gong-kinh", [
      makeNode("gk-tron", ROUND_FRAME, "gong-kinh-tron"),
      makeNode("gk-vuong", SQUARE_FRAME, "gong-kinh-vuong"),
      makeNode("gk-meo", CAT_EYE_FRAME, "gong-kinh-mat-meo"),
    ]),
    makeNode("tk", "Tròng kính", "trong-kinh", [
      makeNode("tk-blue", "Tròng chống ánh sáng xanh", "trong-chong-anh-sang-xanh"),
    ]),
    makeNode("km", "Kính mát", "kinh-mat"),
    makeNode("pk", "Phụ kiện", "phu-kien-mat-kinh"),
  ],
  brands: [],
  facets: {
    ...EMPTY_PRODUCT_FACETS,
    face_tags: FACE_TAGS.map((value) => ({ value, count: 4 })),
  } as ProductFacets,
  featuredProducts: [],
};

function renderHeader() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <StorefrontHeader user={null} cartCount={0} navData={NAV_DATA} />
    </MemoryRouter>,
  );
}

function linkTexts(section: HTMLElement): string[] {
  return within(section)
    .getAllByRole("link")
    .map((link) => link.textContent ?? "");
}

afterEach(() => {
  cleanup();
});

describe("StorefrontHeader mega menu columns", () => {
  it("splits the Gọng kính branch into a frame-style column and a Kiểu dáng face column", () => {
    renderHeader();

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));
    const megaMenu = screen.getByTestId("sf-mega-menu");

    const branchCol = within(megaMenu).getByTestId("sf-mega-col-branch");
    const styleCol = within(megaMenu).getByTestId("sf-mega-col-style");

    expect(
      within(branchCol).getByRole("heading", { level: 2, name: "Gọng kính" }),
    ).toBeInTheDocument();
    expect(linkTexts(branchCol)).toEqual(FRAME_STYLES);
    expect(within(branchCol).getByRole("link", { name: ROUND_FRAME })).toHaveAttribute(
      "href",
      "/categories/gong-kinh-tron",
    );

    expect(
      within(styleCol).getByRole("heading", { level: 2, name: "Kiểu dáng" }),
    ).toBeInTheDocument();
    expect(linkTexts(styleCol)).toEqual(FACE_TAGS);
    expect(linkTexts(styleCol).some((text) => FRAME_STYLES.includes(text))).toBe(false);
    expect(linkTexts(branchCol).some((text) => FACE_TAGS.includes(text))).toBe(false);

    expect(megaMenu.querySelector(".sf-mega-menu__inner")).toHaveAttribute("data-cols", "5");
    expect(megaMenu.querySelectorAll(".sf-mega-menu__cols > section")).toHaveLength(5);
  });

  it("keeps a single Kiểu dáng column with face tags for branches without frame-style children", () => {
    renderHeader();

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-kinh-mat"));
    const megaMenu = screen.getByTestId("sf-mega-menu");

    expect(within(megaMenu).queryByTestId("sf-mega-col-branch")).not.toBeInTheDocument();
    expect(linkTexts(within(megaMenu).getByTestId("sf-mega-col-style"))).toEqual(FACE_TAGS);
    expect(megaMenu.querySelector(".sf-mega-menu__inner")).toHaveAttribute("data-cols", "4");
    expect(megaMenu.querySelectorAll(".sf-mega-menu__cols > section")).toHaveLength(4);
  });

  it("routes face-tag links through the product filter for the active branch", () => {
    renderHeader();

    fireEvent.mouseEnter(screen.getByTestId("sf-nav-gong-kinh"));
    const styleCol = screen.getByTestId("sf-mega-col-style");

    expect(within(styleCol).getByRole("link", { name: "Mặt tròn" })).toHaveAttribute(
      "href",
      `/products?category=gong-kinh&faceTag=${encodeURIComponent("Mặt tròn")}`,
    );
  });
});
