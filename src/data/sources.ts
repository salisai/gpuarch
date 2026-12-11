import type { Source, SourceRef } from "@/data/schema";

/** Shared citation objects. Every `datasheet` / `whitepaper` number points at one of these. */
export const sources = {
  "h100-product-page": {
    id: "h100-product-page",
    title: "NVIDIA H100 Tensor Core GPU: product specifications (SXM, NVL)",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/en-us/data-center/h100/",
  },
  "h100-datasheet": {
    id: "h100-datasheet",
    title: "NVIDIA H100 Tensor Core GPU Datasheet (SXM, PCIe)",
    publisher: "NVIDIA",
    url: "https://resources.nvidia.com/en-us-hopper-architecture/nvidia-tensor-core-gpu-datasheet",
    note: "Linked from the H100 product page.",
  },
  "h100-nvl-datasheet": {
    id: "h100-nvl-datasheet",
    title: "NVIDIA H100 NVL Datasheet",
    publisher: "NVIDIA (hosted by PNY)",
    url: "https://www.pny.com/File%20Library/Company/Support/Product%20Brochures/NVIDIA%20Data%20Center%20GPUs/english/H100-NVL-Datasheet.pdf",
    note: "The original NVL datasheet listed figures for a pair of GPUs.",
  },
  "h100-nvl-product-brief": {
    id: "h100-nvl-product-brief",
    title: "NVIDIA H100 NVL GPU Product Brief (PB-11773-001_v01, March 2024)",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/h100/PB-11773-001_v01.pdf",
  },
  "hopper-whitepaper": {
    id: "hopper-whitepaper",
    title: "NVIDIA H100 Tensor Core GPU Architecture (whitepaper)",
    publisher: "NVIDIA",
    url: "https://resources.nvidia.com/en-us-tensor-core/gtc22-whitepaper-hopper",
  },
  "hopper-in-depth": {
    id: "hopper-in-depth",
    title: "NVIDIA Hopper Architecture In-Depth (NVIDIA Technical Blog, March 2022)",
    publisher: "NVIDIA",
    url: "https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/",
  },
  "cuda-guide-cc90": {
    id: "cuda-guide-cc90",
    title: "CUDA Programming Guide: Compute Capabilities (9.0)",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/compute-capabilities.html",
  },
  "dgx-h100-guide": {
    id: "dgx-h100-guide",
    title: "NVIDIA DGX H100/H200 User Guide: Introduction",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/dgx/dgxh100-user-guide/introduction-to-dgxh100.html",
  },
  "hopper-microbench": {
    id: "hopper-microbench",
    title: "Benchmarking and Dissecting the Nvidia Hopper GPU Architecture (Luo et al., arXiv 2402.13499)",
    publisher: "arXiv",
    url: "https://arxiv.org/abs/2402.13499",
    note: "Used only for `measured` values.",
  },

  /* ------------------------------- Ampere -------------------------------- */
  "a100-datasheet": {
    id: "a100-datasheet",
    title: "NVIDIA A100 Tensor Core GPU Datasheet (SXM4 and PCIe, 40 GB and 80 GB; Jun 2021)",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/a100/pdf/nvidia-a100-datasheet-us-nvidia-1758950-r4-web.pdf",
  },
  "a100-product-page": {
    id: "a100-product-page",
    title: "NVIDIA A100 Tensor Core GPU: product specifications",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/en-us/data-center/a100/",
  },
  "ampere-whitepaper": {
    id: "ampere-whitepaper",
    title: "NVIDIA A100 Tensor Core GPU Architecture (whitepaper)",
    publisher: "NVIDIA",
    url: "https://images.nvidia.com/aem-dam/en-zz/Solutions/data-center/nvidia-ampere-architecture-whitepaper.pdf",
  },
  "ampere-in-depth": {
    id: "ampere-in-depth",
    title: "NVIDIA Ampere Architecture In-Depth (NVIDIA Technical Blog, May 2020)",
    publisher: "NVIDIA",
    url: "https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/",
  },
  "cuda-guide-cc80": {
    id: "cuda-guide-cc80",
    title: "CUDA Programming Guide: Compute Capabilities (8.0)",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/compute-capabilities.html",
  },
  "dgx-a100-blog": {
    id: "dgx-a100-blog",
    title: "Defining AI Innovation with NVIDIA DGX A100 (NVIDIA Technical Blog, May 2020)",
    publisher: "NVIDIA",
    url: "https://developer.nvidia.com/blog/defining-ai-innovation-with-dgx-a100/",
  },
  "hgx-a100-blog": {
    id: "hgx-a100-blog",
    title: "Introducing NVIDIA HGX A100 (NVIDIA Technical Blog, May 2020)",
    publisher: "NVIDIA",
    url: "https://developer.nvidia.com/blog/introducing-hgx-a100-most-powerful-accelerated-server-platform-for-ai-hpc/",
  },
  "dgx-a100-datasheet": {
    id: "dgx-a100-datasheet",
    title: "NVIDIA DGX A100 Datasheet (May 2020, 320 GB system)",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/nvidia-dgx-a100-datasheet.pdf",
  },
  "dgx-a100-guide": {
    id: "dgx-a100-guide",
    title: "NVIDIA DGX A100 User Guide: Introduction",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/dgx/dgxa100-user-guide/introduction-to-dgxa100.html",
  },
  "h200-product-page": {
    id: "h200-product-page",
    title: "NVIDIA H200 Tensor Core GPU: product specifications (SXM, NVL)",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/en-us/data-center/h200/",
  },
  "h200-datasheet": {
    id: "h200-datasheet",
    title: "NVIDIA H200 Tensor Core GPU Datasheet (H200 SXM and H200 NVL; Nov 2024)",
    publisher: "NVIDIA",
    url: "https://dam-cdn.nvd.orangelogic.com/AssetLink/5o2qgy5d2835ve2pm11i62kv8mphqta8.pdf",
    note: "Linked as \"View Datasheet\" from the H200 product page. NVIDIA marks the specifications preliminary.",
  },
  "h200-nvl-product-brief": {
    id: "h200-nvl-product-brief",
    title: "NVIDIA H200 NVL GPU Product Brief (PB-12128-001_v01, April 2025)",
    publisher: "NVIDIA",
    url: "https://dam-cdn.nvd.orangelogic.com/AssetLink/7n7vya4684sdccfyy6kv37ek5lw702h7.pdf",
    note: "Linked as \"View H200 NVL Product Brief\" from the H200 product page.",
  },
  "gtc24-cuda-optimization": {
    id: "gtc24-cuda-optimization",
    title: "Introduction to CUDA Performance Optimization (NVIDIA DevTech, GTC, March 2024)",
    publisher: "NVIDIA",
    url: "https://developer-blogs.nvidia.com/wp-content/uploads/2024/08/CUDA-Programming-and-Optimization.pdf",
  },
  "hgx-ai-factory-components": {
    id: "hgx-ai-factory-components",
    title: "NVIDIA HGX AI Factory reference architecture (H100, H200, B200): Components",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/reference-architectures/hgx-ai-factory-h100-h200-b200/components",
  },
  "mig-guide-profiles": {
    id: "mig-guide-profiles",
    title: "NVIDIA Multi-Instance GPU User Guide: Supported MIG Profiles",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-mig-profiles.html",
  },
  "rtx-blackwell-whitepaper": {
    id: "rtx-blackwell-whitepaper",
    title: "NVIDIA RTX Blackwell GPU Architecture whitepaper (v1.1)",
    publisher: "NVIDIA",
    url: "https://images.nvidia.com/aem-dam/Solutions/geforce/blackwell/nvidia-rtx-blackwell-gpu-architecture.pdf",
    note: "Appendix A, Table 3 lists the GeForce RTX 5090 specifications. Peak rates are at the 2,407 MHz boost clock; figures after a slash use sparsity.",
  },
  "volta-whitepaper": {
    id: "volta-whitepaper",
    title: "NVIDIA Tesla V100 GPU Architecture whitepaper (WP-08608-001_v1.1)",
    publisher: "NVIDIA",
    url: "https://images.nvidia.com/content/volta-architecture/pdf/volta-architecture-whitepaper.pdf",
  },
  "v100-datasheet": {
    id: "v100-datasheet",
    title: "NVIDIA V100 Tensor Core GPU datasheet (Jan 2020)",
    publisher: "NVIDIA",
    url: "https://images.nvidia.com/content/technologies/volta/pdf/volta-v100-datasheet-update-us-1165301-r5.pdf",
  },
  "dgx1-v100-whitepaper": {
    id: "dgx1-v100-whitepaper",
    title: "NVIDIA DGX-1 With Tesla V100 System Architecture whitepaper (WP-08437-002_v01)",
    publisher: "NVIDIA",
    url: "https://images.nvidia.com/content/pdf/dgx1-v100-system-architecture-whitepaper.pdf",
  },
  "rubin-gpu-blog": {
    id: "rubin-gpu-blog",
    title: "Inside NVIDIA Rubin GPU Architecture: Powering the Era of Agentic AI (NVIDIA Technical Blog, Jul 2026)",
    publisher: "NVIDIA",
    url: "https://developer.nvidia.com/blog/inside-nvidia-rubin-gpu-architecture-powering-the-era-of-agentic-ai/",
    note: "Figure 2 is NVIDIA's annotated Rubin GPU block diagram (two dies, eight GPCs, HBM controllers, L2, NVLink 6, NVLink-C2C, PCIe Gen6).",
  },
  "rubin-platform-blog": {
    id: "rubin-platform-blog",
    title: "Inside the NVIDIA Vera Rubin Platform: Six New Chips, One AI Supercomputer (NVIDIA Technical Blog, Jan 2026)",
    publisher: "NVIDIA",
    url: "https://developer.nvidia.com/blog/inside-the-nvidia-rubin-platform-six-new-chips-one-ai-supercomputer/",
  },
  "vera-rubin-nvl72-page": {
    id: "vera-rubin-nvl72-page",
    title: "NVIDIA Vera Rubin NVL72: specifications",
    publisher: "NVIDIA",
    url: "https://www.nvidia.com/en-us/data-center/vera-rubin-nvl72/",
    note: "Footnote 1: \"Specifications based on an at-scale AI factory using NVIDIA DSX with MaxLPS.\"",
  },
  "rubin-press": {
    id: "rubin-press",
    title: "NVIDIA Kicks Off the Next Generation of AI With Rubin: Six New Chips, One Incredible AI Supercomputer (press release, Jan 2026)",
    publisher: "NVIDIA",
    url: "https://nvidianews.nvidia.com/news/rubin-platform-ai-supercomputer",
  },
  "dgx-vr-guide": {
    id: "dgx-vr-guide",
    title: "NVIDIA DGX Vera Rubin NVL72 User Guide (PDF)",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/dgx/dgxvr-user-guide/dgxvr-user-guide.pdf",
  },
  "vr-tuning-guide": {
    id: "vr-tuning-guide",
    title: "Vera Multi-Node Performance Tuning Guide: Understanding Your Vera-Rubin NVL72 System",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/dccpu/vera-mn-perf-tuning-guide/system.html",
  },
  "vr-ref-arch": {
    id: "vr-ref-arch",
    title: "NVIDIA Vera Rubin NVL72 AI Factory reference architecture: Appendix B, compute node configurations",
    publisher: "NVIDIA",
    url: "https://docs.nvidia.com/reference-architectures/vera-rubin-nvl72-ai-factory/appendix-compute-node-configurations",
  },
  "wccftech-rubin": {
    id: "wccftech-rubin",
    title: "NVIDIA Rubin GPU architecture fully unpacked (Wccftech, Jul 2026; third-party)",
    publisher: "Wccftech",
    url: "https://wccftech.com/nvidia-rubin-gpu-architecture/",
    note: "Third-party. Used only for values NVIDIA does not state (SMs per GPC read from NVIDIA's block diagram, HBM4 stack count, process node) and always marked illustrative or derived.",
  },
  "cdna3-whitepaper": {
    id: "cdna3-whitepaper",
    title: "AMD CDNA 3 Architecture white paper (Introducing AMD CDNA 3 Architecture)",
    publisher: "AMD",
    url: "https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/white-papers/amd-cdna-3-white-paper.pdf",
  },
  "mi300x-datasheet": {
    id: "mi300x-datasheet",
    title: "AMD Instinct MI300X Accelerator data sheet",
    publisher: "AMD",
    url: "https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/data-sheets/amd-instinct-mi300x-data-sheet.pdf",
  },
  "mi300x-platform-datasheet": {
    id: "mi300x-platform-datasheet",
    title: "AMD Instinct MI300X Platform data sheet (8 × OAM on UBB 2.0)",
    publisher: "AMD",
    url: "https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/data-sheets/amd-instinct-mi300x-platform-data-sheet.pdf",
  },
  "rocm-gpu-specs": {
    id: "rocm-gpu-specs",
    title: "ROCm documentation: AMD GPU hardware specifications (AMD Instinct GPUs table)",
    publisher: "AMD",
    url: "https://rocm.docs.amd.com/en/latest/reference/gpu-arch-specs.html",
  },
  "rocm-mi300-microarch": {
    id: "rocm-mi300-microarch",
    title: "ROCm documentation: AMD Instinct MI300 series microarchitecture",
    publisher: "AMD",
    url: "https://rocm.docs.amd.com/en/docs-6.2.0/conceptual/gpu-arch/mi300.html",
  },
  "hip-hardware": {
    id: "hip-hardware",
    title: "HIP documentation: Hardware implementation (AMD CDNA compute unit)",
    publisher: "AMD",
    url: "https://rocm.docs.amd.com/projects/HIP/en/latest/understand/hardware_implementation.html",
  },
  "cdna3-isa": {
    id: "cdna3-isa",
    title: "AMD Instinct MI300 / CDNA 3 Instruction Set Architecture reference guide",
    publisher: "AMD",
    url: "https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/instruction-set-architectures/amd-instinct-mi300-cdna3-instruction-set-architecture.pdf",
  },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof sources;

export function getSource(id: string): Source | undefined {
  return (sources as Record<string, Source>)[id];
}

/** Typed helper for citations: `cite("hopper-in-depth", "Table 3")`. */
export function cite(id: SourceId, locator?: string): SourceRef {
  return locator ? { id, locator } : { id };
}

/** Every source, in declaration order (About page, sitemap of citations). */
export const allSources: Source[] = Object.values(sources as Record<string, Source>);
