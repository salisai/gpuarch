import { hopperArchitecture } from "@/data/architectures/hopper/architecture";
import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

/**
 * H200 is a Hopper product, not a new microarchitecture: NVIDIA describes it as "based on the
 * NVIDIA Hopper architecture" with the same SM count and peak rates as H100 SXM5 and a new
 * memory system (HBM3e). It gets its own gallery entry so its products (H200 SXM, H200 NVL) form
 * their own variant switcher, but every per-SM fact is Hopper's and is reused from there.
 */
const h200: ArchitectureInput = {
  ...hopperArchitecture,
  id: "hopper-h200",
  name: "Hopper H200",
  year: 2023,
  summary:
    "NVIDIA's H200 keeps the Hopper compute engine of H100 (132 SMs with fourth-generation Tensor Cores and FP8) and replaces its memory with 141 GB of HBM3e at 4.8 TB/s: nearly twice the capacity and 1.4× the bandwidth of H100 SXM5. That makes it a memory upgrade aimed at large-model inference.",
  innovations: [
    {
      id: "hbm3e",
      title: "141 GB of HBM3e at 4.8 TB/s",
      summary:
        "H200 is the first GPU with HBM3e: 141 GB at 4.8 TB/s, nearly double the capacity of H100 and 1.4× its memory bandwidth, inside the same power profile. Larger models and KV-caches fit on one GPU, and memory-bound decoding runs faster.",
      sources: [cite("h200-datasheet", "p. 1: Higher Performance With Larger, Faster Memory"), cite("h200-product-page")],
    },
    {
      id: "same-compute",
      title: "Same Hopper compute as H100 SXM5",
      summary:
        "H200 SXM has 132 SMs with fourth-generation Tensor Cores and a 50 MB L2 cache, and NVIDIA prints the same peak FLOPS as for H100 SXM5. Its speed-ups come from memory capacity and bandwidth, not from more math.",
      sources: [cite("gtc24-cuda-optimization", "Slide 4: GPU Overview, NVIDIA H200 SXM"), cite("h200-datasheet", "Technical Specifications")],
    },
    {
      id: "nvl-bridge",
      title: "H200 NVL: a single wide NVLink bridge for 2 or 4 cards",
      summary:
        "Unlike H100 NVL, which pairs cards with three bridges, H200 NVL uses one wide NVLink bridge per card. 2-slot and 4-slot bridges connect up to four PCIe cards at 900 GB/s per GPU, about 14× PCIe Gen5 x16.",
      sources: [cite("h200-nvl-product-brief", "Chapter 1 and §4.5: NVLink Bridge Support")],
    },
    {
      id: "mig",
      title: "Bigger MIG instances",
      summary:
        "Up to seven isolated GPU instances, as on H100, but each gets more memory: 18 GB on H200 SXM and 16.5 GB on H200 NVL.",
      sources: [cite("h200-datasheet", "Technical Specifications: Multi-Instance GPUs"), cite("mig-guide-profiles", "H200 MIG Profiles")],
    },
    {
      id: "hopper-features",
      title: "Everything Hopper brought",
      summary:
        "TMA, thread block clusters with distributed shared memory, asynchronous transaction barriers, DPX instructions, the FP8 Transformer Engine and confidential computing all carry over unchanged. See the Hopper (H100) architecture page for each.",
      sources: [cite("hopper-in-depth"), cite("h200-datasheet", "Technical Specifications: Confidential Computing")],
    },
  ],
  sources: [cite("h200-product-page"), cite("h200-datasheet"), cite("h200-nvl-product-brief"), cite("gtc24-cuda-optimization"), ...hopperArchitecture.sources],
};

export const hopperH200Architecture: Architecture = defineArchitecture(h200);
