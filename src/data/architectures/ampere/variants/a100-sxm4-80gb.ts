import { defineVariant } from "@/data/define";
import { enabledSms, range } from "@/data/enabled";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("a100-datasheet", "A100 80GB SXM column"), cite("a100-product-page", "Specifications")];
const wp = (locator: string) => [cite("ampere-whitepaper", locator)];
const sparse = "With sparsity (NVIDIA's printed figure).";
const launchPart =
  "Stated in the whitepaper for the A100 implementation of GA100, published with the 40 GB launch part. NVIDIA's 80 GB documents do not restate it; the 80 GB SXM4 has the same 108 SMs and the same peak rates.";

const data: VariantInput = {
  id: "a100-sxm4-80gb",
  name: "A100 SXM4 80GB",
  shortName: "SXM4 80GB",
  architecture: "ampere",
  die: "ga100",
  status: "live",
  enabled: {
    // "7 GPCs, 7 or 8 TPCs/GPC … 108 SMs": GPC 7 fused off; GPCs 5 and 6 lose their last TPC.
    // 16 × 5 + 14 × 2 = 108 SMs (54 TPCs).
    sms: enabledSms({ 5: [7], 6: [7], 7: [0, 1, 2, 3, 4, 5, 6, 7] }, 8, 8, 2),
    hbmSites: range("hbm", 5),
    memoryControllers: range("mc", 10),
    l2MB: 40,
  },
  node: { template: "hgx-a100-8-nvswitch", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 9.7e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 Tensor Core", value: 19.5e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32", value: 19.5e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32", label: "TF32 Tensor Core", value: 156e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 312e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16", label: "BF16 Tensor Core", value: 312e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core", value: 624e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16", label: "FP16 Tensor Core", value: 312e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core", value: 624e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8", label: "INT8 Tensor Core", value: 624e12, unit: "ops", provenance: "datasheet", sources: sheet },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 1248e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM2e)", value: 80e9, unit: "bytes", provenance: "datasheet", sources: sheet, note: "NVIDIA quotes \"80GB\"." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 2.039e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet, note: "Printed as 2,039 GB/s." },
    { key: "power.tdp", label: "Max TDP", value: 400, unit: "watts", provenance: "datasheet", sources: sheet, note: "400 W standard configuration; the HGX A100-80GB custom thermal solution (CTS) SKU supports up to 500 W (product page footnote)." },
    { key: "bandwidth.nvlink", label: "NVLink", value: 600e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "bandwidth.pcie", label: "Host link (PCIe Gen4)", value: 64e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "count.nvdec", label: "NVDEC", value: 5, unit: "count", provenance: "whitepaper", sources: wp("NVDEC for DL: \"5 NVDECs in A100\"") },
    { key: "count.nvjpg", label: "NVJPG", value: 1, unit: "count", provenance: "whitepaper", sources: wp("NVJPG Decode for DL Training"), note: "One JPEG decode engine with five cores." },
    { key: "count.ofa", label: "Optical Flow Accelerator", value: 1, unit: "count", provenance: "whitepaper", sources: wp("Optical Flow Accelerator") },
    { key: "count.mig", label: "MIG instances (max)", value: 7, unit: "count", provenance: "datasheet", sources: sheet, note: "Up to 7 MIGs @ 10 GB each." },
    { key: "count.sms", label: "SMs enabled", value: 108, unit: "count", provenance: "whitepaper", sources: wp("A100 GPU hardware architecture: \"7 GPCs, 7 or 8 TPCs/GPC … 108 SMs\""), note: launchPart },
    { key: "capacity.l2", label: "L2 cache", value: 40e6, unit: "bytes", provenance: "whitepaper", sources: wp("A100 L2 Cache; Table 4: 40960 KB"), note: "NVIDIA calls it 40 MB; Table 4 prints 40,960 KB." },
    { key: "count.hbm", label: "HBM stacks active", value: 5, unit: "count", provenance: "whitepaper", sources: wp("A100 GPU hardware architecture: \"5 HBM2 stacks, 10 512-bit Memory Controllers\""), note: `${launchPart} 80 GB ÷ 5 stacks = 16 GB per stack.` },
    { key: "width.memory", label: "Memory interface", value: 5120, unit: "bits", provenance: "whitepaper", sources: wp("Table 4: Memory Interface"), note: launchPart },
    { key: "clock.boost", label: "Max boost clock", value: 1410e6, unit: "hz", provenance: "whitepaper", sources: wp("Table 4: GPU Boost Clock"), note: `${launchPart} The datasheet's 19.5 TFLOPS FP32 implies the same clock.` },
  ],
  facts: {
    formFactor: "SXM4",
    memoryType: "HBM2e",
    tdp: "400 W (up to 500 W with custom thermal solution)",
    mig: "Up to 7 MIGs @ 10 GB",
    interconnect: "NVLink 600 GB/s · PCIe Gen4 64 GB/s",
    decoders: "5 NVDEC · 1 NVJPG (5-core) · 1 Optical Flow Accelerator",
    serverOptions: "HGX A100 partner systems with 4, 8 or 16 GPUs; DGX A100 with 8 GPUs",
  },
  sources: [cite("a100-datasheet"), cite("a100-product-page"), cite("ampere-whitepaper"), cite("ampere-in-depth"), cite("dgx-a100-guide")],
  notes: [
    "The SXM4 module plugs into an HGX A100 baseboard: eight GPUs share six second-generation NVSwitch chips.",
    "Illustrative: the exact disabled SMs vary from chip to chip. NVIDIA says A100 has 7 active GPCs with 7 or 8 TPCs each; we fuse off GPC 7 and the last TPC of GPCs 5 and 6.",
    "Unlike H100, NVIDIA prints both dense and sparse Tensor Core figures for A100, so both are datasheet values.",
  ],
};

export const a100Sxm4: Variant = defineVariant(data);
