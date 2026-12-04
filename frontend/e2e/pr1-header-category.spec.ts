import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const HERO_SLUGS = [
  "gong-kinh",
  "kinh-mat",
  "kinh-mat-polarized",
  "kinh-mat-thoi-trang",
] as const;
const OVERFLOW_PATHS = ["/", "/products", ...HERO_SLUGS.map((slug) => `/categories/${slug}`)];
const LOGO_ORIGINS = ["/products", "/categories/gong-kinh"] as const;
const FRAME_STYLE_NAMES = ["Gọng kính mắt mèo", "Gọng kính tròn", "Gọng kính vuông"];
const HERO_TOLERANCE_PX = 2;
const MIN_MEGA_COLUMN_WIDTH_PX = 110;
const EVIDENCE_VIEWPORTS = new Set([1440, 1920, 2560]);
const VIDEO_VIEWPORT_WIDTH = 1920;
const VIDEO_HOLD_MS = 1800;

const evidenceDir = process.env.PR1_EVIDENCE_DIR?.trim() || null;

type PageErrors = { console: string[]; page: string[] };

function trackErrors(page: Page): PageErrors {
  const errors: PageErrors = { console: [], page: [] };
  page.on("console", (message) => {
    if (message.type() === "error") errors.console.push(message.text());
  });
  page.on("pageerror", (error) => errors.page.push(error.message));
  return errors;
}

function viewportWidth(page: Page): number {
  return page.viewportSize()?.width ?? 0;
}

async function gotoHydrated(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
  await expect(page.getByTestId("sf-header")).toBeVisible();
}

