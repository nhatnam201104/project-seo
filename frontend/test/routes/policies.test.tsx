import { cleanup, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import {
  ALL_POLICY_PAGES,
  findPolicy,
  POLICY_PAGES,
  SERVICE_POLICY_PAGES,
} from "~/components/storefront/storefront-content";
import PolicyRoute, { ErrorBoundary, loader, meta } from "~/routes/policies.$slug";

function load(slug: string) {
  return loader({
    request: new Request(`https://projectsale.vn/policies/${slug}`),
    params: { slug },
    context: {},
  } as never);
}

afterEach(cleanup);

describe("policy and service routes", () => {
  it("keeps doi-tra at index 1 with full Vietnamese policy sections and metaDescription", () => {
    const result = load("doi-tra");

    expect(result.policy).toMatchObject({
      slug: "doi-tra",
      title: "Chính sách đổi trả",
      group: "policy",
    });
    expect(result.index).toBe(1);
    expect(result.policy.sections.length).toBeGreaterThan(0);
    expect(result.policy.summary.length).toBeGreaterThan(0);
    expect(result.policy.metaDescription.length).toBeGreaterThanOrEqual(100);
  });

  it("loads all 9 POLICY_PAGES + SERVICE_POLICY_PAGES with real content, full SEO meta and single h1", () => {
    expect(POLICY_PAGES).toHaveLength(5);
    expect(SERVICE_POLICY_PAGES).toHaveLength(4);
    expect(ALL_POLICY_PAGES).toHaveLength(9);

    for (const expectedSlug of [
      "doi-tra",
      "bao-hanh",
      "van-chuyen",
      "thanh-toan",
      "bao-mat",
      "tu-van-chon-kinh",
      "do-mat-mien-phi",
      "minh-bach-xuat-xu",
      "dich-vu-tan-tam",
    ]) {
      expect(findPolicy(expectedSlug)).toBeDefined();
      const loaded = load(expectedSlug);
      expect(JSON.stringify(loaded.policy)).not.toContain("Nội dung đang được cập nhật.");

      const metaTags = meta({ loaderData: loaded } as never);
      expect(metaTags).toContainEqual(expect.objectContaining({ tagName: "link", rel: "canonical" }));
      expect(metaTags).toContainEqual(expect.objectContaining({ property: "og:title" }));
      expect(metaTags).toContainEqual(expect.objectContaining({ property: "og:description" }));
      expect(metaTags).toContainEqual({ property: "og:type", content: "website" });
      expect(metaTags).toContainEqual(expect.objectContaining({ property: "og:url" }));
    }

    const serviceLoaded = load("do-mat-mien-phi");
    const router = createMemoryRouter([
      {
        path: "*",
        element: <PolicyRoute loaderData={serviceLoaded as never} params={{ slug: "do-mat-mien-phi" }} matches={[] as never} />,
      },
    ]);
    render(<RouterProvider router={router} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("throws a 404 response for an unknown slug", () => {
    let thrown: unknown;
    try {
      load("khong-ton-tai");
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({ init: { status: 404 } });

    for (const invalidSlug of ["", "   ", "<script>alert(1)</script>"]) {
      let edgeThrown: unknown;
      try {
        load(invalidSlug);
      } catch (error) {
        edgeThrown = error;
      }
      expect(edgeThrown).toMatchObject({ init: { status: 404 } });
    }

    const notFoundMeta = meta({ loaderData: undefined } as never);
    expect(notFoundMeta).toContainEqual({
      title: "Không tìm thấy chính sách — ProjectSale",
    });
    expect(notFoundMeta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });

  it("renders a not-found page that links to policy destinations", () => {
    const router = createMemoryRouter([{ path: "*", element: <ErrorBoundary /> }]);
    render(<RouterProvider router={router} />);

    expect(screen.getByRole("heading", { name: "Không tìm thấy chính sách" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Chính sách khác" });
    expect(within(nav).getAllByRole("link").length).toBeGreaterThanOrEqual(POLICY_PAGES.length);
  });
});
