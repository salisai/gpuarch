/** Glossary terms introduced with Ampere (A100). Slugs are global, so shared terms live under hopper/. */
import type { GlossaryModule } from "@/data/glossary-types";

import * as hbm2e from "./hbm2e.mdx";
import * as asyncCopy from "./async-copy.mdx";
import * as pcieGen4 from "./pcie-gen4.mdx";

export const ampereGlossary: Record<string, GlossaryModule> = {
  "hbm2e": hbm2e,
  "async-copy": asyncCopy,
  "pcie-gen4": pcieGen4,
};
