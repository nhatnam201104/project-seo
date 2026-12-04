import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

export const evidenceDir = process.env.PR2_EVIDENCE_DIR?.trim() || null;
export const ACCOUNT_EMAIL =
  process.env.E2E_ACCOUNT_EMAIL?.trim() || "nguyen.nhat.nam.201104@projectsale.vn";
export const ACCOUNT_PASSWORD = process.env.E2E_ACCOUNT_PASSWORD?.trim() || "";

const MAIN_CONTAINER_SELECTORS = [
  ".sp-account",
  ".sf-cats__container",
  ".home-container",
  ".wl-container",
] as const;

export type PageErrors = { console: string[]; page: string[] };

export type RedRgb = { r: number; g: number; b: number };

export function trackErrors(page: Page): PageErrors {
  const errors: PageErrors = { console: [], page: [] };
  page.on("console", (message) => {
    if (message.type() === "error") errors.console.push(message.text());
  });
  page.on("pageerror", (error) => errors.page.push(error.message));
  return errors;
}

export function viewportWidth(page: Page): number {
  return page.viewportSize()?.width ?? 0;
}

export function viewportName(page: Page): string {
  const size = page.viewportSize();
  return `${size?.width ?? 0}x${size?.height ?? 0}`;
}

export async function gotoHydrated(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
  await expect(page.getByTestId("sf-header")).toBeVisible();
}

export async function login(page: Page) {
  await page.goto("/login?redirectTo=%2Faccount", { waitUntil: "networkidle" });
  await page.locator("#email").fill(ACCOUNT_EMAIL);
  await page.locator("#password").fill(ACCOUNT_PASSWORD);
  await page.getByRole("button", { name: "LOGIN" }).click();
  await page.waitForURL((url) => url.pathname === "/account");
  await page.waitForLoadState("networkidle");
}

export async function captureEvidence(page: Page, name: string, widths: ReadonlySet<number>) {
  if (!evidenceDir || !widths.has(viewportWidth(page))) return;
  mkdirSync(evidenceDir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(evidenceDir, `${name}-${viewportName(page)}.png`) });
}

export function writeEvidenceJson(fileName: string, payload: unknown) {
  if (!evidenceDir) return;
  mkdirSync(evidenceDir, { recursive: true });
  writeFileSync(join(evidenceDir, fileName), JSON.stringify(payload, null, 2));
}

export async function loadAllImages(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  });
  await page.waitForLoadState("networkidle");
}

export async function measureLayout(page: Page) {
  return page.evaluate((selectors) => {
    const doc = document.documentElement;
    const header = document.querySelector<HTMLElement>(".sf-header__bar");
    const innerLeft = (el: HTMLElement) =>
      el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
    const main = selectors
      .map((selector) => document.querySelector<HTMLElement>(`main ${selector}`))
      .find((el): el is HTMLElement => el !== null);
    const images = Array.from(document.querySelectorAll<HTMLImageElement>("img"));
    const broken = images
      .filter((img) => img.currentSrc && img.complete && img.naturalWidth === 0)
      .map((img) => img.currentSrc);
    window.scrollTo(0, doc.scrollHeight);
    const footer = document.querySelector<HTMLElement>(".sf-footer");
    const footerRect = footer?.getBoundingClientRect();
    const result = {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      headerLeft: header ? innerLeft(header) : null,
      mainLeft: main ? innerLeft(main) : null,
      mainSelector: main ? selectors.find((selector) => main.matches(selector)) ?? null : null,
      brokenImages: broken,
      checkedImages: images.filter((img) => img.complete && img.currentSrc).length,
      footerBottom: footerRect ? footerRect.bottom : null,
      innerHeight: window.innerHeight,
    };
    window.scrollTo(0, 0);
    return result;
  }, [...MAIN_CONTAINER_SELECTORS]);
}

export async function gapAboveFooter(page: Page, scopeSelector: string) {
  return page.evaluate((selector) => {
    const scope = document.querySelector<HTMLElement>(selector);
    const footer = document.querySelector<HTMLElement>(".sf-footer");
    if (!scope || !footer) return null;
    let contentBottom = 0;
    scope.querySelectorAll<HTMLElement>("*").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") return;
      const isLeaf = el.children.length === 0 || ["IMG", "BUTTON", "A", "INPUT"].includes(el.tagName);
      if (isLeaf) contentBottom = Math.max(contentBottom, rect.bottom + window.scrollY);
    });
    const footerTop = footer.getBoundingClientRect().top + window.scrollY;
    return Number((footerTop - contentBottom).toFixed(2));
  }, scopeSelector);
}

export function parseRgb(value: string): RedRgb {
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) throw new Error(`Không đọc được màu: ${value}`);
  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
}

export function isClearRed({ r, g, b }: RedRgb): boolean {
  return r >= 180 && g <= 60 && b <= 60;
}
