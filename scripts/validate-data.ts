/** zod-validate every architecture, die and variant and run the cross-file checks. */
import { getArchitecture, variants } from "../src/data/registry";
import { validateAll } from "../src/data/validate";

const errors = validateAll();
if (errors.length > 0) {
  console.error(`✗ ${errors.length} data problem(s):\n`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`✓ Data valid: ${variants.length} variants (${variants.map((v) => `${v.id}: ${v.enabled.sms.length} ${getArchitecture(v.architecture)?.terms.blocks ?? "SMs"}`).join(", ")})`);
