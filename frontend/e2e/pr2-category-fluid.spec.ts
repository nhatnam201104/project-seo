import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import {
  ACCOUNT_PASSWORD,
  captureEvidence,
  evidenceDir,
  gapAboveFooter,
  gotoHydrated,
  isClearRed,
  loadAllImages,
  login,
  measureLayout,
  parseRgb,
  trackErrors,
  viewportName,
  viewportWidth,
  writeEvidenceJson,
} from "./pr2-helpers";

const PUBLIC_PATHS = [
  "/",
  "/categories",
  "/categories/gong-kinh",
  "/categories/kinh-mat-polarized",
  "/products",
] as const;
const ACCOUNT_PATHS = ["/account", "/account/profile", "/account/addresses"] as const;
const HERO_SLUGS = ["gong-kinh", "kinh-mat", "kinh-mat-polarized", "kinh-mat-thoi-trang"] as const;
const BANNED_EYEBROWS = [
  "PROJECTSALE EYEWEAR COLLECTION",
  "Bộ sưu tập Quang học Ấm áp",
  "Gọng nhẹ mỗi ngày",
  "Bảo vệ ngoài trời",
  "Danh mục chủ lực",
  "Chăm sóc thị lực toàn diện",
  "Tuyển chọn nổi bật",
] as const;
const ALIGN_TOLERANCE_PX = 2;
const HERO_TOLERANCE_PX = 2;
const COLUMN_TOLERANCE_PX = 2;
const SUBMIT_TOLERANCE_PX = 4;
const MAX_GAP_ABOVE_FOOTER_PX = 120;
const RAIL_INSET_PX = 16;
const BALANCED_MIN_WIDTH = 1440;
const GAP_CHECK_MIN_WIDTH = 1920;
const SCREENSHOT_WIDTHS = new Set([1440, 1920, 2560]);
const ERROR_SHOT_WIDTHS = new Set([1920]);
const VIDEO_WIDTH = 1920;
const VIDEO_HOLD_MS = 1500;
const HEADER_TAB_SLUGS = ["gong-kinh", "trong-kinh", "kinh-mat", "phu-kien-mat-kinh"] as const;
const V3B_HERO_BG = "rgb(28, 32, 34)";
const V3B_IMG_OPACITY_MIN = 0.65;
const V3B_IMG_OPACITY_MAX = 0.8;
const TRANSPARENT_BG = "rgba(0, 0, 0, 0)";

function expectedColumns(width: number): number {
  if (width >= 2100) return 6;
  if (width >= 1600) return 5;
  if (width >= 1100) return 4;
  if (width >= 720) return 3;
  return 2;
}

