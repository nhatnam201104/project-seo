import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

vi.mock("~/features/admin-categories/api/category.api", () => ({
  getCategoryTree: vi.fn(),
}));
vi.mock("~/features/admin-brands/api/brand.api", () => ({
  listPublicBrands: vi.fn(),
}));
vi.mock("~/features/admin-products/api/product.api", () => ({
  listProducts: vi.fn(),
  getProductFacets: vi.fn(),
}));
vi.mock("~/features/cart/api/cart.api", () => ({
  getCartSummary: vi.fn(),
  getSavedItems: vi.fn(),
}));
vi.mock("~/lib/http.server", () => ({
  createPublicServerApi: vi.fn(() => ({})),
}));

import * as landingModule from "~/routes/landing";

const ROUTES_DIR = resolve(__dirname, "../../app/routes");
const MIDDLEWARE_EXPORTS = ["clientMiddleware", "middleware"] as const;
const FUNCTION_MIDDLEWARE_EXPORT =
  /export\s+(?:async\s+)?function\s+(?:clientMiddleware|middleware)\b/;

describe("landing route middleware contract", () => {
  it("does not export clientMiddleware/middleware as a function (React Router expects an array)", () => {
    const exported = landingModule as Record<string, unknown>;

    for (const name of MIDDLEWARE_EXPORTS) {
      const value = exported[name];
      if (value === undefined) continue;
      expect(typeof value).not.toBe("function");
      expect(Array.isArray(value)).toBe(true);
    }
  });

  it("no route module declares middleware as a function export", () => {
    const offenders = readdirSync(ROUTES_DIR)
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .filter((file) =>
        FUNCTION_MIDDLEWARE_EXPORT.test(
          readFileSync(resolve(ROUTES_DIR, file), "utf8"),
        ),
      );

    expect(offenders).toEqual([]);
  });
});
