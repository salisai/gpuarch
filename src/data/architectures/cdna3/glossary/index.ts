/** Glossary terms introduced with CDNA 3 (MI300X). Slugs are global, so shared terms live under hopper/. */
import type { GlossaryModule } from "@/data/glossary-types";

import * as computeUnit from "./compute-unit.mdx";
import * as xcd from "./xcd.mdx";
import * as infinityCache from "./infinity-cache.mdx";
import * as infinityFabric from "./infinity-fabric.mdx";
import * as matrixCore from "./matrix-core.mdx";
import * as wavefront from "./wavefront.mdx";
import * as simd from "./simd.mdx";
import * as localDataShare from "./local-data-share.mdx";

export const cdna3Glossary: Record<string, GlossaryModule> = {
  "compute-unit": computeUnit,
  "xcd": xcd,
  "infinity-cache": infinityCache,
  "infinity-fabric": infinityFabric,
  "matrix-core": matrixCore,
  "wavefront": wavefront,
  "simd": simd,
  "local-data-share": localDataShare,
};
