import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

const unpublishedTensorRate = (key: string, label: string) => ({
  key,
  label,
  value: null,
  unit: "flops" as const,
  provenance: "unpublished" as const,
  note: "NVIDIA's per-SM per-clock table (whitepaper) could not be verified against a readable NVIDIA source, so those rates are shown as not published.",
});

/**
 * Hopper family facts shared by every product. Per-clock rates are architectural
 * (per SM, per clock) and are never multiplied into GPU totals (ARCHITECTURE §3.2).
 */
const hopper: ArchitectureInput = {
  id: "hopper",
  name: "Hopper",
  vendor: "NVIDIA",
  year: 2022,
  computeCapability: "9.0",
  smNotes: [
    "NVIDIA's Tensor Core peaks are quoted at a lower clock than the boost clock used for FP32, so GPU totals are never recomputed from per-clock rates. Every per-unit number here divides the datasheet total instead.",
  ],
  summary:
    "NVIDIA's 2022 data-center architecture: fourth-generation Tensor Cores with FP8 and the Transformer Engine, the Tensor Memory Accelerator, thread block clusters with distributed shared memory, HBM3 and fourth-generation NVLink.",
  metrics: [
    {
      key: "perclk.fp32",
      label: "FP32 FLOP per clock per SM",
      value: 256,
      unit: "flops",
      provenance: "derived",
      formula: "128 FP32 cores × 2 FLOP per FMA",
      sources: [cite("hopper-in-depth", "Table 3: FP32 Cores / SM")],
    },
    {
      key: "perclk.fp64",
      label: "FP64 FLOP per clock per SM",
      value: 128,
      unit: "flops",
      provenance: "derived",
      formula: "64 FP64 cores × 2 FLOP per FMA",
      sources: [cite("hopper-in-depth", "Table 3: FP64 Cores / SM")],
    },
    {
      key: "perclk.int32",
      label: "INT32 operations per clock per SM",
      value: 64,
      unit: "ops",
      provenance: "derived",
      formula: "64 INT32 cores × 1 op",
      sources: [cite("hopper-in-depth", "Table 3: INT32 Cores / SM")],
    },
    unpublishedTensorRate("perclk.fp64tc", "FP64 Tensor FLOP per clock per SM"),
    unpublishedTensorRate("perclk.tf32", "TF32 Tensor FLOP per clock per SM (dense)"),
    unpublishedTensorRate("perclk.fp16", "FP16/BF16 Tensor FLOP per clock per SM (dense)"),
    unpublishedTensorRate("perclk.fp8", "FP8 Tensor FLOP per clock per SM (dense)"),
    { ...unpublishedTensorRate("perclk.int8", "INT8 Tensor ops per clock per SM (dense)"), unit: "ops" },
  ],
  innovations: [
    {
      id: "tensor-cores-fp8",
      title: "Fourth-generation Tensor Cores + FP8 Transformer Engine",
      summary:
        "Tensor Cores double dense and sparse matrix throughput per SM, clock for clock, over A100 and add FP8 (E4M3 and E5M2). The Transformer Engine chooses between FP8 and 16-bit math per layer to keep accuracy while halving data size.",
      sources: [cite("hopper-in-depth", "H100 Tensor Core architecture"), cite("hopper-whitepaper")],
    },
    {
      id: "tma",
      title: "Tensor Memory Accelerator (TMA)",
      summary:
        "A copy engine inside every SM that moves whole multi-dimensional tiles between global and shared memory asynchronously, with hardware address generation, so warps stay on math.",
      sources: [cite("hopper-in-depth", "H100 SM key feature summary")],
    },
    {
      id: "clusters",
      title: "Thread block clusters + distributed shared memory",
      summary:
        "A new level in the CUDA hierarchy: blocks in a cluster are co-scheduled on a group of SMs inside a GPC and can read, write and run atomics on each other's shared memory (DSMEM), about 7× faster than going through global memory.",
      sources: [cite("hopper-in-depth", "Thread block clusters; Distributed shared memory")],
    },
    {
      id: "async-barriers",
      title: "Asynchronous transaction barriers",
      summary:
        "Barriers that count bytes as well as threads, so a consumer can wait for a TMA copy or a DSMEM write to land without spinning.",
      sources: [cite("hopper-in-depth")],
    },
    {
      id: "dpx",
      title: "DPX instructions",
      summary:
        "New instructions that accelerate the inner loops of dynamic-programming algorithms, such as sequence alignment and shortest-path search.",
      sources: [cite("hopper-in-depth")],
    },
    {
      id: "mig",
      title: "Second-generation MIG",
      summary:
        "Up to seven fully isolated GPU instances, each with its own memory, cache and compute cores.",
      sources: [cite("hopper-in-depth"), cite("h100-nvl-product-brief", "Multi-Instance GPU Support")],
    },
    {
      id: "confidential",
      title: "Confidential computing",
      summary: "Hardware-based trusted execution for GPUs, protecting data and models while they are in use.",
      sources: [cite("hopper-in-depth")],
    },
    {
      id: "nvlink4",
      title: "NVLink 4 + third-generation NVSwitch",
      summary:
        "18 NVLink links per GPU at 25 GB/s per direction each (900 GB/s total). Third-generation NVSwitch provides 64 NVLink ports per switch .",
      sources: [cite("hopper-in-depth", "Fourth-generation NVLink and NVLink Network; Third-generation NVSwitch")],
    },
    {
      id: "hbm3",
      title: "HBM3 memory",
      summary: "H100 SXM5 pairs five active HBM3 stacks for 3.35 TB/s of memory bandwidth.",
      sources: [cite("hopper-in-depth"), cite("h100-product-page")],
    },
    {
      id: "pcie5",
      title: "PCIe Gen5",
      summary: "PCIe Gen5 x16 host interface: 128 GB/s bidirectional, twice PCIe Gen4.",
      sources: [cite("h100-product-page", "Interconnect")],
    },
  ],
  sources: [cite("hopper-in-depth"), cite("hopper-whitepaper"), cite("cuda-guide-cc90")],
};

export const hopperArchitecture: Architecture = defineArchitecture(hopper);
