/** Unit text for RTX Blackwell, one MDX file per unit doc key. Register new files here. */
import type { UnitDocModule } from "@/data/unit-docs-types";

import * as amp from "./amp.mdx";
import * as fp32Core from "./fp32-core.mdx";
import * as fp64Core from "./fp64-core.mdx";
import * as fusedOff from "./fused-off.mdx";
import * as gigathread from "./gigathread.mdx";
import * as gpc from "./gpc.mdx";
import * as gpu from "./gpu.mdx";
import * as l1Smem from "./l1-smem.mdx";
import * as l2 from "./l2.mdx";
import * as ldst from "./ldst.mdx";
import * as media from "./media.mdx";
import * as memoryController from "./memory-controller.mdx";
import * as node from "./node.mdx";
import * as pcie from "./pcie.mdx";
import * as polymorph from "./polymorph.mdx";
import * as raster from "./raster.mdx";
import * as registerFile from "./register-file.mdx";
import * as rop from "./rop.mdx";
import * as rtCore from "./rt-core.mdx";
import * as scheduler from "./scheduler.mdx";
import * as sfu from "./sfu.mdx";
import * as sm from "./sm.mdx";
import * as smsp from "./smsp.mdx";
import * as tensorCore from "./tensor-core.mdx";
import * as texture from "./texture.mdx";
import * as tpc from "./tpc.mdx";

export const blackwellRtxUnitDocs: Record<string, UnitDocModule> = {
  "amp": amp,
  "fp32-core": fp32Core,
  "fp64-core": fp64Core,
  "fused-off": fusedOff,
  "gigathread": gigathread,
  "gpc": gpc,
  "gpu": gpu,
  "l1-smem": l1Smem,
  "l2": l2,
  "ldst": ldst,
  "media": media,
  "memory-controller": memoryController,
  "node": node,
  "pcie": pcie,
  "polymorph": polymorph,
  "raster": raster,
  "register-file": registerFile,
  "rop": rop,
  "rt-core": rtCore,
  "scheduler": scheduler,
  "sfu": sfu,
  "sm": sm,
  "smsp": smsp,
  "tensor-core": tensorCore,
  "texture": texture,
  "tpc": tpc,
};
