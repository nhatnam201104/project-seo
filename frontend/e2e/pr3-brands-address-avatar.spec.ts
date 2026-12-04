import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  ACCOUNT_PASSWORD,
  gapAboveFooter,
  gotoHydrated,
  login,
  trackErrors,
  viewportName,
  viewportWidth,
} from "./pr2-helpers";

const evidenceDir = process.env.PR3_EVIDENCE_DIR?.trim() || null;
const EDGE_TOLERANCE_PX = 1;
const WIDE_GRID_MIN_WIDTH = 2200;
const MAX_BRAND_CARD_WIDTH_PX = 960;
const MAX_HEADING_TO_FORM_GAP_PX = 32;
const MAX_FORM_GAP_ABOVE_FOOTER_PX = 96;
const MIN_FORM_FILL_RATIO = 0.98;
const TWO_COLUMN_MIN_WIDTH = 1280;
const BRAND_SHOT_WIDTHS = new Set([1280, 1920, 2560]);
const ACCOUNT_SHOT_WIDTHS = new Set([1280, 1920]);
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function capture(page: Page, name: string, widths: ReadonlySet<number>, fullPage = false) {
  if (!evidenceDir || !widths.has(viewportWidth(page))) return;
  mkdirSync(evidenceDir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(evidenceDir, `${name}-${viewportName(page)}.png`), fullPage });
}

async function edges(page: Page, selector: string) {
  return page.evaluate((target) => {
    const inner = (el: HTMLElement | null) => {
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        left: rect.left + parseFloat(style.paddingLeft),
        right: rect.right - parseFloat(style.paddingRight),
      };
    };
    const doc = document.documentElement;
    return {
      header: inner(document.querySelector<HTMLElement>(".sf-header__bar")),
      main: inner(document.querySelector<HTMLElement>(target)),
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
    };
  }, selector);
}

async function expectHeaderAligned(page: Page, selector: string) {
  const layout = await edges(page, selector);
  const context = `${selector} ${JSON.stringify(layout)}`;
  expect(layout.scrollWidth, context).toBeLessThanOrEqual(layout.clientWidth);
  expect(layout.header, context).not.toBeNull();
  expect(layout.main, context).not.toBeNull();
  expect(Math.abs(layout.main!.left - layout.header!.left), context).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
  expect(Math.abs(layout.main!.right - layout.header!.right), context).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
}

async function addressFormLayout(page: Page) {
  return page.evaluate(() => {
    const heading = document.querySelector<HTMLElement>(".sp-account__main > .sp-heading")!;
    const form = document.querySelector<HTMLElement>('[data-testid="address-form"]')!;
    const main = document.querySelector<HTMLElement>(".sp-account__main")!;
    const receiver = document.querySelector<HTMLElement>('[data-testid="address-col-receiver"]')!;
    const location = document.querySelector<HTMLElement>('[data-testid="address-col-location"]')!;
    const first = form.firstElementChild as HTMLElement;
    const spacers = Array.from(document.querySelectorAll<HTMLElement>("main [style]")).filter(
      (el) => el.children.length === 0 && !el.textContent?.trim() && el.style.height !== "",
    ).length;
    const r = receiver.getBoundingClientRect();
    const l = location.getBoundingClientRect();
    return {
      headingToForm: Number((form.getBoundingClientRect().top - heading.getBoundingClientRect().bottom).toFixed(2)),
      firstChildBorderTop: getComputedStyle(first).borderTopWidth,
      firstChildMarginTop: getComputedStyle(first).marginTop,
      formFill: Number((form.getBoundingClientRect().width / main.getBoundingClientRect().width).toFixed(3)),
      sideBySide: l.left >= r.right && Math.abs(l.top - r.top) <= 1,
      spacers,
    };
  });
}

async function expectFooterRightAfterContent(page: Page, path: string) {
  const gap = await gapAboveFooter(page, ".sp-account");
  const fit = await page.evaluate(() => {
    const footer = document.querySelector<HTMLElement>(".sf-footer")!;
    return {
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      footerBottom: footer.getBoundingClientRect().bottom + window.scrollY,
    };
  });
  const context = `${path} gapAboveFooter=${gap} ${JSON.stringify(fit)}`;
  if (fit.scrollHeight > fit.innerHeight) {
    expect(gap ?? 999, context).toBeLessThanOrEqual(MAX_FORM_GAP_ABOVE_FOOTER_PX);
  } else {
    expect(Math.abs(fit.footerBottom - fit.innerHeight), context).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
  }
}

function requireAccountPassword() {
  test.skip(!ACCOUNT_PASSWORD, "Cần E2E_ACCOUNT_PASSWORD cho tài khoản seed.");
}

