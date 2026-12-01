import { serverEnv } from "~/core/config/env.server";

export const CART_COOKIE_NAME = "__ps_cart_token";
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 14;

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidCartToken(value: unknown): value is string {
  return typeof value === "string" && UUID_V4_PATTERN.test(value.trim());
}

export type CartTokenReadResult = {
  token: string | null;
  invalid: boolean;
};

export function readCartToken(request: Request): CartTokenReadResult {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) {
    return { token: null, invalid: false };
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const separatorIndex = pair.indexOf("=");
    if (separatorIndex === -1) continue;
    const name = pair.slice(0, separatorIndex).trim();
    if (name !== CART_COOKIE_NAME) continue;

    const rawValue = pair.slice(separatorIndex + 1).trim();
    let decoded = rawValue;
    try {
      decoded = decodeURIComponent(rawValue);
    } catch {
      return { token: null, invalid: true };
    }
    const trimmed = decoded.trim();
    if (!trimmed) {
      return { token: null, invalid: false };
    }
    if (!isValidCartToken(trimmed)) {
      return { token: null, invalid: true };
    }
    return { token: trimmed, invalid: false };
  }

  return { token: null, invalid: false };
}

export function serializeCartToken(token: string): string {
  const normalized = token.trim();
  const attributes = [
    `${CART_COOKIE_NAME}=${encodeURIComponent(normalized)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${CART_COOKIE_MAX_AGE}`,
  ];
  if (serverEnv.cookieSecure) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}

export function clearCartToken(): string {
  const attributes = [
    `${CART_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (serverEnv.cookieSecure) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}
