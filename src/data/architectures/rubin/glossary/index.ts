/** Glossary terms introduced with Rubin. Slugs are global. */
import type { GlossaryModule } from "@/data/glossary-types";

import * as hbm4 from "./hbm4.mdx";
import * as nvfp4 from "./nvfp4.mdx";
import * as nvl72 from "./nvl72.mdx";
import * as nvlinkC2c from "./nvlink-c2c.mdx";

export const rubinGlossary: Record<string, GlossaryModule> = {
  "hbm4": hbm4,
  "nvfp4": nvfp4,
  "nvl72": nvl72,
  "nvlink-c2c": nvlinkC2c,
};
