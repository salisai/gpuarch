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
