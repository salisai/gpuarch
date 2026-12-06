import { describe, expect, it } from "vitest";
import { scanText } from "./color-literals";

describe("color literal scanner", () => {
  it.each([
    ['fill="#84cc3a"', "hex color"],
    ["color: #fff;", "hex color"],
    ["background: rgb(0 0 0 / 0.5)", "rgb()"],
    ["background: rgba(0,0,0,.5)", "rgb()"],
    ["color: hsl(120 50% 50%)", "hsl()"],
    ["color: oklch(0.7 0.1 120)", "oklch()"],
    ["color: oklab(0.7 0.1 0.1)", "oklab()"],
    ['className="bg-[#123456]"', "hex color"],
  ])("flags %s", (line, rule) => {
    expect(scanText(line).map((h) => h.rule)).toContain(rule);
  });

  it.each([
    "fill: var(--unit-tensor-fill)",
    "color-mix(in oklab, var(--hue-accent) 30%, transparent)",
    "hover:bg-[color-mix(in_oklch,var(--secondary),var(--fg)_5%)]",
    'href="/h100-sxm/gpu#gpc-3"',
    "&#123; entity",
    "see issue #12",
  ])("ignores %s", (line) => {
    expect(scanText(line)).toEqual([]);
  });
});