test.describe("PR3: /brands header-aligned fluid, address form balance, Vietnamese avatar picker", () => {
  test("/brands content edges match the header and the grid adds a column instead of stretching cards", async ({ page }) => {
    const errors = trackErrors(page);
    await gotoHydrated(page, "/brands");
    await expect(page.getByTestId("storefront-brands-page")).toBeVisible();
    await expectHeaderAligned(page, ".sf-brands__container");

    const grid = await page.getByTestId("brand-showcase-grid").evaluate((el) => {
      const columns = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length;
      const regular = Array.from(el.querySelectorAll<HTMLElement>('[data-testid="brand-card"][data-featured="false"]'));
      return { columns, maxCardWidth: Math.max(0, ...regular.map((card) => card.getBoundingClientRect().width)) };
    });
    expect(grid.columns).toBe(viewportWidth(page) >= WIDE_GRID_MIN_WIDTH ? 3 : 2);
    expect(grid.maxCardWidth, JSON.stringify(grid)).toBeLessThanOrEqual(MAX_BRAND_CARD_WIDTH_PX);

    await capture(page, "bug1-brands-after", BRAND_SHOT_WIDTHS);
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("address create & edit: no spacer, no stacked rules, balanced two-column form, footer right after the form", async ({ page }) => {
    requireAccountPassword();
    const errors = trackErrors(page);
    await login(page);

    await gotoHydrated(page, "/account/addresses");
    const editHref = await page.getByRole("link", { name: "Sửa", exact: true }).first().getAttribute("href");
    expect(editHref, "Cần ít nhất một địa chỉ trong sổ").toBeTruthy();

    const pages = [
      { path: "/account/addresses/new", title: "Thêm địa chỉ", shot: "bug2-address-new-after" },
      { path: editHref!, title: "Sửa địa chỉ", shot: "bug2-address-edit-after" },
    ];
    for (const { path, title, shot } of pages) {
      await gotoHydrated(page, path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expectHeaderAligned(page, ".sp-account");
      const layout = await addressFormLayout(page);
      const context = `${path} ${JSON.stringify(layout)}`;
      expect(layout.spacers, context).toBe(0);
      expect(layout.firstChildBorderTop, context).toBe("0px");
      expect(layout.firstChildMarginTop, context).toBe("0px");
      expect(layout.headingToForm, context).toBeLessThanOrEqual(MAX_HEADING_TO_FORM_GAP_PX);
      expect(layout.formFill, context).toBeGreaterThanOrEqual(MIN_FORM_FILL_RATIO);
      if (viewportWidth(page) >= TWO_COLUMN_MIN_WIDTH) expect(layout.sideBySide, context).toBe(true);
      await expectFooterRightAfterContent(page, path);
      await capture(page, shot, ACCOUNT_SHOT_WIDTHS, true);
    }
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("/account/profile avatar: Vietnamese picker label, visually-hidden accessible file input, keyboard focus, filename + preview", async ({ page }) => {
    requireAccountPassword();
    const errors = trackErrors(page);
    await login(page);
    await gotoHydrated(page, "/account/profile");

    const band = page.getByRole("form", { name: "Ảnh đại diện" });
    const input = band.getByLabel("Chọn ảnh");
    const pick = band.getByTestId("avatar-pick");
    const fileName = band.getByTestId("avatar-file-name");

    await expect(input).toHaveAttribute("type", "file");
    await expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    await expect(input).toHaveAttribute("name", "avatar");
    await expect(input).toBeEnabled();
    await expect(pick).toBeVisible();
    await expect(pick).toHaveText("Chọn ảnh");
    await expect(fileName).toHaveText("Chưa chọn ảnh");
    await expect(band.getByRole("button", { name: "Đổi ảnh" })).toBeVisible();

    const box = await input.boundingBox();
    expect(box === null || (box.width <= 1 && box.height <= 1), JSON.stringify(box)).toBe(true);

    await band.locator(".acct-kv strong").click();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    const outline = await pick.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe("solid");
    await capture(page, "bug3-profile-avatar-after", ACCOUNT_SHOT_WIDTHS);

    await input.setInputFiles({ name: "chan-dung.png", mimeType: "image/png", buffer: PNG_1X1 });
    await expect(fileName).toHaveText("chan-dung.png");
    await expect(band.getByRole("img", { name: "Xem trước ảnh đại diện" })).toBeVisible();
    await expectHeaderAligned(page, ".sp-account");
    await capture(page, "bug3-profile-avatar-selected-after", ACCOUNT_SHOT_WIDTHS);
    expect(errors).toEqual({ console: [], page: [] });
  });
});