async function captureEvidence(page: Page, name: string) {
  if (!evidenceDir || !EVIDENCE_VIEWPORTS.has(viewportWidth(page))) return;
  mkdirSync(evidenceDir, { recursive: true });
  const size = page.viewportSize();
  await page.screenshot({
    path: join(evidenceDir, `${name}-${size?.width}x${size?.height}.png`),
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.clientWidth);
}

async function openGongKinhMegaMenu(page: Page) {
  await page.getByTestId("sf-nav-gong-kinh").hover();
  const megaMenu = page.getByTestId("sf-mega-menu");
  await expect(megaMenu).toBeVisible();
  return megaMenu;
}

test.describe("PR1 header logo, mega menu and category hero", () => {
  for (const origin of LOGO_ORIGINS) {
    test(`logo PROJECTSALE navigates home from ${origin}`, async ({ page }) => {
      const errors = trackErrors(page);
      await gotoHydrated(page, origin);

      await page.getByRole("link", { name: "PROJECTSALE", exact: true }).click();

      await expect(page).toHaveURL((url) => url.pathname === "/");
      await expect(page.getByTestId("home-hero-main")).toBeVisible();
      await page.waitForLoadState("networkidle");
      if (origin === "/products") await captureEvidence(page, "home-after-logo-click");
      expect(errors).toEqual({ console: [], page: [] });
    });
  }

  test("Gọng kính mega menu renders separate frame-style and Kiểu dáng columns", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await gotoHydrated(page, "/");
    const megaMenu = await openGongKinhMegaMenu(page);

    const branchCol = megaMenu.getByTestId("sf-mega-col-branch");
    const styleCol = megaMenu.getByTestId("sf-mega-col-style");
    await expect(branchCol.getByRole("heading", { level: 2 })).toHaveText("Gọng kính");
    await expect(styleCol.getByRole("heading", { level: 2 })).toHaveText("Kiểu dáng");
    await expect(branchCol.getByRole("link")).toHaveText(FRAME_STYLE_NAMES);

    const faceLinks = await styleCol.getByRole("link").allTextContents();
    expect(faceLinks.length).toBeGreaterThan(0);
    expect(faceLinks.every((text) => text.startsWith("Mặt "))).toBe(true);

    const layout = await megaMenu.evaluate((menu) => {
      const sections = Array.from(
        menu.querySelectorAll<HTMLElement>(".sf-mega-menu__cols > section"),
      ).map((section) => {
        const rect = section.getBoundingClientRect();
        const links = Array.from(section.querySelectorAll<HTMLElement>("a"));
        return {
          left: rect.left,
          right: rect.right,
          width: rect.width,
          overflowingLinks: links.filter(
            (link) =>
              link.scrollWidth > link.clientWidth + 1 ||
              link.getBoundingClientRect().right > rect.right + 1,
          ).length,
        };
      });
      const menuRect = menu.getBoundingClientRect();
      return {
        sections,
        menuLeft: menuRect.left,
        menuRight: menuRect.right,
        scrollWidth: menu.scrollWidth,
        clientWidth: menu.clientWidth,
      };
    });

    expect(layout.sections).toHaveLength(5);
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    layout.sections.forEach((section, index) => {
      expect(section.width).toBeGreaterThanOrEqual(MIN_MEGA_COLUMN_WIDTH_PX);
      expect(section.overflowingLinks).toBe(0);
      expect(section.left).toBeGreaterThanOrEqual(layout.menuLeft);
      expect(section.right).toBeLessThanOrEqual(layout.menuRight);
      const next = layout.sections[index + 1];
      if (next) expect(section.right).toBeLessThanOrEqual(next.left);
    });

    await captureEvidence(page, "mega-menu-gong-kinh");
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("category hero media keeps one size and ratio across categories", async ({
    page,
  }, testInfo: TestInfo) => {
    const errors = trackErrors(page);
    const measurements: Array<{
      slug: string;
      width: number;
      height: number;
      ratio: number;
      naturalRatio: number;
    }> = [];

    for (const slug of HERO_SLUGS) {
      await gotoHydrated(page, `/categories/${slug}`);
      const media = page.locator(".sf-cat-hero__media");
      await expect(media).toBeVisible();
      const image = media.locator("img");
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
        .toBeGreaterThan(0);

      const box = await media.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const img = element.querySelector("img") as HTMLImageElement;
        const imgRect = img.getBoundingClientRect();
        return {
          width: rect.width,
          height: rect.height,
          imgWidth: imgRect.width,
          imgHeight: imgRect.height,
          objectFit: getComputedStyle(img).objectFit,
          naturalRatio: img.naturalWidth / img.naturalHeight,
        };
      });
      expect(box.objectFit).toBe("cover");
      expect(Math.abs(box.imgWidth - box.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.imgHeight - box.height)).toBeLessThanOrEqual(1);
      measurements.push({
        slug,
        width: Number(box.width.toFixed(2)),
        height: Number(box.height.toFixed(2)),
        ratio: Number((box.width / box.height).toFixed(4)),
        naturalRatio: Number(box.naturalRatio.toFixed(2)),
      });

      if (slug === "gong-kinh" || slug === "kinh-mat-polarized") {
        await captureEvidence(page, `category-${slug}`);
      }
    }

    await testInfo.attach("hero-measurements", {
      body: JSON.stringify(measurements, null, 2),
      contentType: "application/json",
    });
    if (evidenceDir) {
      mkdirSync(evidenceDir, { recursive: true });
      writeFileSync(
        join(evidenceDir, `hero-measurements-${testInfo.project.name}.json`),
        JSON.stringify(measurements, null, 2),
      );
    }

    const heights = measurements.map((item) => item.height);
    const widths = measurements.map((item) => item.width);
    const naturalRatios = measurements.map((item) => item.naturalRatio);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(HERO_TOLERANCE_PX);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(HERO_TOLERANCE_PX);
    expect(Math.min(...naturalRatios)).toBeLessThan(0.7);
    expect(Math.max(...naturalRatios)).toBeGreaterThan(1.7);
    expect(errors).toEqual({ console: [], page: [] });
  });

  test("category thumbnails share one card size on the directory; detail uses underline tabs", async ({
    page,
  }) => {
    await gotoHydrated(page, "/categories");
    const sizes = await page
      .locator(".sf-cat-thumb--card")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return `${Math.round(rect.width)}x${Math.round(rect.height)}`;
        }),
      );
    expect(sizes.length).toBeGreaterThan(0);
    expect(new Set(sizes).size).toBe(1);

    await gotoHydrated(page, "/categories/gong-kinh");
    await expect(page.locator(".sf-cat-thumb--card")).toHaveCount(0);
    const tabs = page.getByTestId("category-children-strip");
    await expect(tabs).toBeVisible();
    await expect(tabs.getByRole("link", { name: "Tất cả" })).toHaveAttribute("aria-current", "page");
    expect(await tabs.getByRole("link").count()).toBeGreaterThan(1);
  });

  test("no horizontal overflow on home, products and category pages", async ({ page }) => {
    for (const path of OVERFLOW_PATHS) {
      await gotoHydrated(page, path);
      await expectNoHorizontalOverflow(page);
    }
  });

  test("video walkthrough: logo home, mega menu, category heroes", async ({
    page,
  }, testInfo: TestInfo) => {
    test.skip(
      !evidenceDir || viewportWidth(page) !== VIDEO_VIEWPORT_WIDTH,
      "Chỉ quay video minh chứng khi đặt PR1_EVIDENCE_DIR, ở viewport 1920.",
    );
    const errors = trackErrors(page);

    await gotoHydrated(page, "/products");
    await page.waitForTimeout(VIDEO_HOLD_MS);
    await page.getByRole("link", { name: "PROJECTSALE", exact: true }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(page.getByTestId("home-hero-main")).toBeVisible();
    await page.waitForTimeout(VIDEO_HOLD_MS);

    const megaMenu = await openGongKinhMegaMenu(page);
    await expect(megaMenu.getByTestId("sf-mega-col-branch")).toBeVisible();
    await expect(megaMenu.getByTestId("sf-mega-col-style")).toBeVisible();
    await page.waitForTimeout(VIDEO_HOLD_MS);

    for (const slug of ["gong-kinh", "kinh-mat-polarized"]) {
      await gotoHydrated(page, `/categories/${slug}`);
      await expect(page.locator(".sf-cat-hero__media img")).toBeVisible();
      await page.waitForTimeout(VIDEO_HOLD_MS);
    }

    expect(errors).toEqual({ console: [], page: [] });
    const video = page.video();
    await page.close();
    if (video && evidenceDir) {
      mkdirSync(evidenceDir, { recursive: true });
      await video.saveAs(join(evidenceDir, `walkthrough-${testInfo.project.name}.webm`));
    }
  });
});
