import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseThemeBlock, type ThemeName } from "@/lib/theme-parse";

export type { ThemeName };

/**
 * Server-side token resolver: reads the base palette straight from src/styles/theme.css
 * (the only file allowed to hold colors) so non-CSS renderers such as OG images can use it.
 */
const cache = new Map<ThemeName, Record<string, string>>();

export function themeTokens(theme: ThemeName = "dark"): Record<string, string> {
  const hit = cache.get(theme);
  if (hit) return hit;
  const css = readFileSync(join(process.cwd(), "src", "styles", "theme.css"), "utf8");
  const tokens = parseThemeBlock(css, theme);
  cache.set(theme, tokens);
  return tokens;
}

/** A token's value, throwing if theme.css does not define it. */
export function token(name: string, theme: ThemeName = "dark"): string {
  const v = themeTokens(theme)[name];
  if (!v) throw new Error(`theme.css: --${name} is not defined in the ${theme} palette`);
  return v;
}
