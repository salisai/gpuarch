/** Glossary terms introduced with Volta. Slugs are global. */
import type { GlossaryModule } from "@/data/glossary-types";

import * as hbm2 from "./hbm2.mdx";
import * as hybridCubeMesh from "./hybrid-cube-mesh.mdx";
import * as independentThreadScheduling from "./independent-thread-scheduling.mdx";
import * as mixedPrecision from "./mixed-precision.mdx";

export const voltaGlossary: Record<string, GlossaryModule> = {
  "hbm2": hbm2,
  "hybrid-cube-mesh": hybridCubeMesh,
  "independent-thread-scheduling": independentThreadScheduling,
  "mixed-precision": mixedPrecision,
};
