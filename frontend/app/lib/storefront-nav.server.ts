import type { AppLoadContext } from "react-router";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import * as productApi from "~/features/admin-products/api/product.api";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import { createPublicServerApi } from "~/lib/http.server";

export type StorefrontCatalogSnapshot = {
  navCategories: CategoryTreeNode[];
  navFacets: ProductFacets;
  navProducts: ProductListItem[];
};

export type LoadStorefrontCatalogOptions = {
  timeoutMs?: number;
  forceCache?: boolean;
};

const DEFAULT_TIMEOUT_MS = 2000;
const CACHE_TTL_MS = 30_000;

let cachedEntry: {
  snapshot: StorefrontCatalogSnapshot;
  expiresAt: number;
} | null = null;

function createCatalogSignal(
  requestSignal: AbortSignal,
  timeoutMs: number,
): AbortSignal {
  if (typeof AbortSignal.timeout !== "function") {
    return requestSignal;
  }
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return typeof AbortSignal.any === "function"
    ? AbortSignal.any([requestSignal, timeoutSignal])
    : timeoutSignal;
}

export function resetStorefrontNavCache(): void {
  cachedEntry = null;
}

export async function loadStorefrontCatalogSnapshot(
  request: Request,
  context: unknown,
  options?: number | LoadStorefrontCatalogOptions,
): Promise<StorefrontCatalogSnapshot> {
  const timeoutMs =
    typeof options === "number"
      ? options
      : (options?.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const forceCache =
    typeof options === "object" && options !== null
      ? Boolean(options.forceCache)
      : false;

  const isTestEnv =
    process.env.VITEST === "true" || process.env.NODE_ENV === "test";
  const useCache = !isTestEnv || forceCache;

  if (useCache && cachedEntry && Date.now() < cachedEntry.expiresAt) {
    return cachedEntry.snapshot;
  }

  const api = createPublicServerApi(request, context as AppLoadContext);
  let navCategories: CategoryTreeNode[] = [];
  let navFacets: ProductFacets = EMPTY_PRODUCT_FACETS;
  let navProducts: ProductListItem[] = [];
  let categoriesOk = false;
  let facetsOk = false;
  let productsOk = false;

  const categoryTask = (async () => {
    try {
      navCategories = await categoryApi.getCategoryTree(
        api,
        createCatalogSignal(request.signal, timeoutMs),
      );
      categoriesOk = true;
    } catch {
      navCategories = [];
    }
  })();

  const facetTask = (async () => {
    try {
      const result = await productApi.getProductFacets(
        api,
        createCatalogSignal(request.signal, timeoutMs),
      );
      navFacets = {
        ...EMPTY_PRODUCT_FACETS,
        ...result,
        lens_options: result?.lens_options ?? [],
      };
      facetsOk = true;
    } catch {
      navFacets = EMPTY_PRODUCT_FACETS;
    }
  })();

  const productTask = (async () => {
    try {
      const page = await productApi.listProducts(
        api,
        { page: 0, size: 48, sort: "createdAt,desc" },
        createCatalogSignal(request.signal, timeoutMs),
      );
      navProducts = page.content;
      productsOk = true;
    } catch {
      navProducts = [];
    }
  })();

  await Promise.all([categoryTask, facetTask, productTask]);

  const snapshot: StorefrontCatalogSnapshot = {
    navCategories,
    navFacets,
    navProducts,
  };

  if (useCache && categoriesOk && facetsOk && productsOk) {
    cachedEntry = {
      snapshot,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
  }

  return snapshot;
}
