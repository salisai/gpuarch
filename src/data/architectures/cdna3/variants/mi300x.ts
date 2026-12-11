import { CUS_PER_XCD, XCDS_PER_IOD } from "@/data/architectures/cdna3/die-mi300x";
import { defineVariant } from "@/data/define";
import { range } from "@/data/enabled";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("mi300x-datasheet", "Specifications / peak theoretical performance"), cite("cdna3-whitepaper", "Table 2: MI300X GPU column")];
const wp = (locator: string) => [cite("cdna3-whitepaper", locator)];
const ds = (locator: string) => [cite("mi300x-datasheet", locator)];
const sparse = "With sparsity (AMD's printed figure).";

/**
 * Illustrative: AMD states 38 of each XCD's 40 CUs are active but not which two are disabled.
 * We disable the last two (cu-38, cu-39) of every XCD.
 */
function enabledCus(): string[] {
  const out: string[] = [];
  for (let iod = 0; iod < 4; iod++)
    for (let k = 0; k < XCDS_PER_IOD; k++)
      for (let c = 0; c < CUS_PER_XCD - 2; c++) out.push(`iod-${iod}/xcd-${iod * XCDS_PER_IOD + k}/cu-${c}`);
  return out;
}

const data: VariantInput = {
  id: "mi300x",
  name: "AMD Instinct MI300X",
  shortName: "MI300X",
  architecture: "cdna3",
  die: "mi300x",
  status: "live",
  enabled: {
    sms: enabledCus(),
    hbmSites: range("hbm", 8),
    memoryControllers: range("hbm-if", 4),
    l2MB: 32,
  },
  node: { template: "mi300x-platform-8", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64 vector", value: 81.7e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp64tc", label: "FP64 matrix", value: 163.4e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32", label: "FP32 vector", value: 163.4e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp32m", label: "FP32 matrix", value: 163.4e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32", label: "TF32 matrix", value: 653.7e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.tf32.sparse", label: "TF32 matrix", value: 1307.4e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.bf16", label: "BF16 matrix", value: 1307.4e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.bf16.sparse", label: "BF16 matrix", value: 2614.9e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp16", label: "FP16 matrix", value: 1307.4e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp16.sparse", label: "FP16 matrix", value: 2614.9e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.fp8", label: "FP8 matrix", value: 2614.9e12, unit: "flops", provenance: "datasheet", sources: sheet },
    { key: "peak.fp8.sparse", label: "FP8 matrix", value: 5229.8e12, unit: "flops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "peak.int8", label: "INT8 matrix", value: 2614.9e12, unit: "ops", provenance: "datasheet", sources: sheet },
    { key: "peak.int8.sparse", label: "INT8 matrix", value: 5229.8e12, unit: "ops", provenance: "datasheet", sources: sheet, note: sparse },
    { key: "capacity.hbm", label: "GPU memory (HBM3)", value: 192e9, unit: "bytes", provenance: "datasheet", sources: sheet, note: "AMD quotes \"192 GB\": 8 stacks × 24 GB (white paper)." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 5.3e12, unit: "bytes_per_s", provenance: "datasheet", sources: sheet, note: "Printed as 5.3 TB/s peak theoretical; 8,192 bits × 5.2 GT/s ÷ 8 = 5.32 TB/s." },
    { key: "count.hbm", label: "HBM3 stacks", value: 8, unit: "count", provenance: "whitepaper", sources: wp("Introduction: \"8 stacks of high-bandwidth memory\"") },
    { key: "width.memory", label: "Memory interface", value: 8192, unit: "bits", provenance: "datasheet", sources: [...ds("Specifications: Memory interface"), ...wp("Table 2: \"1024-bits x 8 Stacks\"")] },
    { key: "capacity.l2", label: "L2 cache (8 × 4 MB)", value: 32e6, unit: "bytes", provenance: "whitepaper", sources: [cite("rocm-gpu-specs", "L2 Cache (MiB): \"32 (4 per XCD)\""), ...wp("Memory hierarchy")], note: "One 4 MB L2 per XCD; AMD writes MB for MiB." },
    { key: "capacity.infinity-cache", label: "Infinity Cache (last level)", value: 256e6, unit: "bytes", provenance: "datasheet", sources: [...ds("Specifications: AMD Infinity Cache (last level) 256 MB"), cite("rocm-gpu-specs", "L3 Cache (MiB): 256")] },
    { key: "bandwidth.fabric", label: "Infinity Fabric (7 × 128 GB/s)", value: 896e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...ds("Specifications: Scale-up Infinity Fabric Links \"7x 128 GB/s\""), ...wp("Table 2: P2P peak aggregate I/O bandwidth 896 GB/s")] },
    { key: "bandwidth.pcie", label: "Host link (PCIe Gen5)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: ds("Specifications: I/O to host CPU \"PCIe Gen 5 x16 (128 GB/s)\"") },
    { key: "bandwidth.io", label: "Total peak aggregate I/O", value: 1024e9, unit: "bytes_per_s", provenance: "whitepaper", sources: wp("Table 2: Total peak aggregate I/O bandwidth"), note: "896 GB/s Infinity Fabric + 128 GB/s PCIe." },
    { key: "power.tdp", label: "Max board power (TBP)", value: 750, unit: "watts", provenance: "datasheet", sources: ds("Specifications: Maximum TBP 750W") },
    { key: "clock.boost", label: "Peak engine clock", value: 2100e6, unit: "hz", provenance: "datasheet", sources: ds("Specifications: Peak engine clock 2100 MHz") },
    { key: "count.sms", label: "Compute Units enabled", value: 304, unit: "count", provenance: "datasheet", sources: [...ds("Specifications: GPU compute units 304"), cite("rocm-gpu-specs", "Compute Units: \"304 (38 per XCD)\"")] },
    { key: "count.decoders", label: "Video decoder groups", value: 4, unit: "count", provenance: "datasheet", sources: ds("Decoders and virtualization"), note: "HEVC/H.265, AVC/H.264, VP9 and AV1." },
    { key: "count.jpeg", label: "JPEG/MJPEG decode cores", value: 32, unit: "count", provenance: "datasheet", sources: ds("Decoders and virtualization: \"32 cores, 8 cores per group\"") },
    { key: "count.partitions", label: "GPU partitions (max)", value: 8, unit: "count", provenance: "datasheet", sources: [...ds("Virtualization support: \"SR-IOV, up to 8 partitions\""), ...wp("Spatial partitioning: one per XCD")], note: "One per XCD; memory separately as NPS1 or NPS4." },
  ],
  facts: {
    formFactor: "OAM module",
    memoryType: "HBM3",
    tdp: "750 W",
    partitions: "Up to 8 partitions (SR-IOV), one per XCD",
    interconnect: "Infinity Fabric 7 × 128 GB/s · PCIe Gen5 x16 128 GB/s",
    decoders: "4 video decoder groups · 32 JPEG/MJPEG cores",
    serverOptions: "AMD Instinct MI300X Platform: 8 OAMs on a UBB 2.0 baseboard",
  },
  sources: [cite("mi300x-datasheet"), cite("mi300x-platform-datasheet"), cite("cdna3-whitepaper"), cite("rocm-gpu-specs"), cite("rocm-mi300-microarch"), cite("hip-hardware")],
  notes: [
    "The MI300X is one GPU built from 12 chiplets: 8 XCDs (compute) stacked on 4 IODs (cache, memory and I/O). Software sees a single device unless it is partitioned.",
    "Illustrative: AMD states 38 of each XCD's 40 CUs are active, but not which two are disabled, nor which XCD sits on which IOD. We disable the last two CUs of every XCD and number XCDs in pairs per IOD.",
    "AMD prints both dense and \"with sparsity\" figures for every matrix format, so both are datasheet values. FP64 and FP32 have separate vector and matrix peaks.",
  ],
};

export const mi300x: Variant = defineVariant(data);
