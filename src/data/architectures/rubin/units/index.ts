/** Unit text for Rubin, one MDX file per unit doc key. Register new files here. */
import type { UnitDocModule } from "@/data/unit-docs-types";

import * as cpu from "./cpu.mdx";
import * as die from "./die.mdx";
import * as fp32Core from "./fp32-core.mdx";
import * as fusedOff from "./fused-off.mdx";
import * as gigathread from "./gigathread.mdx";
import * as gpc from "./gpc.mdx";
import * as gpu from "./gpu.mdx";
import * as hbm from "./hbm.mdx";
import * as l1Smem from "./l1-smem.mdx";
import * as l2 from "./l2.mdx";
import * as media from "./media.mdx";
import * as memoryController from "./memory-controller.mdx";
import * as migControl from "./mig-control.mdx";
import * as node from "./node.mdx";
import * as nvHbi from "./nv-hbi.mdx";
import * as nvlink from "./nvlink.mdx";
import * as nvlinkC2c from "./nvlink-c2c.mdx";
import * as nvlinkSpine from "./nvlink-spine.mdx";
import * as nvswitch from "./nvswitch.mdx";
import * as pcie from "./pcie.mdx";
import * as registerFile from "./register-file.mdx";
import * as sm from "./sm.mdx";
import * as tensorCore from "./tensor-core.mdx";
import * as tma from "./tma.mdx";

export const rubinUnitDocs: Record<string, UnitDocModule> = {
  "cpu": cpu,
  "die": die,
  "fp32-core": fp32Core,
  "fused-off": fusedOff,
  "gigathread": gigathread,
  "gpc": gpc,
  "gpu": gpu,
  "hbm": hbm,
  "l1-smem": l1Smem,
  "l2": l2,
  "media": media,
  "memory-controller": memoryController,
  "mig-control": migControl,
  "node": node,
  "nv-hbi": nvHbi,
  "nvlink": nvlink,
  "nvlink-c2c": nvlinkC2c,
  "nvlink-spine": nvlinkSpine,
  "nvswitch": nvswitch,
  "pcie": pcie,
  "register-file": registerFile,
  "sm": sm,
  "tensor-core": tensorCore,
  "tma": tma,
};
