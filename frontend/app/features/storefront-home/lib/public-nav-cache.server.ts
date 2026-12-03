import type { StorefrontNavData } from "./homepage.types";

export const PUBLIC_NAV_CACHE_TTL_MS = 30_000;

export async function getCachedPublicNavData(
  _fetcher: () => Promise<StorefrontNavData>,
  _nowMs?: number,
): Promise<StorefrontNavData> {
  throw new Error("NOT_IMPLEMENTED");
}

export function clearPublicNavCache(): void {}
