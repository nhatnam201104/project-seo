// @vitest-environment node
import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";
import axios, { AxiosError, CanceledError, type InternalAxiosRequestConfig } from "axios";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isAbortError, mapAxiosError } from "~/core/api";

let server: Server;
let auth: typeof import("~/lib/auth.server");
let refreshFlight: typeof import("~/lib/refresh-flight.server");
let adminBrandsLoader: typeof import("~/routes/admin.brands").loader;
let adminCategoriesLoader: typeof import("~/routes/admin.categories").loader;
let adminProductsLoader: typeof import("~/routes/admin.products").loader;
let sessions: typeof import("~/lib/session.server");

const adminUser = {
  id: "a1b2c3d4-5713-4f56-a931-99c08b747f5f",
  email: "admin@example.com",
  full_name: "Quản trị viên",
  phone: "0909999999",
  role: "ADMIN" as const,
};

let validRefreshTokens = new Set<string>();
let refreshCounter = 0;
let delayMeMs = 0;
let delayRefreshMs = 0;
let delayDataMs = 0;
let forceTimeoutOnMe = false;
const calls: { method: string; path: string; authorization?: string; refreshToken?: string }[] = [];

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(chunk as Buffer);
    }
    const rawBody = Buffer.concat(chunks).toString();
    const body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
    const urlPath = (req.url ?? "").split("?")[0] ?? "";
    calls.push({
      method: req.method ?? "GET",
      path: urlPath,
      authorization: req.headers.authorization,
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : undefined,
    });

    if (urlPath.endsWith("/auth/me")) {
      if (forceTimeoutOnMe) {
        await new Promise((resolve) => setTimeout(resolve, 150));
      } else if (delayMeMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMeMs));
      }
      if (res.destroyed || req.socket?.destroyed) return;
      if (req.headers.authorization?.startsWith("Bearer fresh-access-")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: null, data: adminUser, pagination: null }));
        return;
      }
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "Expired" }, data: null, pagination: null }));
      return;
    }

    if (urlPath.endsWith("/auth/refresh")) {
      if (delayRefreshMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayRefreshMs));
      }
      const token = String(body.refresh_token ?? "");
      if (!validRefreshTokens.has(token)) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: { message: "Token rotated or revoked" }, data: null, pagination: null }));
        return;
      }
      validRefreshTokens.delete(token);
      refreshCounter += 1;
      const nextAccess = `fresh-access-${refreshCounter}`;
      const nextRefresh = `fresh-refresh-${refreshCounter}`;
      validRefreshTokens.add(nextRefresh);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: null,
          data: { access_token: nextAccess, refresh_token: nextRefresh },
          pagination: null,
        }),
      );
      return;
    }

    if (delayDataMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayDataMs));
    }
    if (res.destroyed || req.socket?.destroyed) return;

    if (urlPath.endsWith("/brands")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: null,
          data: [],
          pagination: { page: 0, size: 20, totalElements: 0, totalPages: 0 },
        }),
      );
      return;
    }

    if (urlPath.endsWith("/categories/tree")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: null, data: [], pagination: null }));
      return;
    }

    if (urlPath.endsWith("/products")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: null,
          data: [],
          pagination: { page: 0, size: 20, totalElements: 0, totalPages: 0 },
        }),
      );
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Not found" }, data: null, pagination: null }));
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as { port: number };
  vi.stubEnv("API_BASE_URL", `http://127.0.0.1:${address.port}/api/v1`);
  vi.stubEnv("SESSION_SECRET", "test-session-secret-at-least-32-characters");

  auth = await import("~/lib/auth.server");
  refreshFlight = await import("~/lib/refresh-flight.server");
  sessions = await import("~/lib/session.server");
  adminBrandsLoader = (await import("~/routes/admin.brands")).loader;
  adminCategoriesLoader = (await import("~/routes/admin.categories")).loader;
  adminProductsLoader = (await import("~/routes/admin.products")).loader;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  vi.unstubAllEnvs();
});

beforeEach(() => {
  calls.length = 0;
  validRefreshTokens = new Set(["old-refresh-1", "old-refresh-2"]);
  refreshCounter = 0;
  delayMeMs = 0;
  delayRefreshMs = 0;
  delayDataMs = 0;
  forceTimeoutOnMe = false;
  refreshFlight.clearRefreshFlightCache();
  vi.restoreAllMocks();
});

async function createSessionRequest(
  path: string,
  options?: { accessToken?: string; refreshToken?: string; signal?: AbortSignal },
) {
  const res = await auth.createUserSession({
    accessToken: options?.accessToken ?? "expired-access",
    refreshToken: options?.refreshToken ?? "old-refresh-1",
    user: adminUser,
    deviceId: adminUser.id,
    redirectTo: path,
  });
  return new Request(`http://frontend${path}`, {
    method: "GET",
    headers: { Cookie: res.headers.get("Set-Cookie")! },
    signal: options?.signal,
  });
}

