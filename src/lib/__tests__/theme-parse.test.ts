import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { parseThemeBlock } from "@/lib/theme-parse";

const css = readFileSync(join(process.cwd(), "src/styles/theme.css"), "utf8");

describe("theme token resolver", () => {
  for (const theme of ["dark", "light"] as const) {
    it(`${theme}: resolves the base palette`, () => {
      const t = parseThemeBlock(css, theme);
      for (const k of ["bg", "surface-1", "surface-2", "fg", "fg-muted", "hue-accent", "hue-data", "accent-text", "data-text", "border-strong", "hatch"]) {
        expect(t[k], k).toMatch(/^#[0-9a-f]{6}$/i);
      }
    });
  }
  it("light and dark differ", () => {
    expect(parseThemeBlock(css, "light").bg).not.toBe(parseThemeBlock(css, "dark").bg);
  });
});
