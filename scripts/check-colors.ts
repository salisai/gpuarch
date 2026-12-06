/**
 * Fails (exit 1) if a color literal appears anywhere in src/ except src/styles/theme.css.
 * Usage: pnpm check:colors [root=src]
 */
import { findColorLiterals, walk } from "./lib/color-literals";

const root = process.argv[2] ?? "src";
const hits = findColorLiterals(walk(root, []));
if (hits.length > 0) {
  console.error(`✗ Found ${hits.length} color literal(s) outside src/styles/theme.css:\n`);
  for (const h of hits) console.error(`  ${h}`);
  process.exit(1);
}
console.log("✓ No color literals outside src/styles/theme.css");
