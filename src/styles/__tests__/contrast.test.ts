import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { contrastRatio } from "@/lib/contrast";
import { parseThemeBlock } from "@/lib/theme-parse";

/**
 * DESIGN_SYSTEM §2.3, checked against the live theme.css for both themes.
 * color-mix() tokens are exempt (checked visually); their base hues are tested here.
 */
const css = readFileSync(join(process.cwd(), "src/styles/theme.css"), "utf8");

const TEXT = 4.5;
const NON_TEXT = 3;

const PAIRS: { fg: string; on: string[]; min: number; why: string }[] = [
  { fg: "fg", on: ["bg", "surface-1", "surface-2", "surface-3"], min: TEXT, why: "body text" },
  { fg: "fg-muted", on: ["bg", "surface-1", "surface-2", "surface-3"], min: TEXT, why: "secondary text" },
  { fg: "fg-subtle", on: ["bg", "surface-1", "surface-2", "surface-3"], min: TEXT, why: "tertiary text and the “Not published” badge" },
  { fg: "accent-text", on: ["bg", "surface-1", "surface-2"], min: TEXT, why: "accent text" },
  { fg: "data-text", on: ["bg", "surface-1", "surface-2"], min: TEXT, why: "links and data text" },
  { fg: "hue-accent", on: ["surface-2"], min: NON_TEXT, why: "compute unit strokes and the focus ring on containers" },
  { fg: "hue-data", on: ["surface-2"], min: NON_TEXT, why: "memory / interconnect unit strokes" },
  { fg: "hue-accent", on: ["bg", "surface-1"], min: NON_TEXT, why: "focus ring on the page" },
];

describe("theme contrast (WCAG AA)", () => {
  for (const theme of ["dark", "light"] as const) {
    const t = parseThemeBlock(css, theme);
    for (const p of PAIRS) {
      for (const bg of p.on) {
        it(`${theme}: --${p.fg} on --${bg} ≥ ${p.min}:1 (${p.why})`, () => {
          const fg = t[p.fg];
          const back = t[bg];
          expect(fg && back, `${p.fg} / ${bg} defined`).toBeTruthy();
          expect(contrastRatio(fg ?? "", back ?? "")).toBeGreaterThanOrEqual(p.min);
        });
      }
    }
  }

  it("contrast ratio is symmetric and 1 for identical colors", () => {
    const t = parseThemeBlock(css, "dark");
    const [fg, bg] = [t.fg ?? "", t.bg ?? ""];
    expect(contrastRatio(fg, fg)).toBeCloseTo(1, 10);
    expect(contrastRatio(fg, bg)).toBeCloseTo(contrastRatio(bg, fg), 10);
    expect(contrastRatio(fg, bg)).toBeLessThanOrEqual(21);
  });
});
