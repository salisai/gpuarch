import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

const wp = (locator: string) => [cite("ampere-whitepaper", locator)];

/**
 * Ampere (GA100) family facts shared by every product. Per-clock rates are architectural
 * (per SM, per clock) and are never multiplied into GPU totals (ARCHITECTURE §3.2).
 */
const ampere: ArchitectureInput = {
  id: "ampere",
  name: "Ampere",
  vendor: "NVIDIA",
  year: 2020,
  computeCapability: "8.0",
  smNotes: [
    "NVIDIA quotes every A100 peak at the 1,410 MHz GPU boost clock (whitepaper, Table 1 footnote), for both CUDA cores and Tensor Cores: 108 SMs × 2,048 FLOP/clk × 1.41 GHz ≈ 312 TFLOPS FP16. Per-unit numbers still divide the datasheet total, so they add up to it exactly.",
  ],
  summary:
    "NVIDIA's 2020 data-center architecture: third-generation Tensor Cores with TF32, BF16 and FP64 support, 2:4 structured sparsity, Multi-Instance GPU, a 40 MB L2 cache, asynchronous copies into shared memory, third-generation NVLink and PCIe Gen4.",
  metrics: [
    {
      key: "perclk.fp32",
      label: "FP32 FLOP per clock per SM",
      value: 128,
      unit: "flops",
      provenance: "derived",
      formula: "64 FP32 cores × 2 FLOP per FMA",
      sources: wp("Table 4: FP32 Cores / SM"),
    },
    {
      key: "perclk.fp64",
      label: "FP64 FLOP per clock per SM",
      value: 64,
      unit: "flops",
      provenance: "derived",
      formula: "32 FP64 cores × 2 FLOP per FMA",
      sources: wp("Table 4: FP64 Cores / SM"),
    },
    {
      key: "perclk.int32",
      label: "INT32 operations per clock per SM",
      value: 64,
      unit: "ops",
      provenance: "derived",
      formula: "64 INT32 cores × 1 op",
      sources: wp("Table 4: INT32 Cores / SM"),
    },
    {
      key: "perclk.fp64tc",
      label: "FP64 Tensor FLOP per clock per SM",
      value: 128,
      unit: "flops",
      provenance: "whitepaper",
      sources: wp("A100 Tensor Cores Accelerate HPC: \"64 FP64 FMA operations/clock (or 128 FP64 operations/clock)\""),
    },
    {
      key: "perclk.tf32",
      label: "TF32 Tensor FLOP per clock per SM (dense)",
      value: 1024,
      unit: "flops",
      provenance: "derived",
      formula: "2,048 FP16 FLOP/clk × (156 TFLOPS TF32 ÷ 312 TFLOPS FP16)",
      sources: wp("Table 1"),
    },
    {
      key: "perclk.fp16",
      label: "FP16/BF16 Tensor FLOP per clock per SM (dense)",
      value: 2048,
      unit: "flops",
      provenance: "whitepaper",
      sources: wp("A100 SM Architecture: \"1024 FP16 FMA operations per clock (or 2048 individual FP16 floating point operations per clock)\"; BF16 \"run at the same rate as FP16\""),
    },
    {
      key: "perclk.int8",
      label: "INT8 Tensor ops per clock per SM (dense)",
      value: 4096,
      unit: "ops",
      provenance: "derived",
      formula: "2,048 FP16 FLOP/clk × (624 TOPS INT8 ÷ 312 TFLOPS FP16)",
      sources: wp("Table 1"),
    },
  ],
  innovations: [
    {
      id: "tensor-cores-3",
      title: "Third-generation Tensor Cores: TF32, BF16 and FP64",
      summary:
        "Each Tensor Core does 256 FP16 FMAs per clock, so one SM doubles V100's per-SM matrix rate. New TF32 runs FP32 deep-learning code on Tensor Cores with no code changes, BF16 runs at the FP16 rate, and IEEE FP64 matrix math reaches 19.5 TFLOPS.",
      sources: [cite("ampere-whitepaper", "A100 SM Architecture; A100 Tensor Cores Accelerate HPC"), cite("ampere-in-depth")],
    },
    {
      id: "sparsity",
      title: "Fine-grained structured sparsity",
      summary:
        "Tensor Cores skip the zeros of weights pruned to a 2:4 pattern (two non-zeros in every four values), doubling peak math throughput for networks trained to that pattern.",
      sources: [cite("ampere-in-depth", "A100 introduces fine-grained structured sparsity")],
    },
    {
      id: "mig",
      title: "Multi-Instance GPU (MIG)",
      summary:
        "One A100 splits into as many as seven fully isolated GPU instances, each with its own SMs, L2 cache slices, memory controllers and DRAM. MIG is new in A100.",
      sources: [cite("ampere-in-depth", "Multi-Instance GPU"), cite("a100-datasheet")],
    },
    {
      id: "l2",
      title: "40 MB L2 cache with residency control",
      summary:
        "6.7× the L2 of V100, split into two partitions with 2.3× V100's L2 bandwidth. Programs can set aside part of it for persistent data, and Compute Data Compression raises effective DRAM and L2 bandwidth by up to 4×.",
      sources: [cite("ampere-whitepaper", "A100 L2 Cache")],
    },
    {
      id: "async-copy",
      title: "Asynchronous copy + asynchronous barriers",
      summary:
        "A new instruction loads data from global memory straight into shared memory, optionally bypassing L1 and registers, while warps keep computing. A shared-memory barrier tracks when the copies land. It is the forerunner of Hopper's TMA.",
      sources: [cite("ampere-whitepaper", "Key SM features"), cite("ampere-in-depth", "Asynchronous copy; Asynchronous barrier")],
    },
    {
      id: "nvlink3",
      title: "NVLink 3 + second-generation NVSwitch",
      summary:
        "12 NVLink links per GPU at 25 GB/s per direction each (600 GB/s total), twice V100. On HGX A100 each GPU sends two links to each of six NVSwitch chips.",
      sources: [cite("ampere-in-depth", "Third-generation NVLink"), cite("dgx-a100-blog", "Third-generation NVLink and NVSwitch")],
    },
    {
      id: "hbm2e",
      title: "HBM2e: 80 GB at 2 TB/s",
      summary:
        "The A100 80GB doubles the launch part's 40 GB of HBM2 and raises bandwidth from 1,555 GB/s to 2,039 GB/s on the SXM4 module.",
      sources: [cite("a100-datasheet")],
    },
    {
      id: "pcie4",
      title: "PCIe Gen4 with SR-IOV",
      summary: "PCIe Gen4 x16 host interface: 64 GB/s, twice PCIe Gen3, with SR-IOV for virtualized hosts.",
      sources: [cite("ampere-whitepaper", "PCIe Gen 4 with SR-IOV"), cite("a100-datasheet")],
    },
    {
      id: "media",
      title: "Decode engines for DL pipelines",
      summary:
        "Five NVDEC video decoders, a 5-core NVJPG JPEG decoder and an Optical Flow Accelerator move input decoding off the CPU.",
      sources: [cite("ampere-whitepaper", "NVJPG Decode for DL Training; NVDEC for DL; Optical Flow Accelerator")],
    },
  ],
  sources: [cite("ampere-whitepaper"), cite("ampere-in-depth"), cite("cuda-guide-cc80")],
};

export const ampereArchitecture: Architecture = defineArchitecture(ampere);
