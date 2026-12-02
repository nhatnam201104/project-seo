import { cleanup, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import {
  POLICY_PAGES,
  SERVICE_POLICY_PAGES,
} from "~/components/storefront/storefront-content";
import PolicyRoute, {
  ErrorBoundary,
  loader,
  meta,
} from "~/routes/policies.$slug";

function load(slug: string) {
  return loader({
    request: new Request(`https://projectsale.vn/policies/${slug}`),
    params: { slug },
    context: {},
  } as never);
}

afterEach(cleanup);

describe("policy route", () => {
  it("returns 200 OK data, single h1 and full SEO metadata for all 5 footer policies and 4 service policies", () => {
    const allSlugs = [
      ...POLICY_PAGES.map((p) => p.slug),
      ...SERVICE_POLICY_PAGES.map((p) => p.slug),
    ];
    expect(allSlugs).toHaveLength(9);
    expect(allSlugs).toEqual(
      expect.arrayContaining([
        "doi-tra",
        "bao-hanh",
        "van-chuyen",
        "thanh-toan",
        "bao-mat",
        "tu-van-chon-kinh",
        "do-mat-mien-phi",
        "minh-bach-xuat-xu",
        "dich-vu-tan-tam",
      ]),
    );

    for (const slug of allSlugs) {
      const result = load(slug);
      expect(result.policy.slug).toBe(slug);
      expect(result.policy.title).toBeTruthy();

      const seo = meta({
        loaderData: result,
        location: new URL(`https://projectsale.vn/policies/${slug}`),
        params: { slug },
        matches: [],
      } as never);
      expect(seo.some((item) => "title" in item && typeof item.title === "string")).toBe(true);
      expect(seo.some((item) => "name" in item && item.name === "description")).toBe(true);
      expect(
        seo.some(
          (item) =>
            "tagName" in item &&
            item.tagName === "link" &&
            item.rel === "canonical",
        ),
      ).toBe(true);
      expect(
        seo.some((item) => "property" in item && item.property === "og:title"),
      ).toBe(true);

      const router = createMemoryRouter([
        {
          path: "*",
          element: <PolicyRoute loaderData={result as never} params={{ slug }} matches={[] as never} />,
        },
      ]);
      const { container } = render(<RouterProvider router={router} />);
      expect(container.querySelectorAll("h1")).toHaveLength(1);
      cleanup();
    }
  });

  it("throws a 404 response for an unknown slug", () => {
    let thrown: unknown;
    try {
      load("khong-ton-tai");
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({ init: { status: 404 } });
  });

  it("renders a not-found page that links to policies", () => {
    const router = createMemoryRouter([{ path: "*", element: <ErrorBoundary /> }]);
    render(<RouterProvider router={router} />);

    expect(screen.getByRole("heading", { name: "Không tìm thấy chính sách" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Chính sách khác" });
    const links = within(nav).getAllByRole("link");
    expect(links.length).toBeGreaterThanOrEqual(POLICY_PAGES.length);
  });
});
