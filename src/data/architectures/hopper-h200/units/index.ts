/**
 * Unit text for H200. H200 is a Hopper product, so it reuses Hopper's MDX and overrides only the
 * units whose text names H100-specific facts (memory, node wiring, MIG sizes).
 */
import { hopperUnitDocs } from "@/data/architectures/hopper/units";
import type { UnitDocModule } from "@/data/unit-docs-types";

import * as fusedOff from "./fused-off.mdx";
import * as gigathread from "./gigathread.mdx";
import * as hbm from "./hbm.mdx";
import * as memoryController from "./memory-controller.mdx";
import * as node from "./node.mdx";
import * as nvlink from "./nvlink.mdx";
import * as nvlinkBridge from "./nvlink-bridge.mdx";
import * as tensorCore from "./tensor-core.mdx";
import * as tpc from "./tpc.mdx";

export const hopperH200UnitDocs: Record<string, UnitDocModule> = {
  ...hopperUnitDocs,
  "fused-off": fusedOff,
  "gigathread": gigathread,
  "hbm": hbm,
  "memory-controller": memoryController,
  "node": node,
  "nvlink": nvlink,
  "nvlink-bridge": nvlinkBridge,
  "tensor-core": tensorCore,
  "tpc": tpc,
};