describe("AbortError classification & non-503 SSR handling", () => {
  it("distinguishes aborted requests from ECONNABORTED timeouts", () => {
    const cancelError = new CanceledError("canceled");
    const errCanceledAxios = new AxiosError(
      "canceled",
      "ERR_CANCELED",
      {} as InternalAxiosRequestConfig,
    );
    const domAbort = new DOMException("Aborted", "AbortError");
    const timeoutError = new AxiosError(
      "timeout",
      "ECONNABORTED",
      {} as InternalAxiosRequestConfig,
    );

    expect(isAbortError(cancelError)).toBe(true);
    expect(isAbortError(errCanceledAxios)).toBe(true);
    expect(isAbortError(domAbort)).toBe(true);
    expect(isAbortError(timeoutError)).toBe(false);

    expect(mapAxiosError(cancelError)).toMatchObject({ status: 0, aborted: true });
    expect(mapAxiosError(errCanceledAxios)).toMatchObject({ status: 0, aborted: true });
    expect(mapAxiosError(domAbort)).toMatchObject({ status: 0, aborted: true });
    expect(mapAxiosError(timeoutError).aborted).toBeUndefined();
    expect(isAbortError(mapAxiosError(cancelError))).toBe(true);
    expect(isAbortError(mapAxiosError(timeoutError))).toBe(false);
  });

  it("throws AbortError instead of Response(503) when requireAdmin is aborted, while keeping timeout as 503", async () => {
    delayMeMs = 80;
    const controller = new AbortController();
    const request = await createSessionRequest("/admin/brands", {
      accessToken: "fresh-access-1",
      signal: controller.signal,
    });

    setTimeout(() => controller.abort(), 15);
    const caught = await auth.requireAdmin(request, {}).catch((error: unknown) => error);
    expect(caught).not.toBeInstanceOf(Response);
    expect(isAbortError(caught)).toBe(true);

    delayMeMs = 0;
    forceTimeoutOnMe = true;
    const origCreate = axios.create;
    vi.spyOn(axios, "create").mockImplementation((config) =>
      origCreate({ ...config, timeout: 25 }),
    );
    const timeoutReq = await createSessionRequest("/admin/brands", {
      accessToken: "fresh-access-1",
    });
    const timeoutCaught = await auth.requireAdmin(timeoutReq, {}).catch((error: unknown) => error);
    expect(timeoutCaught).toBeInstanceOf(Response);
    expect((timeoutCaught as Response).status).toBe(503);
    expect((timeoutCaught as Response).headers.has("Set-Cookie")).toBe(false);
  });

  it("rethrows AbortError from admin child loaders instead of surfacing loadError", async () => {
    delayDataMs = 80;

    for (const [path, loaderFn] of [
      ["/admin/brands", adminBrandsLoader],
      ["/admin/categories", adminCategoriesLoader],
      ["/admin/products", adminProductsLoader],
    ] as const) {
      const controller = new AbortController();
      const request = await createSessionRequest(path, {
        accessToken: "fresh-access-1",
        signal: controller.signal,
      });
      setTimeout(() => controller.abort(), 15);

      const caught = await loaderFn({
        request,
        params: {},
        context: {} as never,
        url: new URL(`http://frontend${path}`),
        pattern: path,
      }).catch((error: unknown) => error);

      expect(isAbortError(caught)).toBe(true);
      expect(caught).not.toBeInstanceOf(Response);
    }
  });
});

