import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** The only file allowed to contain color literals. */
export const ALLOWED = new Set(["src/styles/theme.css"]);
const EXTENSIONS = /\.(ts|tsx|css|mdx)$/;

const RULES: { name: string; re: RegExp }[] = [
  // #rgb, #rgba, #rrggbb, #rrggbbaa (not HTML entities like &#123; and not part of a word)
  { name: "hex color", re: /(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/ },
  { name: "rgb()", re: /\brgba?\(/ },
  { name: "hsl()", re: /\bhsla?\(/ },
  { name: "oklch()", re: /\boklch\(/ },
  { name: "oklab()", re: /\boklab\(/ },
  { name: "Tailwind arbitrary color", re: /-\[#/ },
];

export interface ColorHit {
  line: number;
  rule: string;
  match: string;
}

export function walk(dir: string, out: string[]): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "node_modules" || entry.startsWith(".")) continue;
      walk(full, out);
    } else if (EXTENSIONS.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

/** `color-mix(in oklab, …)` names a color space; it is not a color literal. */
function stripColorSpaceKeywords(line: string): string {
  return line.replace(/\bin[\s_]+okl(?:ab|ch)\b/g, "in colorspace");
}

/** Scan one file's text for color literals. */
export function scanText(text: string): ColorHit[] {
  const out: ColorHit[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = stripColorSpaceKeywords(raw);
    for (const rule of RULES) {
      const m = rule.re.exec(line);
      if (m) out.push({ line: i + 1, rule: rule.name, match: m[0] });
    }
  });
  return out;
}

export function isAllowed(file: string): boolean {
  return ALLOWED.has(relative(process.cwd(), file).split("\\").join("/"));
}

export function findColorLiterals(files: string[]): string[] {
  const hits: string[] = [];
  for (const file of files) {
    if (isAllowed(file)) continue;
    const rel = relative(process.cwd(), file);
    for (const h of scanText(readFileSync(file, "utf8"))) {
      hits.push(`${rel}:${h.line}: ${h.rule} "${h.match}" → use a token from src/styles/theme.css`);
    }
  }
  return hits;
}
