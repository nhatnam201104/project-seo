import { EMPTY_PRODUCT_FACETS } from "~/features/admin-products/api/product.types";
import type { StorefrontNavData } from "./homepage.types";

export const PUBLIC_NAV_CACHE_TTL_MS = 30_000;
const PUBLIC_NAV_TIMEOUT_MS = 1_800;

export const EMPTY_STOREFRONT_NAV_DATA: StorefrontNavData = {
  categories: [],
  brands: [],
  facets: EMPTY_PRODUCT_FACETS,
  featuredProducts: [],
};

type CacheEntry = {
  data: StorefrontNavData;
  expiresAt: number;
};

let cachedEntry: CacheEntry | null = null;
let inFlightPromise: Promise<StorefrontNavData> | null = null;

function sanitizeNavData(raw: StorefrontNavData | null | undefined): StorefrontNavData {
  if (!raw) {
    return EMPTY_STOREFRONT_NAV_DATA;
  }
  return {
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    brands: Array.isArray(raw.brands) ? raw.brands : [],
    facets: raw.facets ?? EMPTY_PRODUCT_FACETS,
    featuredProducts: Array.isArray(raw.featuredProducts) ? raw.featuredProducts : [],
  };
}

export function clearPublicNavCache(): void {
  cachedEntry = null;
  inFlightPromise = null;
}

export async function getCachedPublicNavData(
  fetcher: () => Promise<StorefrontNavData>,
  nowMs = Date.now(),
): Promise<StorefrontNavData> {
  if (cachedEntry && nowMs < cachedEntry.expiresAt) {
    return cachedEntry.data;
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  const runFetch = async (): Promise<StorefrontNavData> => {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<null>((resolve) => {
        timerId = setTimeout(() => resolve(null), PUBLIC_NAV_TIMEOUT_MS);
      });
      const fetched = await Promise.race([
        fetcher().catch(() => null),
        timeoutPromise,
      ]);
      if (fetched === null) {
        return EMPTY_STOREFRONT_NAV_DATA;
      }
      const normalized = sanitizeNavData(fetched);
      cachedEntry = {
        data: normalized,
        expiresAt: nowMs + PUBLIC_NAV_CACHE_TTL_MS,
      };
      return normalized;
    } catch {
      return EMPTY_STOREFRONT_NAV_DATA;
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
      inFlightPromise = null;
    }
  };

  inFlightPromise = runFetch();
  return inFlightPromise;
}
