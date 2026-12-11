import { defineVariant } from "@/data/define";
import { enabledSms, range } from "@/data/enabled";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const sheet = [cite("v100-datasheet", "V100 SXM2 column")];
const wp = (locator: string) => [cite("volta-whitepaper", locator)];
const t1 = (row: string) => wp(`Table 1: Tesla V100, ${row}`);

const data: VariantInput = {
  id: "v100-sxm2",
  name: "V100 SXM2 16GB",
  shortName: "SXM2",
  architecture: "volta",
  die: "gv100",
  status: "live",
  enabled: {
    // "The Tesla V100 accelerator uses 80 SMs" (of 84): two TPCs off. Illustrative: the last TPC of GPCs 4 and 5.
    sms: enabledSms({ 4: [6], 5: [6] }, 6, 7, 2),
    hbmSites: range("hbm", 4),
    memoryControllers: range("mc", 8),
    l2MB: 6,
  },
  node: { template: "dgx1-hybrid-cube-mesh", gpus: 8 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 7.8e12, unit: "flops", provenance: "datasheet", sources: [...sheet, ...t1("Peak FP64 TFLOPS")] },
    { key: "peak.fp32", label: "FP32", value: 15.7e12, unit: "flops", provenance: "datasheet", sources: [...sheet, ...t1("Peak FP32 TFLOPS")] },
    {
      key: "peak.fp16",
      label: "FP16 Tensor Core (mixed precision)",
      value: 125e12,
      unit: "flops",
      provenance: "datasheet",
      sources: [...sheet, ...t1("Peak Tensor TFLOPS")],
      note: "NVIDIA's \"Tensor Performance\": FP16 inputs with FP16 or FP32 accumulation. Volta Tensor Cores have no TF32, BF16, INT8 or sparsity modes.",
    },
    { key: "capacity.hbm", label: "GPU memory (HBM2)", value: 16e9, unit: "bytes", provenance: "datasheet", sources: [...sheet, ...t1("Memory Size")], note: "NVIDIA quotes \"16 GB\". A 32 GB V100 SXM2 was added later (datasheet: \"32 GB / 16 GB\"); the whitepaper and the DGX-1 V100 paper describe the 16 GB part." },
    { key: "bandwidth.hbm", label: "Memory bandwidth", value: 900e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...sheet, ...wp("HBM2 Memory Architecture: \"900 GB/sec of peak memory bandwidth across the four stacks\"")] },
    { key: "count.hbm", label: "HBM2 stacks", value: 4, unit: "count", provenance: "whitepaper", sources: wp("HBM2 Memory Architecture: \"four memory dies per HBM2 stack, and four stacks\"") },
    { key: "width.memory", label: "Memory interface", value: 4096, unit: "bits", provenance: "whitepaper", sources: t1("Memory Interface: 4096-bit HBM2") },
    { key: "capacity.l2", label: "L2 cache", value: 6e6, unit: "bytes", provenance: "whitepaper", sources: t1("L2 Cache Size: 6144 KB"), note: "Printed as 6,144 KB, the whole die's L2: V100 disables SMs but no L2." },
    { key: "count.sms", label: "SMs enabled", value: 80, unit: "count", provenance: "whitepaper", sources: wp("GV100 GPU Hardware Architecture: \"The Tesla V100 accelerator uses 80 SMs\"") },
    { key: "power.tdp", label: "Max TDP", value: 300, unit: "watts", provenance: "datasheet", sources: [...sheet, ...t1("TDP")] },
    { key: "clock.boost", label: "GPU boost clock", value: 1530e6, unit: "hz", provenance: "whitepaper", sources: t1("GPU Boost Clock"), note: "NVIDIA quotes every V100 peak at this clock (Table 1 footnote)." },
    { key: "bandwidth.nvlink", label: "NVLink 2", value: 300e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...sheet, ...wp("NVLink: \"six … 300 Gigabytes/second\"")], note: "Six links × 50 GB/s, bidirectional. In a DGX-1, each peer gets 50 or 100 GB/s of it." },
  ],
  facts: {
    formFactor: "SXM2",
    memoryType: "HBM2",
    tdp: "300 W",
    interconnect: "NVLink 2 300 GB/s · PCIe 3.0",
    serverOptions: "DGX-1 with V100 (8 GPUs, hybrid cube mesh); other NVLink servers",
  },
  sources: [cite("v100-datasheet"), cite("volta-whitepaper"), cite("dgx1-v100-whitepaper")],
  notes: [
    "Illustrative: the exact disabled SMs vary from chip to chip. NVIDIA says only that V100 uses 80 of GV100's 84 SMs; we fuse off the last TPC of GPCs 4 and 5.",
    "All V100 peaks follow from the 1,530 MHz boost clock: 80 SMs × 128 FLOP/clk × 1.53 GHz = 15.7 TFLOPS FP32, and 80 × 1,024 × 1.53 GHz = 125 TFLOPS on the Tensor Cores.",
    "NVIDIA also sells V100 PCIe (14 TFLOPS FP32, 112 TFLOPS Tensor, 250 W) and V100S PCIe (16.4 / 130 TFLOPS, 1,134 GB/s). They are not drawn here: NVIDIA does not describe a reference server for them.",
  ],
};

export const v100Sxm2: Variant = defineVariant(data);
