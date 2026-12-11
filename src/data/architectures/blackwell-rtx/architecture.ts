import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

const wp = (locator: string) => [cite("rtx-blackwell-whitepaper", locator)];

/**
 * RTX Blackwell (GB20x, GeForce RTX 50 series). A consumer graphics architecture: besides CUDA and
 * Tensor Cores, every SM has an RT Core and every GPC a Raster Engine and ROPs. Per-unit numbers
 * divide NVIDIA's Table 3 totals, which are all quoted at the boost clock.
 */
const blackwellRtx: ArchitectureInput = {
  id: "blackwell-rtx",
  name: "Blackwell (RTX)",
  vendor: "NVIDIA",
  year: 2025,
  smNotes: [
    "NVIDIA quotes every RTX 5090 peak at the 2,407 MHz boost clock: 170 SMs × 256 FP32 FLOP/clk × 2.407 GHz = 104.8 TFLOPS. Per-unit numbers divide the published totals, so they add up to them exactly.",
    "Since Blackwell, every one of the SM's 128 CUDA cores can run FP32 or INT32, but each runs only one of them in a given clock (whitepaper v1.1).",
  ],
  summary:
    "NVIDIA's 2025 consumer and workstation architecture (GeForce RTX 50 series). The GB202 die has 192 SMs, each with 128 unified FP32/INT32 cores, a fourth-generation RT Core and four fifth-generation Tensor Cores with FP4 and FP6, plus 128 MB of L2 and a 512-bit GDDR7 interface. It is built for neural rendering: AI models running inside the graphics pipeline.",
  metrics: [
    { key: "perclk.fp32", label: "FP32 FLOP per clock per SM", value: 256, unit: "flops", provenance: "derived", formula: "128 CUDA cores × 2 FLOP per FMA", sources: wp("SM Architecture: 128 CUDA Cores per SM") },
  ],
  innovations: [
    {
      id: "tensor",
      title: "Fifth-generation Tensor Cores with FP4 and FP6",
      summary:
        "Tensor Cores add FP4 and FP6 alongside FP16, BF16, TF32, INT8 and FP8, with the second-generation FP8 Transformer Engine from data-center Blackwell. FP4 halves the memory of FP8: NVIDIA's example runs FLUX.dev in under 10 GB instead of over 23 GB at FP16.",
      sources: wp("Blackwell 5th Generation Tensor Cores; FP4 Support"),
    },
    {
      id: "unified-cores",
      title: "Unified FP32 / INT32 CUDA cores",
      summary:
        "All 128 CUDA cores per SM can execute either FP32 or INT32, doubling peak integer throughput over Ada for many instructions. Each core does one or the other in a given clock.",
      sources: wp("SM Architecture: INT operation update (v1.1)"),
    },
    {
      id: "rt",
      title: "Fourth-generation RT Cores for Mega Geometry",
      summary:
        "New cluster engines compress geometry and BVH data and deliver up to 2× the ray-triangle intersection rate of third-generation RT Cores. A new Linear Swept Spheres primitive renders hair and fur about 2× faster with about 5× less memory than triangle strips.",
      sources: wp("Blackwell 4th Generation RT Cores; Linear Swept Spheres"),
    },
    {
      id: "gddr7",
      title: "GDDR7 with PAM3 signaling",
      summary:
        "GDDR7 sends 1.5 bits per cycle with three-level PAM3 signaling. On the RTX 5090, 28 Gbps on a 512-bit interface gives 1.792 TB/s, up from about 1 TB/s on the RTX 4090.",
      sources: wp("GDDR7 Memory Subsystem; Table 1"),
    },
    {
      id: "amp",
      title: "AI Management Processor",
      summary:
        "A dedicated RISC-V processor at the front of the GPU schedules GPU contexts itself instead of the CPU, so AI models and a game can share the GPU with lower latency and fewer stutters.",
      sources: wp("AI Management Processor (AMP)"),
    },
    {
      id: "ser",
      title: "Shader Execution Reordering 2.0",
      summary:
        "SER regroups divergent threads, such as path-tracing rays, into coherent batches. Blackwell improves the reordering hardware, and threads running neural work can be sent straight to the Tensor Cores.",
      sources: wp("Shader Execution Reordering (SER) 2.0"),
    },
    {
      id: "video",
      title: "Ninth-generation NVENC, sixth-generation NVDEC",
      summary:
        "NVENC improves AV1 and HEVC quality by about 5 % and adds 4:2:2 H.264 and HEVC encoding; NVDEC doubles H.264 decode speed. The RTX 5090 has three encoders and two decoders.",
      sources: wp("Ninth-Generation NVENC; Sixth-Generation NVDEC"),
    },
  ],
  terms: { kindNames: { node: "Desktop PC" } },
  sources: [cite("rtx-blackwell-whitepaper")],
};

export const blackwellRtxArchitecture: Architecture = defineArchitecture(blackwellRtx);
