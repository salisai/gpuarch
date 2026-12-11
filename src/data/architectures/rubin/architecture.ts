import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

const blog = (locator: string) => [cite("rubin-gpu-blog", locator)];
const platform = (locator: string) => [cite("rubin-platform-blog", locator)];

/**
 * NVIDIA Rubin (2026). NVIDIA has published the GPU's top-level structure (two dies, 8 GPCs,
 * 224 SMs, 896 Tensor Cores) but no per-clock rates and no SM diagram, so this family has no
 * `perclk.*` metrics: every per-unit number divides the product totals.
 */
const rubin: ArchitectureInput = {
  id: "rubin",
  name: "Rubin",
  vendor: "NVIDIA",
  year: 2026,
  terms: { kindNames: { die: "Compute die", cpu: "Vera CPU" }, precisionLabels: { fp4: "NVFP4" } },
  smNotes: [
    "NVIDIA has not published Rubin's SM block diagram. The SM view shows its 4 Tensor Cores (896 ÷ 224) and the units every NVIDIA SM has (CUDA cores, TMA, register file, L1/shared memory); their counts and sizes are marked not published.",
    "Illustrative: the 30/26 SMs-per-GPC split is a third-party reading of NVIDIA's block diagram (Wccftech). NVIDIA states only 224 SMs in 8 GPCs.",
  ],
  summary:
    "NVIDIA's 2026 data-center GPU: two reticle-limited compute dies joined by NV-HBI, 224 SMs with third-generation Transformer Engine Tensor Cores (NVFP4), 288 GB of HBM4 at up to 22 TB/s and NVLink 6 at 3.6 TB/s. It ships in the Vera Rubin NVL72 rack: 72 Rubin GPUs and 36 Vera CPUs in one NVLink domain.",
  metrics: [],
  innovations: [
    {
      id: "two-dies",
      title: "Two reticle-limited dies, one GPU",
      summary:
        "Each Rubin GPU joins two reticle-limited compute dies with NVIDIA's high-bandwidth interface (NV-HBI), for 336 billion transistors. Each die carries four GPCs, two L2 blocks, its own GigaThread Engine and four HBM controllers; software sees a single CUDA device.",
      sources: [...blog("Figure 2: NVIDIA Rubin GPU chip architecture"), ...platform("Table 2")],
    },
    {
      id: "nvfp4",
      title: "Third-generation Transformer Engine with NVFP4",
      summary:
        "Tensor Cores run NVFP4, a 4-bit floating-point format with fine-grained block scaling, at 35 PFLOPS dense for training and 50 PFLOPS for inference per GPU. The Transformer Engine applies adaptive compression in hardware to keep accuracy at 4 bits.",
      sources: [...platform("Rubin GPU; Table 2"), cite("vera-rubin-nvl72-page", "Specifications")],
    },
    {
      id: "hbm4",
      title: "288 GB of HBM4 at up to 22 TB/s",
      summary:
        "HBM4 doubles the interface width of HBM3e. Rubin pairs 12-Hi stacks with new memory controllers for up to 22 TB/s per GPU, about 2.8 × Blackwell, which matters most for memory-bound decode and long-context inference.",
      sources: blog("How does Rubin GPU architecture support agentic workloads?"),
    },
    {
      id: "nvlink6",
      title: "NVLink 6: 3.6 TB/s per GPU, 72 GPUs in one domain",
      summary:
        "NVLink 6 doubles per-GPU bandwidth to 3.6 TB/s. In the NVL72 rack, 36 NVSwitch ASICs in nine switch trays give every GPU all-to-all access to every other at full speed, and the switches can run in-network reductions (SHARP).",
      sources: [...platform("NVLink 6 switch"), cite("vr-tuning-guide", "NVLink 6 Domain")],
    },
    {
      id: "vera",
      title: "Vera CPU over NVLink-C2C",
      summary:
        "Each Vera CPU (88 custom Arm-compatible Olympus cores, up to 1.5 TB of LPDDR5X) connects to two Rubin GPUs over a coherent 1.8 TB/s NVLink-C2C link, so GPUs can address CPU memory directly as an extension of HBM.",
      sources: [...platform("Vera CPU; Table 1"), cite("vera-rubin-nvl72-page", "Specifications")],
    },
    {
      id: "rack",
      title: "A rack-scale system",
      summary:
        "Vera Rubin NVL72 is built from 18 compute trays (each 2 Vera CPUs + 4 Rubin GPUs) and 9 NVLink 6 switch trays, joined by a passive copper cable backplane. It is liquid-cooled and is managed as one system.",
      sources: [cite("dgx-vr-guide", "Chapter 1"), cite("vr-tuning-guide", "Rack Topology")],
    },
    {
      id: "confidential",
      title: "Rack-scale confidential computing",
      summary: "NVIDIA extends confidential computing across CPU, GPU and NVLink domains (third generation), with a TEE-I/O block on the GPU.",
      sources: [...blog("Figure 2"), ...platform("Confidential computing")],
    },
  ],
  sources: [cite("rubin-gpu-blog"), cite("rubin-platform-blog"), cite("vera-rubin-nvl72-page"), cite("rubin-press"), cite("dgx-vr-guide"), cite("vr-tuning-guide"), cite("wccftech-rubin")],
};

export const rubinArchitecture: Architecture = defineArchitecture(rubin);
