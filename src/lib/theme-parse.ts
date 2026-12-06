/** Pure parser for the base palette blocks of src/styles/theme.css (no I/O). */
export type ThemeName = "dark" | "light";

const BLOCK: Record<ThemeName, RegExp> = {
  dark: /:root,\s*:root\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/,
  light: /:root\[data-theme="light"\]\s*\{([\s\S]*?)\n\}/,
};

export function parseThemeBlock(css: string, theme: ThemeName): Record<string, string> {
  const body = BLOCK[theme].exec(css)?.[1];
  if (!body) throw new Error(`theme.css: no ${theme} palette block`);
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = m;
    if (name && value) out[name] = value.replace(/\/\*.*?\*\//g, "").trim();
  }
  return out;
}
