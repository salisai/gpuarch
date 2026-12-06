/** Glossary for Hopper (DATA_H100 §8): one MDX file per term. Register new files here. */
import type { GlossaryModule } from "@/data/glossary-types";

import * as sm from "./sm.mdx";
import * as smsp from "./smsp.mdx";
import * as tpc from "./tpc.mdx";
import * as gpc from "./gpc.mdx";
import * as tensorCore from "./tensor-core.mdx";
import * as cudaCore from "./cuda-core.mdx";
import * as warp from "./warp.mdx";
import * as warpScheduler from "./warp-scheduler.mdx";
import * as registerFile from "./register-file.mdx";
import * as sharedMemory from "./shared-memory.mdx";
import * as l1Cache from "./l1-cache.mdx";
import * as l2Cache from "./l2-cache.mdx";
import * as hbm from "./hbm.mdx";
import * as hbm3 from "./hbm3.mdx";
import * as memoryBandwidth from "./memory-bandwidth.mdx";
import * as tma from "./tma.mdx";
import * as threadBlockCluster from "./thread-block-cluster.mdx";
import * as distributedSharedMemory from "./distributed-shared-memory.mdx";
import * as nvlink from "./nvlink.mdx";
import * as nvswitch from "./nvswitch.mdx";
import * as pcieGen5 from "./pcie-gen5.mdx";
import * as mig from "./mig.mdx";
import * as fp8 from "./fp8.mdx";
import * as tf32 from "./tf32.mdx";
import * as bf16 from "./bf16.mdx";
import * as structuredSparsity from "./structured-sparsity.mdx";
import * as transformerEngine from "./transformer-engine.mdx";
import * as tflops from "./tflops.mdx";
import * as roofline from "./roofline.mdx";
import * as fusedOff from "./fused-off.mdx";

export const hopperGlossary: Record<string, GlossaryModule> = {
  "sm": sm,
  "smsp": smsp,
  "tpc": tpc,
  "gpc": gpc,
  "tensor-core": tensorCore,
  "cuda-core": cudaCore,
  "warp": warp,
  "warp-scheduler": warpScheduler,
  "register-file": registerFile,
  "shared-memory": sharedMemory,
  "l1-cache": l1Cache,
  "l2-cache": l2Cache,
  "hbm": hbm,
  "hbm3": hbm3,
  "memory-bandwidth": memoryBandwidth,
  "tma": tma,
  "thread-block-cluster": threadBlockCluster,
  "distributed-shared-memory": distributedSharedMemory,
  "nvlink": nvlink,
  "nvswitch": nvswitch,
  "pcie-gen5": pcieGen5,
  "mig": mig,
  "fp8": fp8,
  "tf32": tf32,
  "bf16": bf16,
  "structured-sparsity": structuredSparsity,
  "transformer-engine": transformerEngine,
  "tflops": tflops,
  "roofline": roofline,
  "fused-off": fusedOff,
};