function screenshotName(path: string): string {
  return path === "/" ? "home" : path.slice(1).replace(/\//g, "-");
}

function requireAccountPassword() {
  test.skip(!ACCOUNT_PASSWORD, "Cần E2E_ACCOUNT_PASSWORD cho tài khoản seed email dài.");
}

async function assertPageLayout(page: Page, path: string) {
  await loadAllImages(page);
  const layout = await measureLayout(page);
  const context = `${path} ${JSON.stringify(layout)}`;
  expect(layout.scrollWidth, context).toBeLessThanOrEqual(layout.clientWidth);
  expect(layout.brokenImages, context).toEqual([]);
  expect(layout.headerLeft, context).not.toBeNull();
  expect(layout.mainLeft, context).not.toBeNull();
  expect(Math.abs((layout.headerLeft ?? 0) - (layout.mainLeft ?? 0)), context).toBeLessThanOrEqual(
    ALIGN_TOLERANCE_PX,
  );
  expect(layout.footerBottom, context).not.toBeNull();
  expect(layout.footerBottom ?? 0, context).toBeGreaterThanOrEqual(layout.innerHeight - 1);
  return {
    path,
    overflow: layout.scrollWidth - layout.clientWidth,
    alignment: Number(Math.abs((layout.headerLeft ?? 0) - (layout.mainLeft ?? 0)).toFixed(2)),
    mainSelector: layout.mainSelector,
    checkedImages: layout.checkedImages,
    brokenImages: layout.brokenImages.length,
    footerPinnedBottom: Number(((layout.footerBottom ?? 0) - layout.innerHeight).toFixed(2)),
  };
}

async function expectV3bHero(page: Page) {
  const hero = await page.locator(".sf-cat-hero--split").evaluate((element) => {
    const style = getComputedStyle(element);
    const img = element.querySelector<HTMLImageElement>(".sf-cat-hero__media img");
    return {
      backgroundColor: style.backgroundColor,
      borderTopWidth: style.borderTopWidth,
      borderBottomWidth: style.borderBottomWidth,
      imgOpacity: img ? Number(getComputedStyle(img).opacity) : null,
      height: Number(element.getBoundingClientRect().height.toFixed(2)),
    };
  });
  const context = JSON.stringify(hero);
  expect(hero.backgroundColor, context).toBe(V3B_HERO_BG);
  expect(hero.borderTopWidth, context).toBe("0px");
  expect(hero.borderBottomWidth, context).toBe("0px");
  expect(hero.imgOpacity, context).not.toBeNull();
  expect(hero.imgOpacity ?? 1, context).toBeGreaterThanOrEqual(V3B_IMG_OPACITY_MIN);
  expect(hero.imgOpacity ?? 1, context).toBeLessThanOrEqual(V3B_IMG_OPACITY_MAX);
  return hero;
}

async function railMetrics(page: Page) {
  return page.evaluate((inset) => {
    const rail = document.querySelector<HTMLElement>(".sp-account__nav");
    const email = document.querySelector<HTMLElement>('[data-testid="account-rail-email"]');
    if (!rail || !email) return null;
    const railRect = rail.getBoundingClientRect();
    const emailRect = email.getBoundingClientRect();
    return {
      emailLength: email.textContent?.length ?? 0,
      emailRight: Number(emailRect.right.toFixed(2)),
      railRight: Number(railRect.right.toFixed(2)),
      railScrollWidth: rail.scrollWidth,
      railClientWidth: rail.clientWidth,
      emailInsideRail: emailRect.right <= railRect.right - inset && rail.scrollWidth <= rail.clientWidth,
    };
  }, RAIL_INSET_PX);
}

async function columnDelta(page: Page, firstSelector: string, secondSelector: string) {
  return page.evaluate(
    ([first, second]) => {
      const a = document.querySelector<HTMLElement>(first)?.getBoundingClientRect();
      const b = document.querySelector<HTMLElement>(second)?.getBoundingClientRect();
      if (!a || !b) return null;
      return {
        col1H: Number(a.height.toFixed(2)),
        col2H: Number(b.height.toFixed(2)),
        colDelta: Number(Math.abs(a.height - b.height).toFixed(2)),
        sideBySide: Math.abs(a.top - b.top) < 1 && b.left > a.right - 1,
      };
    },
    [firstSelector, secondSelector] as const,
  );
}

test.describe("PR2 fluid 1280–2560 storefront, category chips, account balance and red errors", () => {
  test("public pages: 0 errors, 0 overflow, 0 broken images, header-aligned, footer pinned, no AI eyebrows", async ({
    page,
  }, testInfo: TestInfo) => {
    const errors = trackErrors(page);
    const rows = [];
    for (const path of PUBLIC_PATHS) {
      await gotoHydrated(page, path);
      rows.push(await assertPageLayout(page, path));
      const text = (await page.locator("main").textContent()) ?? "";
      for (const banned of BANNED_EYEBROWS) expect(text, `${path} chứa "${banned}"`).not.toContain(banned);
      if (path !== "/categories/kinh-mat-polarized") {
        await captureEvidence(page, screenshotName(path), SCREENSHOT_WIDTHS);
      }
    }
    const plpHeroBackground = await page
      .locator(".plp-hero")
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(plpHeroBackground).toBe("none");
    writeEvidenceJson(`public-${testInfo.project.name}.json`, rows);
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("product grid density follows 4 → 5 → 6 columns without stretching cards", async ({
    page,
  }, testInfo: TestInfo) => {
    const errors = trackErrors(page);
    await gotoHydrated(page, "/products");
    const grid = await page.locator(".plp-grid").first().evaluate((el) => {
      const cards = Array.from(el.querySelectorAll<HTMLElement>(".plp-card"));
      return {
        cols: getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length,
        cardWidth: Number((cards[0]?.getBoundingClientRect().width ?? 0).toFixed(2)),
        cards: cards.length,
      };
    });
    expect(grid.cols).toBe(expectedColumns(viewportWidth(page)));
    expect(grid.cardWidth).toBeGreaterThan(200);
    expect(grid.cardWidth).toBeLessThan(400);
    writeEvidenceJson(`grid-${testInfo.project.name}.json`, { viewport: viewportName(page), ...grid });
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("/categories/gong-kinh: first product row above the fold, hero locked across slugs, quick chip filters via URL", async ({
    page,
  }, testInfo: TestInfo) => {
    const errors = trackErrors(page);
    const heroes: Array<{ slug: string; width: number; height: number }> = [];
    for (const slug of HERO_SLUGS) {
      await gotoHydrated(page, `/categories/${slug}`);
      const box = await page.locator(".sf-cat-hero__media").boundingBox();
      expect(box, slug).not.toBeNull();
      heroes.push({ slug, width: Number(box!.width.toFixed(2)), height: Number(box!.height.toFixed(2)) });
    }
    const widths = heroes.map((hero) => hero.width);
    const heights = heroes.map((hero) => hero.height);
    const heroDelta = Math.max(Math.max(...widths) - Math.min(...widths), Math.max(...heights) - Math.min(...heights));
    expect(heroDelta).toBeLessThanOrEqual(HERO_TOLERANCE_PX);
    await expectV3bHero(page);

    await gotoHydrated(page, "/categories/gong-kinh");
    const fold = await page.locator(".plp-card").first().evaluate((card) => ({
      cardTop: Number(card.getBoundingClientRect().top.toFixed(2)),
      imageBottom: Number(
        (card.querySelector(".plp-card__media-wrap")?.getBoundingClientRect().bottom ?? 0).toFixed(2),
      ),
      viewportHeight: window.innerHeight,
    }));
    expect(fold.cardTop).toBeLessThan(fold.viewportHeight);
    expect(fold.imageBottom).toBeLessThanOrEqual(fold.viewportHeight);
    const heroHeight = (await page.getByTestId("category-hero").boundingBox())?.height ?? 0;
    await captureEvidence(page, "categories-gong-kinh", SCREENSHOT_WIDTHS);

    const countLocator = page.locator(".plp-toolbar__count");
    const totalBefore = Number(((await countLocator.textContent()) ?? "").replace(/\D/g, ""));
    const chips = page.getByRole("navigation", { name: "Lọc nhanh" });
    const faceChip = chips.locator('a[data-chip-key^="faceTag:"]').first();
    const chipLabel = ((await faceChip.textContent()) ?? "").trim();
    await faceChip.click();
    await expect(page).toHaveURL((url) => url.searchParams.get("faceTag") === chipLabel);
    await page.waitForLoadState("networkidle");
    await expect(chips.getByRole("link", { name: chipLabel })).toHaveAttribute("aria-current", "true");
    const totalAfter = Number(((await countLocator.textContent()) ?? "").replace(/\D/g, ""));
    const cardsAfter = await page.locator(".plp-card").count();
    expect(totalAfter).toBeGreaterThan(0);
    expect(totalAfter).toBeLessThanOrEqual(totalBefore);
    expect(cardsAfter).toBe(Math.min(totalAfter, 12));

    await chips.getByRole("link", { name: chipLabel }).click();
    await expect(page).toHaveURL((url) => !url.searchParams.has("faceTag"));

    writeEvidenceJson(`category-${testInfo.project.name}.json`, {
      viewport: viewportName(page),
      heroes,
      heroDelta: Number(heroDelta.toFixed(2)),
      heroHeight: Number(heroHeight.toFixed(2)),
      aboveFold: fold,
      chip: { label: chipLabel, totalBefore, totalAfter, cardsAfter },
    });
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("v3B: hero height locked across the 4 header tabs, borderless mega menu cards, no outline ring after nav click", async ({
    page,
  }, testInfo: TestInfo) => {
    const errors = trackErrors(page);
    const tabs: Array<{ slug: string; height: number; width: number }> = [];

    await gotoHydrated(page, `/categories/${HEADER_TAB_SLUGS[0]}`);
    for (const slug of HEADER_TAB_SLUGS) {
      const navLink = page.getByTestId(`sf-nav-${slug}`);
      await navLink.click();
      await expect(page).toHaveURL((url) => url.pathname === `/categories/${slug}`);
      await page.waitForLoadState("networkidle");
      await expect(page.getByTestId("category-hero")).toHaveAttribute("data-hero-layout", "split");
      const hero = await expectV3bHero(page);
      const width = Number(
        ((await page.getByTestId("category-hero").boundingBox())?.width ?? 0).toFixed(2),
      );
      tabs.push({ slug, height: hero.height, width });
      const ring = await navLink.evaluate((link) => ({
        outlineStyle: getComputedStyle(link).outlineStyle,
        boxShadow: getComputedStyle(link).boxShadow,
      }));
      expect(ring.outlineStyle, `${slug} ${JSON.stringify(ring)}`).toBe("none");
      expect(ring.boxShadow, `${slug} ${JSON.stringify(ring)}`).toBe("none");
      await captureEvidence(page, `v3b-${slug}`, SCREENSHOT_WIDTHS);
    }
    const heights = tabs.map((tab) => tab.height);
    const widths = tabs.map((tab) => tab.width);
    const tabDelta = Math.max(
      Math.max(...heights) - Math.min(...heights),
      Math.max(...widths) - Math.min(...widths),
    );
    expect(tabDelta, JSON.stringify(tabs)).toBeLessThanOrEqual(HERO_TOLERANCE_PX);

    const megaCards: Record<string, unknown> = {};
    for (const slug of ["gong-kinh", "phu-kien-mat-kinh"] as const) {
      await page.getByTestId(`sf-nav-${slug}`).hover();
      const megaMenu = page.getByTestId("sf-mega-menu");
      await expect(megaMenu).toBeVisible();
      const cards = megaMenu.locator(".sf-mega-menu__product");
      await expect(cards.first()).toBeVisible();
      const styles = await cards.evaluateAll((nodes) =>
        nodes.map((node) => {
          const style = getComputedStyle(node);
          return {
            borderTopWidth: style.borderTopWidth,
            backgroundColor: style.backgroundColor,
            boxShadow: style.boxShadow,
          };
        }),
      );
      expect(styles.length).toBeGreaterThan(0);
      styles.forEach((style) => {
        expect(style.borderTopWidth, JSON.stringify(style)).toBe("0px");
        expect(style.backgroundColor, JSON.stringify(style)).toBe(TRANSPARENT_BG);
        expect(style.boxShadow, JSON.stringify(style)).toBe("none");
      });
      megaCards[slug] = styles;
      await captureEvidence(page, `v3b-mega-${slug}`, SCREENSHOT_WIDTHS);
    }

    writeEvidenceJson(`v3b-${testInfo.project.name}.json`, {
      viewport: viewportName(page),
      tabs,
      tabDelta: Number(tabDelta.toFixed(2)),
      megaCards,
    });
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("account pages: aligned shell, long email clipped inside rail, balanced columns, footer gap, Vietnamese titles", async ({
    page,
  }, testInfo: TestInfo) => {
    requireAccountPassword();
    const errors = trackErrors(page);
    await login(page);
    const width = viewportWidth(page);
    const report: Record<string, unknown> = { viewport: viewportName(page) };

    for (const path of ACCOUNT_PATHS) {
      await gotoHydrated(page, path);
      report[path] = { layout: await assertPageLayout(page, path) };
    }

    await gotoHydrated(page, "/account");
    const accountRail = await railMetrics(page);
    expect(accountRail?.emailLength ?? 0).toBeGreaterThanOrEqual(34);
    expect(accountRail?.emailInsideRail, JSON.stringify(accountRail)).toBe(true);
    const accountCols = await columnDelta(page, '[data-testid="account-col-main"]', '[data-testid="account-col-side"]');
    const accountGap = await gapAboveFooter(page, ".sp-account");
    if (width >= BALANCED_MIN_WIDTH) {
      expect(accountCols?.sideBySide).toBe(true);
      expect(accountCols?.colDelta ?? 99).toBeLessThanOrEqual(COLUMN_TOLERANCE_PX);
    }
    if (width >= GAP_CHECK_MIN_WIDTH) expect(accountGap ?? 999).toBeLessThanOrEqual(MAX_GAP_ABOVE_FOOTER_PX);
    report["/account"] = { ...(report["/account"] as object), rail: accountRail, cols: accountCols, gapAboveFooter: accountGap };
    await captureEvidence(page, "account", SCREENSHOT_WIDTHS);

    await gotoHydrated(page, "/account/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hồ sơ & Bảo mật");
    const profileRail = await railMetrics(page);
    expect(profileRail?.emailInsideRail, JSON.stringify(profileRail)).toBe(true);
    const profileCols = await columnDelta(page, '[data-testid="profile-col-personal"]', '[data-testid="profile-col-password"]');
    const submit = await page.evaluate(() => {
      const a = document.querySelector('[data-testid="profile-submit"]')!.getBoundingClientRect();
      const b = document.querySelector('[data-testid="password-submit"]')!.getBoundingClientRect();
      return { topDelta: Number(Math.abs(a.top - b.top).toFixed(2)), bottomDelta: Number(Math.abs(a.bottom - b.bottom).toFixed(2)) };
    });
    const profileGap = await gapAboveFooter(page, ".sp-account");
    if (width >= BALANCED_MIN_WIDTH) {
      expect(profileCols?.sideBySide).toBe(true);
      expect(profileCols?.colDelta ?? 99).toBeLessThanOrEqual(COLUMN_TOLERANCE_PX);
      expect(submit.topDelta).toBeLessThanOrEqual(SUBMIT_TOLERANCE_PX);
      expect(submit.bottomDelta).toBeLessThanOrEqual(SUBMIT_TOLERANCE_PX);
    }
    if (width >= GAP_CHECK_MIN_WIDTH) expect(profileGap ?? 999).toBeLessThanOrEqual(MAX_GAP_ABOVE_FOOTER_PX);
    await expect(page.getByTestId("profile-summary")).toContainText("128 Nguyễn Huệ");
    report["/account/profile"] = {
      ...(report["/account/profile"] as object),
      rail: profileRail,
      cols: profileCols,
      submitAlignDelta: submit,
      gapAboveFooter: profileGap,
    };
    await captureEvidence(page, "account-profile", SCREENSHOT_WIDTHS);

    await gotoHydrated(page, "/account/addresses");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Địa chỉ giao hàng");
    const mainText = (await page.locator("main").textContent()) ?? "";
    expect(mainText).not.toContain("Addresses.");
    expect(mainText).not.toContain("Edit profile.");
    const defaultBorder = await page
      .locator(".sp-addr--default")
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopWidth);
    expect(defaultBorder).toBe("2px");
    await captureEvidence(page, "account-addresses", ERROR_SHOT_WIDTHS);

    writeEvidenceJson(`account-${testInfo.project.name}.json`, report);
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("red error system: wrong current password banner, invalid phone field and login error are clearly red", async ({
    page,
  }, testInfo: TestInfo) => {
    requireAccountPassword();
    const errors = trackErrors(page);
    await login(page);
    await gotoHydrated(page, "/account/profile");

    const passwordColumn = page.getByTestId("profile-col-password");
    await passwordColumn.locator('input[name="current_password"]').fill("SaiMatKhau2026");
    await passwordColumn.locator('input[name="new_password"]').fill("matkhaumoi2026");
    await passwordColumn.locator('input[name="confirm_password"]').fill("matkhaumoi2026");
    await passwordColumn.getByRole("button", { name: "Đổi mật khẩu" }).click();
    const banner = passwordColumn.locator('.sp-alert--error[role="alert"]');
    await expect(banner).toBeVisible();
    const bannerColors = await banner.evaluate((el) => {
      const style = getComputedStyle(el);
      return { color: style.color, borderLeft: style.borderLeftColor, background: style.backgroundColor };
    });
    await captureEvidence(page, "account-profile-red-banner", ERROR_SHOT_WIDTHS);

    const personalColumn = page.getByTestId("profile-col-personal");
    await personalColumn.locator('input[name="phone"]').fill("12ab");
    await personalColumn.getByRole("button", { name: "Lưu thay đổi" }).click();
    const phoneInput = personalColumn.locator('input[name="phone"]');
    await expect(phoneInput).toHaveAttribute("aria-invalid", "true");
    const fieldColors = await phoneInput.evaluate((input) => {
      const field = input.closest(".sp-field")!;
      const control = field.querySelector(".sp-field__control")!;
      const message = field.querySelector('[role="alert"]')!;
      return {
        label: getComputedStyle(field.querySelector("label")!).color,
        underline: getComputedStyle(control).borderBottomColor,
        underlineWidth: getComputedStyle(control).borderBottomWidth,
        message: getComputedStyle(message).color,
      };
    });
    await captureEvidence(page, "account-profile-red-errors", ERROR_SHOT_WIDTHS);

    const redErrorRGB = {
      bannerText: parseRgb(bannerColors.color),
      bannerBorder: parseRgb(bannerColors.borderLeft),
      fieldLabel: parseRgb(fieldColors.label),
      fieldUnderline: parseRgb(fieldColors.underline),
      fieldMessage: parseRgb(fieldColors.message),
    };
    Object.entries(redErrorRGB).forEach(([key, rgb]) => expect(isClearRed(rgb), `${key} ${JSON.stringify(rgb)}`).toBe(true));
    expect(fieldColors.underlineWidth).toBe("2px");

    await page.context().clearCookies();
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.locator("#email").fill("khong.ton.tai.pr2@projectsale.vn");
    await page.locator("#password").fill("SaiMatKhau2026");
    await page.getByRole("button", { name: "LOGIN" }).click();
    const loginBanner = page.locator('.auth-form__error[role="alert"]');
    await expect(loginBanner).toBeVisible();
    const loginRgb = parseRgb(await loginBanner.evaluate((el) => getComputedStyle(el).color));
    expect(isClearRed(loginRgb)).toBe(true);

    writeEvidenceJson(`red-errors-${testInfo.project.name}.json`, {
      viewport: viewportName(page),
      redErrorRGB: { ...redErrorRGB, loginBanner: loginRgb },
      bannerBackground: bannerColors.background,
    });
    expect(errors.page).toEqual([]);
    expect(errors.console.filter((message) => !/status of 4\d\d/.test(message))).toEqual([]);
  });

  test("video walkthrough 1920: home, categories, chip, products, account, red error, addresses", async ({
    page,
  }, testInfo: TestInfo) => {
    test.skip(
      !evidenceDir || !ACCOUNT_PASSWORD || viewportWidth(page) !== VIDEO_WIDTH,
      "Chỉ quay video khi đặt PR2_EVIDENCE_DIR + E2E_ACCOUNT_PASSWORD, ở viewport 1920.",
    );
    const hold = () => page.waitForTimeout(VIDEO_HOLD_MS);
    for (const path of ["/", "/categories", "/categories/gong-kinh"]) {
      await gotoHydrated(page, path);
      await hold();
    }
    const chip = page.getByRole("navigation", { name: "Lọc nhanh" }).locator('a[data-chip-key^="faceTag:"]').first();
    await chip.click();
    await page.waitForLoadState("networkidle");
    await hold();
    await gotoHydrated(page, "/products");
    await hold();
    await login(page);
    await hold();
    await gotoHydrated(page, "/account/profile");
    const passwordColumn = page.getByTestId("profile-col-password");
    await passwordColumn.locator('input[name="current_password"]').fill("SaiMatKhau2026");
    await passwordColumn.locator('input[name="new_password"]').fill("matkhaumoi2026");
    await passwordColumn.locator('input[name="confirm_password"]').fill("matkhaumoi2026");
    await passwordColumn.getByRole("button", { name: "Đổi mật khẩu" }).click();
    await expect(passwordColumn.getByRole("alert")).toBeVisible();
    await hold();
    await gotoHydrated(page, "/account/addresses");
    await hold();

    const video = page.video();
    await page.close();
    if (video && evidenceDir) {
      mkdirSync(evidenceDir, { recursive: true });
      await video.saveAs(join(evidenceDir, `walkthrough-${testInfo.project.name}.webm`));
    }
  });
});
