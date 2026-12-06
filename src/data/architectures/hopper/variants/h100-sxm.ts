import { enabledSms, range } from "@/data/architectures/hopper/variants/enabled";
import { defineVariant } from "@/data/define";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("h100-product-page", "Product Specifications"), cite("h100-datasheet")];
const sparse = "With sparsity (NVIDIA's printed figure).";

const data: VariantInput = {
  id: "h100-sxm",
  name: "H100 SXM5",
  shortName: "SXM5",
  architecture: "hopper",
  die: "gh100",
  status: "live",
  enabled: {
    // tpc-8 fused off in gpc-0 … gpc-5 → 16,16,16,16,16,16,18,18 = 132 SMs
    sms: enabledSms({ 0: [8], 1: [8], 2: [8], 3: [8], 4: [8], 5: [8] }),
    hbmSites: range("hbm", 5),
    memoryControllers: range("mc", 10),
    l2MB: 50,
  },
  node: { template: "hgx-8-nvswitch", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 34e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 Tensor Core", value: 67e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32", value: 67e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 989e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core", value: 1979e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core", value: 1979e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp8.sparse", label: "FP8 Tensor Core", value: 3958e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 3958e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM3)", value: 80e9, unit: "bytes", provenance: "datasheet", sources: sheet, note: "NVIDIA quotes \"80 GB\"." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 3.35e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "power.tdp", label: "Max TDP", value: 700, unit: "watts", provenance: "datasheet", sources: sheet, note: "Up to 700 W (configurable)." },
    { key: "bandwidth.nvlink", label: "NVLink", value: 900e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "bandwidth.pcie", label: "PCIe Gen5", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "count.nvdec", label: "NVDEC", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.nvjpg", label: "NVJPG", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.mig", label: "MIG instances (max)", value: 7, unit: "count", provenance: "datasheet", sources: sheet, note: "Up to 7 MIGs @ 10 GB each." },
    { key: "count.sms", label: "SMs enabled", value: 132, unit: "count", provenance: "whitepaper", sources: [cite("hopper-in-depth", "SXM5 units list")] },
    { key: "capacity.l2", label: "L2 cache", value: 50e6, unit: "bytes", provenance: "whitepaper", sources: [cite("hopper-in-depth", "SXM5 units list")] },
    { key: "count.hbm", label: "HBM stacks active", value: 5, unit: "count", provenance: "whitepaper", sources: [cite("hopper-in-depth", "SXM5 units list")] },
    { key: "width.memory", label: "Memory interface", value: 5120, unit: "bits", provenance: "whitepaper", sources: [cite("hopper-in-depth", "Table 3: Memory Interface")] },
    { key: "clock.boost", label: "Max boost clock", value: null, unit: "hz", provenance: "unpublished", note: "hopper-in-depth lists the H100 boost clock as \"Not finalized\"; the final figure is not in the sources we could verify." },
  ],
  facts: {
    formFactor: "SXM5",
    memoryType: "HBM3",
    tdp: "Up to 700 W (configurable)",
    mig: "Up to 7 MIGs @ 10 GB",
    interconnect: "NVLink 900 GB/s · PCIe Gen5 128 GB/s",
    decoders: "7 NVDEC · 7 NVJPG",
    serverOptions: "HGX H100 partner systems with 4 or 8 GPUs; DGX H100 with 8 GPUs",
  },
  sources: [cite("h100-product-page"), cite("h100-datasheet"), cite("hopper-in-depth"), cite("dgx-h100-guide")],
  notes: [
    "The SXM5 module plugs into an HGX baseboard: eight GPUs share four NVSwitch chips.",
    "Illustrative: the exact disabled SMs vary from chip to chip. We fuse off the last TPC of GPCs 0–5.",
  ],
};

export const h100Sxm: Variant = defineVariant(data);
