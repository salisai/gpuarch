import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

const wp = (locator: string) => [cite("volta-whitepaper", locator)];

/**
 * Volta (GV100) family facts. Per-clock rates are architectural (per SM, per clock) and are
 * never multiplied into GPU totals (ARCHITECTURE §3.2).
 */
const volta: ArchitectureInput = {
  id: "volta",
  name: "Volta",
  vendor: "NVIDIA",
  year: 2017,
  computeCapability: "7.0",
  terms: { kindNames: { smsp: "Processing block" } },
  smNotes: [
    "NVIDIA quotes every V100 peak at the 1,530 MHz boost clock, for CUDA cores and Tensor Cores alike: 80 SMs × 1,024 FLOP/clk × 1.53 GHz ≈ 125 TFLOPS. Per-unit numbers still divide the datasheet total, so they add up to it exactly.",
  ],
  summary:
    "NVIDIA's 2017 data-center architecture and the first with Tensor Cores: 4×4 FP16 matrix units with FP32 accumulation, eight per SM. Volta also split integer and floating-point datapaths, merged L1 and shared memory into one 128 KB block, added independent thread scheduling, and moved to NVLink 2 and HBM2 at 900 GB/s.",
  metrics: [
    { key: "perclk.fp32", label: "FP32 FLOP per clock per SM", value: 128, unit: "flops", provenance: "derived", formula: "64 FP32 cores × 2 FLOP per FMA", sources: wp("GV100 GPU Hardware Architecture: 64 FP32 cores per SM") },
    { key: "perclk.fp64", label: "FP64 FLOP per clock per SM", value: 64, unit: "flops", provenance: "derived", formula: "32 FP64 cores × 2 FLOP per FMA", sources: wp("GV100 GPU Hardware Architecture: 32 FP64 cores per SM") },
    { key: "perclk.int32", label: "INT32 operations per clock per SM", value: 64, unit: "ops", provenance: "derived", formula: "64 INT32 cores × 1 op", sources: wp("GV100 GPU Hardware Architecture: 64 INT32 cores per SM") },
    {
      key: "perclk.fp16",
      label: "FP16 Tensor FLOP per clock per SM",
      value: 1024,
      unit: "flops",
      provenance: "whitepaper",
      sources: wp("Tensor Cores: \"eight Tensor Cores in an SM perform a total of 512 FMA operations (or 1024 individual floating point operations) per clock\""),
    },
  ],
  innovations: [
    {
      id: "tensor-cores",
      title: "The first Tensor Cores",
      summary:
        "Each Tensor Core computes D = A×B + C on 4×4 matrices every clock: FP16 inputs, full-precision products, FP16 or FP32 accumulation. Eight per SM give 1,024 FLOP per clock, and 125 TFLOPS per V100, up to 12× P100's FP32 rate for training.",
      sources: wp("Tensor Cores"),
    },
    {
      id: "sm",
      title: "A new SM: four processing blocks",
      summary:
        "The SM splits into four processing blocks, each with its own L0 instruction cache, warp scheduler, dispatch unit, 64 KB register file, 16 FP32, 16 INT32 and 8 FP64 cores and two Tensor Cores. NVIDIA reports 50 % better energy efficiency than Pascal.",
      sources: wp("Volta Streaming Multiprocessor"),
    },
    {
      id: "int-fp",
      title: "Separate INT32 and FP32 datapaths",
      summary:
        "Unlike Pascal, Volta issues integer and floating-point instructions to separate cores at full rate, so address arithmetic in a loop overlaps with the math instead of competing with it.",
      sources: wp("Simultaneous Execution of FP32 and INT32 Operations"),
    },
    {
      id: "l1",
      title: "128 KB of combined L1 and shared memory",
      summary:
        "L1 data cache and shared memory share one 128 KB block per SM, with up to 96 KB as shared memory. Whatever shared memory does not use becomes cache, which narrows the gap between hand-tiled kernels and plain loads.",
      sources: wp("Enhanced L1 Data Cache and Shared Memory"),
    },
    {
      id: "its",
      title: "Independent thread scheduling",
      summary:
        "Each thread keeps its own program counter and call stack, so threads in a warp can diverge and reconverge at sub-warp granularity. That makes starvation-free algorithms practical on the GPU, such as a linked list with a fine-grained lock per node.",
      sources: wp("Independent Thread Scheduling; Starvation-Free Algorithms"),
    },
    {
      id: "nvlink2",
      title: "NVLink 2: six links, 300 GB/s",
      summary:
        "Signaling rises from 20 to 25 Gb/s and links per GPU from four to six, for 300 GB/s per GPU. NVLink 2 adds CPU mastering and cache coherence with IBM POWER9, and powers the DGX-1's hybrid cube mesh.",
      sources: wp("NVLink: Higher Bandwidth, More Links, More Features"),
    },
    {
      id: "hbm2",
      title: "HBM2 at 900 GB/s",
      summary:
        "Four HBM2 stacks on a 4,096-bit interface give 16 GB at 900 GB/s, and a new memory controller reaches over 95 % bandwidth efficiency on many workloads, 1.5× the delivered bandwidth of P100.",
      sources: wp("HBM2 Memory Architecture"),
    },
  ],
  sources: [cite("volta-whitepaper"), cite("v100-datasheet"), cite("dgx1-v100-whitepaper")],
};

export const voltaArchitecture: Architecture = defineArchitecture(volta);
