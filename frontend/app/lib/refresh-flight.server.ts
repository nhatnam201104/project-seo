import { createHash } from "node:crypto";
import type { RefreshedTokens } from "~/core/api";

const DEFAULT_GRACE_WINDOW_MS = 8_000;
const MAX_GRACE_ENTRIES = 10_000;

interface GraceEntry {
  readonly tokens: RefreshedTokens;
  readonly expiresAt: number;
}

export interface SingleFlightRefreshOptions {
  readonly graceWindowMs?: number;
  readonly now?: () => number;
}

const inFlight = new Map<string, Promise<RefreshedTokens>>();
const graceCache = new Map<string, GraceEntry>();

function hashRefreshToken(refreshToken: string): string {
  return createHash("sha256").update(refreshToken).digest("hex");
}

function pruneExpired(currentTime: number): void {
  for (const [key, entry] of graceCache) {
    if (entry.expiresAt <= currentTime) {
      graceCache.delete(key);
    }
  }
}

export function clearRefreshFlightCache(): void {
  inFlight.clear();
  graceCache.clear();
}

export function runSingleFlightRefresh(
  refreshToken: string,
  performRefresh: () => Promise<RefreshedTokens>,
  options?: SingleFlightRefreshOptions,
): Promise<RefreshedTokens> {
  const nowFn = options?.now ?? Date.now;
  const graceWindowMs = options?.graceWindowMs ?? DEFAULT_GRACE_WINDOW_MS;
  const currentTime = nowFn();
  const tokenHash = hashRefreshToken(refreshToken);

  pruneExpired(currentTime);

  const cached = graceCache.get(tokenHash);
  if (cached && cached.expiresAt > currentTime) {
    return Promise.resolve({ ...cached.tokens });
  }

  const existing = inFlight.get(tokenHash);
  if (existing) {
    return existing;
  }

  const flight = Promise.resolve()
    .then(() => performRefresh())
    .then((tokens) => {
      const completedAt = nowFn();
      pruneExpired(completedAt);
      if (graceWindowMs > 0) {
        if (graceCache.has(tokenHash)) {
          graceCache.delete(tokenHash);
        } else if (graceCache.size >= MAX_GRACE_ENTRIES) {
          const oldestKey = graceCache.keys().next().value;
          if (oldestKey !== undefined) {
            graceCache.delete(oldestKey);
          }
        }
        graceCache.set(tokenHash, {
          tokens: { ...tokens },
          expiresAt: completedAt + graceWindowMs,
        });
      }
      return { ...tokens };
    })
    .catch((error: unknown) => {
      graceCache.delete(tokenHash);
      throw error;
    })
    .finally(() => {
      if (inFlight.get(tokenHash) === flight) {
        inFlight.delete(tokenHash);
      }
    });

  inFlight.set(tokenHash, flight);
  return flight;
}
