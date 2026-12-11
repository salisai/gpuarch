/** Glossary terms introduced with RTX Blackwell. Slugs are global. */
import type { GlossaryModule } from "@/data/glossary-types";

import * as fp4 from "./fp4.mdx";
import * as gddr7 from "./gddr7.mdx";
import * as rop from "./rop.mdx";
import * as rtCore from "./rt-core.mdx";

export const blackwellRtxGlossary: Record<string, GlossaryModule> = {
  "fp4": fp4,
  "gddr7": gddr7,
  "rop": rop,
  "rt-core": rtCore,
};
