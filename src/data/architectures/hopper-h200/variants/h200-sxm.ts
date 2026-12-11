import { defineVariant } from "@/data/define";
import { enabledSms, range } from "@/data/enabled";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("h200-datasheet", "Technical Specifications · H200 SXM"), cite("h200-product-page", "Technical Specifications")];
const gtc = (locator: string) => [cite("gtc24-cuda-optimization", locator)];
const sparse = "With sparsity (NVIDIA's printed figure).";
const prelim = "NVIDIA marks the H200 specifications \"preliminary, may be subject to change\".";

const data: VariantInput = {
  id: "h200-sxm",
  name: "H200 SXM",
  shortName: "SXM",
  architecture: "hopper-h200",
  die: "gh100-h200",
  status: "live",
  enabled: {
    // Same illustrative map as H100 SXM5: tpc-8 fused off in gpc-0 … gpc-5 → 132 SMs.
    sms: enabledSms({ 0: [8], 1: [8], 2: [8], 3: [8], 4: [8], 5: [8] }),
    hbmSites: range("hbm", 6),
    memoryControllers: range("mc", 12),
    l2MB: 50,
  },
  node: { template: "hgx-h200-8-nvswitch", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 34e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 Tensor Core", value: 67e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32", value: 67e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 989e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core", value: 1979e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core", value: 1979e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp8.sparse", label: "FP8 Tensor Core", value: 3958e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 3958e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM3e)", value: 141e9, unit: "bytes", provenance: "datasheet", sources: sheet, note: "NVIDIA quotes \"141GB\"." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 4.8e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "power.tdp", label: "Max TDP", value: 700, unit: "watts", provenance: "datasheet", sources: sheet, note: "Up to 700 W (configurable)." },
    { key: "bandwidth.nvlink", label: "NVLink", value: 900e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "bandwidth.pcie", label: "Host link (PCIe Gen5)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "count.nvdec", label: "NVDEC", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.nvjpg", label: "NVJPG", value: 7, unit: "count", provenance: "datasheet", sources: sheet, note: "NVIDIA lists \"7 JPEG\" decoders." },
    { key: "count.mig", label: "MIG instances (max)", value: 7, unit: "count", provenance: "datasheet", sources: [...sheet, cite("mig-guide-profiles", "Table: GPU Instance Profiles on H200")], note: "Up to 7 MIGs @ 18 GB each." },
    { key: "count.sms", label: "SMs enabled", value: 132, unit: "count", provenance: "whitepaper", sources: gtc("Slide 4: GPU Overview, NVIDIA H200 SXM"), note: "Stated in NVIDIA's GTC 2024 CUDA optimization talk; the datasheet does not list SMs." },
    { key: "capacity.l2", label: "L2 cache", value: 50e6, unit: "bytes", provenance: "whitepaper", sources: gtc("Slide 4: GPU Overview; slide 44: Memory Hierarchy"), note: "Printed as \"50 MB L2\" (slide 4) and \"L2 Cache (50 MiB)\" (slide 44)." },
    {
      key: "count.hbm",
      label: "HBM stacks active",
      value: 6,
      unit: "count",
      provenance: "derived",
      formula: "Same 141 GB of HBM3e at 4.8 TB/s as H200 NVL, whose 6,016-bit bus exceeds 5 × 1,024-bit stacks → all 6 sites in use",
      sources: [...sheet, cite("h200-nvl-product-brief", "Table 2-2: Memory bus width")],
      note: "NVIDIA does not publish the H200 SXM stack count or bus width.",
    },
    { key: "width.memory", label: "Memory interface", value: null, unit: "bits", provenance: "unpublished", note: "Not stated for H200 SXM in the NVIDIA sources we could verify (H200 NVL: 6,016 bits)." },
    { key: "clock.boost", label: "Max boost clock", value: null, unit: "hz", provenance: "unpublished", note: "Not stated for H200 SXM in the NVIDIA sources we could verify." },
  ],
  facts: {
    formFactor: "SXM",
    memoryType: "HBM3e",
    tdp: "Up to 700 W (configurable)",
    mig: "Up to 7 MIGs @ 18 GB",
    interconnect: "NVLink 900 GB/s · PCIe Gen5 128 GB/s",
    decoders: "7 NVDEC · 7 JPEG",
    serverOptions: "HGX H200 partner and NVIDIA-Certified Systems with 4 or 8 GPUs; DGX H200 with 8 GPUs",
  },
  sources: [cite("h200-product-page"), cite("h200-datasheet"), cite("gtc24-cuda-optimization"), cite("hgx-ai-factory-components"), cite("dgx-h100-guide")],
  notes: [
    "H200 SXM uses the Hopper compute of H100 SXM5 (132 SMs, the same printed peaks) with 141 GB of HBM3e at 4.8 TB/s. We draw the GH100 die topology NVIDIA published for H100.",
    "Illustrative: the exact disabled SMs vary from chip to chip. We use the same map as H100 SXM5.",
    prelim,
  ],
};

export const h200Sxm: Variant = defineVariant(data);
