import { enabledSms, range } from "@/data/architectures/hopper/variants/enabled";
import { defineVariant } from "@/data/define";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("h100-datasheet", "PCIe column")];
const sparse = "With sparsity (NVIDIA's printed figure).";

const data: VariantInput = {
  id: "h100-pcie",
  name: "H100 PCIe",
  shortName: "PCIe",
  architecture: "hopper",
  die: "gh100",
  status: "live",
  enabled: {
    // tpc-7 and tpc-8 fused off in gpc-0 … gpc-6, plus tpc-8 in gpc-7 → 14 × 7 + 16 = 114 SMs
    sms: enabledSms({ 0: [7, 8], 1: [7, 8], 2: [7, 8], 3: [7, 8], 4: [7, 8], 5: [7, 8], 6: [7, 8], 7: [8] }),
    hbmSites: range("hbm", 5),
    memoryControllers: range("mc", 10),
    l2MB: 50,
  },
  node: { template: "pcie-bridged-pairs", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 26e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 Tensor Core", value: 51e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32", value: 51e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 756e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core", value: 1513e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core", value: 1513e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp8.sparse", label: "FP8 Tensor Core", value: 3026e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 3026e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM2e)", value: 80e9, unit: "bytes", provenance: "datasheet", sources: sheet, note: "NVIDIA quotes \"80 GB\"." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 2e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "power.tdp", label: "Max TDP", value: 350, unit: "watts", provenance: "datasheet", sources: sheet, note: "300–350 W (configurable)." },
    { key: "bandwidth.nvlink", label: "NVLink bridge", value: 600e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "bandwidth.pcie", label: "PCIe Gen5", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "count.nvdec", label: "NVDEC", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.nvjpg", label: "NVJPG", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.mig", label: "MIG instances (max)", value: 7, unit: "count", provenance: "datasheet", sources: sheet, note: "Up to 7 MIGs @ 10 GB each." },
    { key: "count.sms", label: "SMs enabled", value: 114, unit: "count", provenance: "whitepaper", sources: [cite("hopper-in-depth", "PCIe units list")] },
    { key: "capacity.l2", label: "L2 cache", value: 50e6, unit: "bytes", provenance: "whitepaper", sources: [cite("hopper-in-depth", "PCIe units list")] },
    { key: "count.hbm", label: "HBM stacks active", value: 5, unit: "count", provenance: "whitepaper", sources: [cite("hopper-in-depth", "PCIe units list")] },
    { key: "width.memory", label: "Memory interface", value: 5120, unit: "bits", provenance: "whitepaper", sources: [cite("hopper-in-depth", "Table 3: Memory Interface")] },
    { key: "clock.boost", label: "Max boost clock", value: null, unit: "hz", provenance: "unpublished", note: "hopper-in-depth lists the H100 boost clock as \"Not finalized\"; the final figure is not in the sources we could verify." },
  ],
  facts: {
    formFactor: "PCIe dual-slot, air-cooled",
    memoryType: "HBM2e",
    tdp: "300–350 W (configurable)",
    mig: "Up to 7 MIGs @ 10 GB",
    interconnect: "NVLink bridge 600 GB/s · PCIe Gen5 128 GB/s",
    decoders: "7 NVDEC · 7 NVJPG",
    serverOptions: "Partner and NVIDIA-Certified Systems with 1–8 GPUs",
  },
  sources: [cite("h100-datasheet"), cite("hopper-in-depth")],
  notes: [
    "NVIDIA's architecture write-up says the PCIe part has \"7 or 8 GPCs\" active. We draw all 8 GPCs and fuse whole TPCs.",
    "Illustrative: the exact disabled SMs vary from chip to chip. We fuse off the last two TPCs of GPCs 0–6 and the last TPC of GPC 7.",
  ],
};

export const h100Pcie: Variant = defineVariant(data);
