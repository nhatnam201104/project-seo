import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { USE_EFFECT_BASELINE } from "../../eslint.config.js";

const FE_ROOT = resolve(__dirname, "../..");
const BASELINE_CAP = 40;

describe("useEffect ESLint ratchet baseline", () => {
  it("never grows beyond the frozen cap", () => {
    expect(USE_EFFECT_BASELINE.length).toBeLessThanOrEqual(BASELINE_CAP);
  });

  it("lists exact file paths without wildcards or duplicates", () => {
    expect(USE_EFFECT_BASELINE.every((file) => !/[*?{}[\]]/.test(file))).toBe(true);
    expect(new Set(USE_EFFECT_BASELINE).size).toBe(USE_EFFECT_BASELINE.length);
  });

  it("drops entries once a file no longer calls useEffect", () => {
    const stale = USE_EFFECT_BASELINE.filter((file) => {
      const path = resolve(FE_ROOT, file);
      return !existsSync(path) || !/\buseEffect\b/.test(readFileSync(path, "utf8"));
    });
    expect(stale).toEqual([]);
  });
});
