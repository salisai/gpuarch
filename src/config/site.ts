// The product name and links live here and nowhere else.
export const siteConfig = {
  name: "GPU Atlas",
  /** Wordmark shown in the top bar (Geist Mono). */
  wordmark: "GPU/ATLAS",
  tagline: "Zoom from a rack of 8 GPUs down to a single Tensor Core, with real numbers at every level.",
  description:
    "An open-source, interactive, zoomable explainer of GPU architectures. Explore NVIDIA Hopper (H100 SXM5, PCIe and NVL; H200 SXM and NVL), Ampere (A100 SXM4 80GB), Volta (V100 SXM2), Blackwell RTX (GeForce RTX 5090), Rubin (Vera Rubin NVL72) and AMD CDNA 3 (Instinct MI300X) from the server or rack down to a single Tensor Core or Matrix Core, with cited metrics at every level.",
  /** Deployment URL. Set NEXT_PUBLIC_SITE_URL in production. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://gpu-atlas.vercel.app").replace(/\/$/, ""),
  repo: {
    owner: "salisai",
    name: "gpuarch",
    url: "https://github.com/salisai/gpuarch",
  },
  license: "MIT",
  disclaimer:
    "Independent educational project. Not affiliated with or endorsed by NVIDIA or AMD. NVIDIA, Hopper, H100, H200, Ampere, A100, Volta, V100, Blackwell, GeForce, RTX, DGX, Rubin, Vera, NVLink and NVFP4 are trademarks of NVIDIA Corporation. AMD, Instinct, CDNA, Infinity Cache and Infinity Fabric are trademarks of Advanced Micro Devices, Inc.",
  /** Default explorer entry point. */
  defaultVariant: "h100-sxm",
} as const;

export const repoLinks = {
  issues: `${siteConfig.repo.url}/issues`,
  newIssue: (template?: string, title?: string) => {
    const params = new URLSearchParams();
    if (template) params.set("template", template);
    if (title) params.set("title", title);
    const q = params.toString();
    return `${siteConfig.repo.url}/issues/new${q ? `?${q}` : ""}`;
  },
  contributing: `${siteConfig.repo.url}/blob/main/CONTRIBUTING.md`,
  license: `${siteConfig.repo.url}/blob/main/LICENSE`,
} as const;
