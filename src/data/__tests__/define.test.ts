import { describe, expect, it } from "vitest";

import { architectures, dies, variants } from "@/data/registry";
import { Architecture, Die, Variant } from "@/data/schema";

/** The zod-free `define*` helpers must produce exactly what the zod schema would. */
describe("define* helpers match the zod schema", () => {
  for (const a of architectures) it(`architecture ${a.id}`, () => expect(Architecture.parse(a)).toEqual(a));
  for (const d of dies) it(`die ${d.id}`, () => expect(Die.parse(d)).toEqual(d));
  for (const v of variants) it(`variant ${v.id}`, () => expect(Variant.parse(v)).toEqual(v));
});