describe("SSR process-wide single-flight refresh token", () => {
  it("coalesces concurrent refreshes, honors TTL grace window, clears failures, isolates distinct tokens, and hashes keys with SHA-256", async () => {
    let currentNow = 1_000;
    let callsCount = 0;
    const rawToken = "secret-raw-refresh-token-value";
    const expectedHash = createHash("sha256").update(rawToken).digest("hex");
    const recordedKeys: unknown[] = [];
    const origMapSet = Map.prototype.set;
    vi.spyOn(Map.prototype, "set").mockImplementation(function (this: Map<unknown, unknown>, key, val) {
      recordedKeys.push(key);
      return origMapSet.call(this, key, val);
    });

    const first = refreshFlight.runSingleFlightRefresh(
      rawToken,
      async () => {
        callsCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 15));
        return { accessToken: `acc-${callsCount}`, refreshToken: `ref-${callsCount}` };
      },
      { graceWindowMs: 8_000, now: () => currentNow },
    );
    const second = refreshFlight.runSingleFlightRefresh(
      rawToken,
      async () => {
        callsCount += 1;
        return { accessToken: `acc-${callsCount}`, refreshToken: `ref-${callsCount}` };
      },
      { graceWindowMs: 8_000, now: () => currentNow },
    );

    const [res1, res2] = await Promise.all([first, second]);
    expect(callsCount).toBe(1);
    expect(res1).toEqual({ accessToken: "acc-1", refreshToken: "ref-1" });
    expect(res2).toEqual({ accessToken: "acc-1", refreshToken: "ref-1" });
    expect(recordedKeys).toContain(expectedHash);
    expect(recordedKeys).not.toContain(rawToken);

    currentNow = 5_000;
    const withinGrace = await refreshFlight.runSingleFlightRefresh(
      rawToken,
      async () => {
        callsCount += 1;
        return { accessToken: "should-not-run", refreshToken: "should-not-run" };
      },
      { graceWindowMs: 8_000, now: () => currentNow },
    );
    expect(callsCount).toBe(1);
    expect(withinGrace).toEqual({ accessToken: "acc-1", refreshToken: "ref-1" });

    currentNow = 9_500;
    const afterGrace = await refreshFlight.runSingleFlightRefresh(
      rawToken,
      async () => {
        callsCount += 1;
        return { accessToken: `acc-${callsCount}`, refreshToken: `ref-${callsCount}` };
      },
      { graceWindowMs: 8_000, now: () => currentNow },
    );
    expect(callsCount).toBe(2);
    expect(afterGrace).toEqual({ accessToken: "acc-2", refreshToken: "ref-2" });

    const failingToken = "failing-token";
    await expect(
      refreshFlight.runSingleFlightRefresh(
        failingToken,
        async () => {
          throw { status: 401, message: "Revoked" };
        },
        { graceWindowMs: 8_000, now: () => currentNow },
      ),
    ).rejects.toMatchObject({ status: 401 });

    const recovered = await refreshFlight.runSingleFlightRefresh(
      failingToken,
      async () => ({ accessToken: "recovered-acc", refreshToken: "recovered-ref" }),
      { graceWindowMs: 8_000, now: () => currentNow },
    );
    expect(recovered).toEqual({ accessToken: "recovered-acc", refreshToken: "recovered-ref" });

    const otherTokenResult = await refreshFlight.runSingleFlightRefresh(
      "another-user-token",
      async () => ({ accessToken: "other-acc", refreshToken: "other-ref" }),
      { graceWindowMs: 8_000, now: () => currentNow },
    );
    expect(otherTokenResult).toEqual({ accessToken: "other-acc", refreshToken: "other-ref" });
  });

  it("shares a single rotated /auth/refresh across parallel SSR requests with distinct contexts and survives Request 1 abort", async () => {
    delayRefreshMs = 60;
    const [req1, req2, req3] = await Promise.all([
      createSessionRequest("/admin/brands", { refreshToken: "old-refresh-1" }),
      createSessionRequest("/admin/categories", { refreshToken: "old-refresh-1" }),
      createSessionRequest("/admin/products", { refreshToken: "old-refresh-1" }),
    ]);

    const [auth1, auth2, auth3] = await Promise.all([
      auth.requireAdmin(req1, { clientIp: "10.0.0.1" }),
      auth.requireAdmin(req2, { clientIp: "10.0.0.1" }),
      auth.requireAdmin(req3, { clientIp: "10.0.0.1" }),
    ]);

    expect(auth1.user).toEqual(adminUser);
    expect(auth2.user).toEqual(adminUser);
    expect(auth3.user).toEqual(adminUser);
    expect(calls.filter((c) => c.path.endsWith("/auth/refresh"))).toHaveLength(1);

    const [c1, c2, c3] = await Promise.all([auth1.commit(), auth2.commit(), auth3.commit()]);
    for (const cookie of [c1, c2, c3]) {
      expect(cookie).toBeTruthy();
      const restored = await sessions.getSession(cookie!);
      expect(restored.get("accessToken")).toBe("fresh-access-1");
      expect(restored.get("refreshToken")).toBe("fresh-refresh-1");
    }

    const lateArrival = await createSessionRequest("/admin/orders", {
      refreshToken: "old-refresh-1",
    });
    const lateAuth = await auth.requireAdmin(lateArrival, { clientIp: "10.0.0.1" });
    expect(lateAuth.user).toEqual(adminUser);
    expect(calls.filter((c) => c.path.endsWith("/auth/refresh"))).toHaveLength(1);

    const abortController = new AbortController();
    const abortedReq = await createSessionRequest("/admin/brands", {
      refreshToken: "old-refresh-2",
      signal: abortController.signal,
    });
    const survivingReq = await createSessionRequest("/admin/categories", {
      refreshToken: "old-refresh-2",
    });

    setTimeout(() => abortController.abort(), 20);
    const [abortedResult, survivingResult] = await Promise.all([
      auth.requireAdmin(abortedReq, { clientIp: "10.0.0.2" }).catch((err: unknown) => err),
      auth.requireAdmin(survivingReq, { clientIp: "10.0.0.2" }),
    ]);

    expect(isAbortError(abortedResult)).toBe(true);
    expect((survivingResult as { user: typeof adminUser }).user).toEqual(adminUser);
    expect(calls.filter((c) => c.path.endsWith("/auth/refresh"))).toHaveLength(2);
  });
});
