import { existsSync } from "node:fs";
import { chromium, defineConfig, devices } from "@playwright/test";

const SYSTEM_CHROME_PATH = "/usr/bin/google-chrome";

export const E2E_VIEWPORTS = [
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "2560x1440", width: 2560, height: 1440 },
] as const;

function hasBundledChromium(): boolean {
  try {
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

function resolveChromiumExecutablePath(): string | undefined {
  const fromEnv = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();
  if (fromEnv) return fromEnv;
  if (hasBundledChromium()) return undefined;
  return existsSync(SYSTEM_CHROME_PATH) ? SYSTEM_CHROME_PATH : undefined;
}

const executablePath = resolveChromiumExecutablePath();

const shouldRecordVideo =
  process.env.E2E_RECORD_VIDEO === "1" ||
  Boolean(process.env.PR1_EVIDENCE_DIR?.trim()) ||
  Boolean(process.env.PR2_EVIDENCE_DIR?.trim());
const videoMode = shouldRecordVideo ? "on" : "retain-on-failure";

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e-results",
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    video: videoMode,
    trace: "retain-on-failure",
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: E2E_VIEWPORTS.map((viewport) => ({
    name: `chromium-${viewport.name}`,
    use: {
      ...devices["Desktop Chrome"],
      viewport: { width: viewport.width, height: viewport.height },
      video: {
        mode: videoMode,
        size: { width: viewport.width, height: viewport.height },
      },
    },
  })),
});
