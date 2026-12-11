/** Unit text for CDNA 3 (MI300X), one MDX file per unit kind. Register new files here. */
import type { UnitDocModule } from "@/data/unit-docs-types";

import * as ace from "./ace.mdx";
import * as cu from "./cu.mdx";
import * as fusedOff from "./fused-off.mdx";
import * as gpu from "./gpu.mdx";
import * as hbm from "./hbm.mdx";
import * as hws from "./hws.mdx";
import * as icache from "./icache.mdx";
import * as infinityCache from "./infinity-cache.mdx";
import * as infinityFabric from "./infinity-fabric.mdx";
import * as iod from "./iod.mdx";
import * as l1 from "./l1.mdx";
import * as l2 from "./l2.mdx";
import * as lds from "./lds.mdx";
import * as ldst from "./ldst.mdx";
import * as matrixCore from "./matrix-core.mdx";
import * as media from "./media.mdx";
import * as memoryController from "./memory-controller.mdx";
import * as node from "./node.mdx";
import * as pcie from "./pcie.mdx";
import * as registerFile from "./register-file.mdx";
import * as scalarUnit from "./scalar-unit.mdx";
import * as scheduler from "./scheduler.mdx";
import * as sfu from "./sfu.mdx";
import * as simd from "./simd.mdx";
import * as xcd from "./xcd.mdx";

export const cdna3UnitDocs: Record<string, UnitDocModule> = {
  "ace": ace,
  "cu": cu,
  "fused-off": fusedOff,
  "gpu": gpu,
  "hbm": hbm,
  "hws": hws,
  "icache": icache,
  "infinity-cache": infinityCache,
  "infinity-fabric": infinityFabric,
  "iod": iod,
  "l1": l1,
  "l2": l2,
  "lds": lds,
  "ldst": ldst,
  "matrix-core": matrixCore,
  "media": media,
  "memory-controller": memoryController,
  "node": node,
  "pcie": pcie,
  "register-file": registerFile,
  "scalar-unit": scalarUnit,
  "scheduler": scheduler,
  "sfu": sfu,
  "simd": simd,
  "xcd": xcd,
};
