import { defineVariant } from "@/data/define";
import { enabledSms, range } from "@/data/enabled";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const t3 = (row: string) => [cite("rtx-blackwell-whitepaper", `Appendix A, Table 3: GeForce RTX 5090, ${row}`)];
const sparse = "With sparsity (Table 3 footnote 2: \"Effective TOPS / TFLOPS using the Sparsity Feature\").";
const fp32acc = "Table 3's FP32-accumulate figure, the rate that matters for training and most inference kernels.";

const data: VariantInput = {
  id: "rtx-5090",
  name: "GeForce RTX 5090",
  shortName: "RTX 5090",
  architecture: "blackwell-rtx",
  die: "gb202",
  status: "live",
  enabled: {
    // 11 GPCs, 85 TPCs, 170 SMs of 12 / 96 / 192. Illustrative: GPC 11 off, plus the last TPC of GPCs 8, 9 and 10.
    sms: enabledSms({ 8: [7], 9: [7], 10: [7], 11: [0, 1, 2, 3, 4, 5, 6, 7] }, 12, 8, 2),
    hbmSites: [],
    memoryControllers: range("mc", 16),
    l2MB: 96,
  },
  node: { template: "desktop-1-card", gpus: 1 },
  totals: [
    {
      key: "peak.fp64",
      label: "FP64",
      value: 104.8e12 / 64,
      unit: "flops",
      provenance: "derived",
      formula: "104.8 TFLOPS FP32 ÷ 64 (\"The FP64 TFLOP rate is 1/64th the TFLOP rate of FP32 operations\")",
      sources: [cite("rtx-blackwell-whitepaper", "Figure 3 note"), ...t3("Peak FP32 TFLOPS")],
    },
    { key: "peak.fp32", label: "FP32 (non-Tensor)", value: 104.8e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP32 TFLOPS (non-Tensor)") },
    { key: "peak.tf32", label: "TF32 Tensor Core", value: 104.8e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak TF32 Tensor TFLOPS") },
    { key: "peak.tf32.sparse", label: "TF32 Tensor Core", value: 209.5e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak TF32 Tensor TFLOPS"), note: sparse },
    { key: "peak.bf16", label: "BF16 Tensor Core (FP32 accumulate)", value: 209.5e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak BF16 Tensor TFLOPS with FP32 Accumulate") },
    { key: "peak.bf16.sparse", label: "BF16 Tensor Core (FP32 accumulate)", value: 419e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak BF16 Tensor TFLOPS with FP32 Accumulate"), note: sparse },
    { key: "peak.fp16", label: "FP16 Tensor Core (FP32 accumulate)", value: 209.5e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP16 Tensor TFLOPS with FP32 Accumulate"), note: `${fp32acc} With FP16 accumulate: 419 TFLOPS (838 sparse).` },
    { key: "peak.fp16.sparse", label: "FP16 Tensor Core (FP32 accumulate)", value: 419e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP16 Tensor TFLOPS with FP32 Accumulate"), note: sparse },
    { key: "peak.fp8", label: "FP8 Tensor Core (FP32 accumulate)", value: 419e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP8 Tensor TFLOPS with FP32 Accumulate"), note: `${fp32acc} With FP16 accumulate: 838 TFLOPS (1,676 sparse).` },
    { key: "peak.fp8.sparse", label: "FP8 Tensor Core (FP32 accumulate)", value: 838e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP8 Tensor TFLOPS with FP32 Accumulate"), note: sparse },
    { key: "peak.fp4", label: "FP4 Tensor Core (FP32 accumulate)", value: 1676e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP4 Tensor TFLOPS with FP32 Accumulate (FP4 AI TOPS)") },
    { key: "peak.fp4.sparse", label: "FP4 Tensor Core (FP32 accumulate)", value: 3352e12, unit: "flops", provenance: "whitepaper", sources: t3("Peak FP4 Tensor TFLOPS with FP32 Accumulate (FP4 AI TOPS)"), note: `${sparse} NVIDIA markets this as \"3,352 AI TOPS\".` },
    { key: "peak.int8", label: "INT8 Tensor Core", value: 838e12, unit: "ops", provenance: "whitepaper", sources: t3("Peak INT8 Tensor TOPS") },
    { key: "peak.int8.sparse", label: "INT8 Tensor Core", value: 1676e12, unit: "ops", provenance: "whitepaper", sources: t3("Peak INT8 Tensor TOPS"), note: sparse },
    { key: "peak.rt", label: "RT TFLOPS", value: 317.5e12, unit: "flops", provenance: "whitepaper", sources: t3("RT TFLOPS"), note: "NVIDIA's ray-tracing throughput metric; not comparable with shader or Tensor FLOPS." },
    { key: "capacity.hbm", label: "GPU memory (GDDR7)", value: 32e9, unit: "bytes", provenance: "whitepaper", sources: t3("Frame Buffer Memory Size and Type"), note: "NVIDIA quotes \"32 GB GDDR7\"." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 1.792e12, unit: "bytes_per_s", provenance: "whitepaper", sources: t3("Memory Bandwidth"), note: "28 Gbps GDDR7 on a 512-bit interface: 28 × 512 ÷ 8 = 1,792 GB/s." },
    { key: "width.memory", label: "Memory interface", value: 512, unit: "bits", provenance: "whitepaper", sources: t3("Memory Interface") },
    { key: "capacity.l2", label: "L2 cache", value: 96e6, unit: "bytes", provenance: "whitepaper", sources: [cite("rtx-blackwell-whitepaper", "GB202: \"the RTX 5090 specifically includes 96 MB of L2\""), ...t3("L2 Cache Size: 98304 KB")] },
    { key: "count.sms", label: "SMs enabled", value: 170, unit: "count", provenance: "whitepaper", sources: t3("SMs"), note: "11 GPCs and 85 TPCs are active (Table 3)." },
    { key: "clock.boost", label: "GPU boost clock", value: 2407e6, unit: "hz", provenance: "whitepaper", sources: t3("GPU Boost Clock"), note: "All peak rates in Table 3 are at this clock." },
    { key: "power.tdp", label: "Total graphics power (TGP)", value: 575, unit: "watts", provenance: "whitepaper", sources: t3("TGP (Total Graphics Power)") },
    { key: "count.rop", label: "ROPs", value: 176, unit: "count", provenance: "whitepaper", sources: t3("ROPs"), note: "11 active GPCs × 16 ROPs." },
    { key: "rate.pixel", label: "Pixel fill rate (pixels per second)", value: 423.6e9, unit: "count", provenance: "whitepaper", sources: t3("Pixel Fill-rate (Gigapixels/sec)") },
    { key: "rate.texel", label: "Texel fill rate (bilinear texels per second)", value: 1636.8e9, unit: "count", provenance: "whitepaper", sources: t3("Texel Fill-rate (Gigatexels/sec)") },
    { key: "count.nvenc", label: "NVENC (9th gen)", value: 3, unit: "count", provenance: "whitepaper", sources: t3("Video Engines") },
    { key: "count.nvdec", label: "NVDEC (6th gen)", value: 2, unit: "count", provenance: "whitepaper", sources: t3("Video Engines") },
  ],
  facts: {
    formFactor: "Graphics card (PCIe)",
    memoryType: "GDDR7, 28 Gbps",
    tdp: "575 W TGP",
    interconnect: "PCI Express Gen 5",
    decoders: "3 NVENC (9th gen) · 2 NVDEC (6th gen)",
    serverOptions: "Desktop PCs and workstations",
  },
  sources: [cite("rtx-blackwell-whitepaper")],
  notes: [
    "Illustrative: the exact disabled units vary from chip to chip. NVIDIA says the RTX 5090 has 11 GPCs, 85 TPCs and 170 SMs of GB202's 12 / 96 / 192; we fuse off GPC 11 and the last TPC of GPCs 8, 9 and 10.",
    "GeForce Tensor Core rates halve when accumulating in FP32 instead of FP16 (Table 3 lists both). The precision selector shows the FP32-accumulate figures; the FP16-accumulate ones are in the notes.",
    "FP64 is 1/64 of FP32: two FP64 cores per SM exist so FP64 code runs correctly, not for speed.",
  ],
};

export const rtx5090: Variant = defineVariant(data);
