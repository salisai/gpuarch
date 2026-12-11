import { defineVariant } from "@/data/define";
import { enabledSms, range } from "@/data/enabled";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("h200-datasheet", "Technical Specifications · H200 NVL"), cite("h200-product-page", "Technical Specifications")];
const brief = (locator: string) => [cite("h200-nvl-product-brief", locator)];
const sparse = "With sparsity (NVIDIA's printed figure).";

const data: VariantInput = {
  id: "h200-nvl",
  name: "H200 NVL",
  shortName: "NVL",
  architecture: "hopper-h200",
  die: "gh100-h200",
  status: "live",
  enabled: {
    // Same illustrative map as H200 SXM (132 SMs).
    sms: enabledSms({ 0: [8], 1: [8], 2: [8], 3: [8], 4: [8], 5: [8] }),
    hbmSites: range("hbm", 6),
    memoryControllers: range("mc", 12),
    l2MB: null,
  },
  node: { template: "pcie-4way-bridges", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 30e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 Tensor Core", value: 60e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32", value: 60e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 835e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core", value: 1671e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core", value: 1671e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp8.sparse", label: "FP8 Tensor Core", value: 3341e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 3341e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM3e)", value: 141e9, unit: "bytes", provenance: "datasheet", sources: [...sheet, ...brief("Table 2-2: Memory size")], note: "NVIDIA quotes \"141GB\"." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 4.8e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet, note: "The product brief lists peak memory bandwidth as 4,813 GB/s." },
    { key: "power.tdp", label: "Max TDP", value: 600, unit: "watts", provenance: "datasheet", sources: [...sheet, ...brief("Table 2-1: Total board power")], note: "Up to 600 W (configurable). The product brief lists 600 W maximum (default), a 350 W power-compliance limit and a 200 W minimum." },
    { key: "bandwidth.nvlink", label: "NVLink bridge", value: 900e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...sheet, ...brief("Table 4-1: Total maximum NVLink bandwidth")], note: "2- or 4-way NVLink bridge: 900 GB/s per GPU." },
    { key: "bandwidth.pcie", label: "Host link (PCIe Gen5)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet },
    { key: "count.nvdec", label: "NVDEC", value: 7, unit: "count", provenance: "datasheet", sources: sheet },
    { key: "count.nvjpg", label: "NVJPG", value: 7, unit: "count", provenance: "datasheet", sources: sheet, note: "NVIDIA lists \"7 JPEG\" decoders." },
    { key: "count.mig", label: "MIG instances (max)", value: 7, unit: "count", provenance: "datasheet", sources: [...sheet, ...brief("§4.3: Multi-Instance GPU Support")], note: "Up to 7 MIGs @ 16.5 GB each." },
    {
      key: "count.sms",
      label: "SMs enabled",
      value: 132,
      unit: "count",
      provenance: "derived",
      formula: "60 TFLOPS FP32 ÷ (256 FLOP/clk/SM × 1.785 GHz boost) ≈ 131.3 → 132 SMs (66 full TPCs)",
      sources: [...sheet, ...brief("Table 2-1: GPU clocks")],
      note: "NVIDIA does not publish the H200 NVL SM count.",
    },
    { key: "capacity.l2", label: "L2 cache", value: null, unit: "bytes", provenance: "unpublished", note: "Not stated for H200 NVL in the NVIDIA sources we could verify." },
    {
      key: "count.hbm",
      label: "HBM stacks active",
      value: 6,
      unit: "count",
      provenance: "derived",
      formula: "6,016-bit bus > 5 × 1,024-bit stacks → all 6 sites in use",
      sources: brief("Table 2-2: Memory bus width"),
    },
    { key: "width.memory", label: "Memory interface", value: 6016, unit: "bits", provenance: "datasheet", sources: brief("Table 2-2: Memory bus width") },
    { key: "clock.boost", label: "Max boost clock", value: 1785e6, unit: "hz", provenance: "datasheet", sources: brief("Table 2-1: GPU clocks"), note: "Base clock 1,230 MHz." },
  ],
  facts: {
    formFactor: "PCIe dual-slot, air-cooled (FHFL 10.5\")",
    memoryType: "HBM3e",
    tdp: "Up to 600 W (configurable)",
    mig: "Up to 7 MIGs @ 16.5 GB",
    interconnect: "2- or 4-way NVLink bridge 900 GB/s per GPU · PCIe Gen5 128 GB/s",
    decoders: "7 NVDEC · 7 JPEG",
    serverOptions: "MGX H200 NVL partner and NVIDIA-Certified Systems with up to 8 GPUs",
  },
  sources: [cite("h200-product-page"), cite("h200-datasheet"), cite("h200-nvl-product-brief")],
  notes: [
    "Unlike H100 NVL (three bridges per pair, 600 GB/s), H200 NVL uses one wide NVLink bridge per card that joins two or four cards at 900 GB/s per GPU.",
    "Illustrative: the exact disabled SMs vary from chip to chip. We use the same map as H200 SXM.",
    "NVIDIA marks the H200 specifications \"preliminary, may be subject to change\".",
  ],
};

export const h200Nvl: Variant = defineVariant(data);
