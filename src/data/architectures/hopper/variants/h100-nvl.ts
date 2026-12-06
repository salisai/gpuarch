import { enabledSms, range } from "@/data/architectures/hopper/variants/enabled";
import { defineVariant } from "@/data/define";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("h100-product-page", "Product Specifications · H100 NVL"), cite("h100-nvl-datasheet")];
const brief = (locator: string) => [cite("h100-nvl-product-brief", locator)];
const sparse = "With sparsity (NVIDIA's printed figure).";

const data: VariantInput = {
  id: "h100-nvl",
  name: "H100 NVL",
  shortName: "NVL",
  architecture: "hopper",
  die: "gh100",
  status: "live",
  enabled: {
    // Same illustrative map as SXM5 (132 SMs).
    sms: enabledSms({ 0: [8], 1: [8], 2: [8], 3: [8], 4: [8], 5: [8] }),
    hbmSites: range("hbm", 6),
    memoryControllers: range("mc", 12),
    l2MB: null,
  },
  node: { template: "pcie-bridged-pairs", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 30e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 Tensor Core", value: 60e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32", value: 60e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 835e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core", value: 1671e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core", value: 1671e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp8.sparse", label: "FP8 Tensor Core", value: 3341e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 3341e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM3)", value: 94e9, unit: "bytes", provenance: "datasheet", sources: [...sheet, ...brief("Table 2")], note: "NVIDIA quotes \"94 GB\" per GPU (188 GB per pair)." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 3.9e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet, note: "The product brief lists peak memory bandwidth as 3,938 GB/s." },
    { key: "power.tdp", label: "Max TDP", value: 400, unit: "watts", provenance: "datasheet", sources: [...sheet, ...brief("Table 1")], note: "350–400 W (configurable)." },
    { key: "bandwidth.nvlink", label: "NVLink bridge", value: 600e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...sheet, ...brief("Table 6")] },
    { key: "bandwidth.pcie", label: "PCIe Gen5", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "count.nvdec", label: "NVDEC", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.nvjpg", label: "NVJPG", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.mig", label: "MIG instances (max)", value: 7, unit: "count", provenance: "datasheet", sources: sheet, note: "Up to 7 MIGs @ 12 GB each." },
    {
      key: "count.sms",
      label: "SMs enabled",
      value: 132,
      unit: "count",
      provenance: "derived",
      formula: "60 TFLOPS FP32 ÷ (256 FLOP/clk/SM × 1.785 GHz boost) ≈ 131.3 → 132 SMs (66 full TPCs)",
      sources: [...sheet, ...brief("Table 1: GPU clocks")],
      note: "NVIDIA does not publish the NVL SM count.",
    },
    { key: "capacity.l2", label: "L2 cache", value: null, unit: "bytes", provenance: "unpublished", note: "Not stated in the NVIDIA sources we could verify." },
    {
      key: "count.hbm",
      label: "HBM stacks active",
      value: 6,
      unit: "count",
      provenance: "derived",
      formula: "6,016-bit bus > 5 × 1,024-bit stacks → all 6 sites in use",
      sources: brief("Table 2: Memory bus width"),
    },
    { key: "width.memory", label: "Memory interface", value: 6016, unit: "bits", provenance: "datasheet", sources: brief("Table 2: Memory bus width") },
    { key: "clock.boost", label: "Max boost clock", value: 1785e6, unit: "hz", provenance: "datasheet", sources: brief("Table 1: GPU clocks") },
  ],
  facts: {
    formFactor: "PCIe dual-slot, air-cooled (deployed as NVLink-bridged pairs)",
    memoryType: "HBM3",
    tdp: "350–400 W (configurable)",
    mig: "Up to 7 MIGs @ 12 GB",
    interconnect: "NVLink bridge 600 GB/s · PCIe Gen5 128 GB/s",
    decoders: "7 NVDEC · 7 NVJPG",
    serverOptions: "Partner and NVIDIA-Certified Systems with 1–8 GPUs",
  },
  sources: [cite("h100-product-page"), cite("h100-nvl-product-brief"), cite("h100-nvl-datasheet")],
  notes: [
    "NVIDIA's original NVL datasheet listed figures for a pair of GPUs (188 GB, 7.8 TB/s). The current product page lists per-GPU values (94 GB, 3.9 TB/s). We show per-GPU numbers; the node view shows the pair.",
    "Illustrative: the exact disabled SMs vary from chip to chip. We use the same map as SXM5.",
  ],
};

export const h100Nvl: Variant = defineVariant(data);
