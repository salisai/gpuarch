import { defineVariant } from "@/data/define";
import type { Variant, VariantInput } from "@/data/schema";
import { cite } from "@/data/sources";

const page = (locator = "Specifications · Rubin GPU column") => [cite("vera-rubin-nvl72-page", locator)];
const blog = (locator: string) => [cite("rubin-gpu-blog", locator)];
const platform = (locator: string) => [cite("rubin-platform-blog", locator)];
const dense = "Dense (product page footnote 3).";

/** All 224 SMs: the die file defines 8 GPCs holding 30, 30, 26, 26 | 26, 26, 30, 30 SMs. */
const SMS_PER_GPC = [30, 30, 26, 26, 26, 26, 30, 30];
const allSms = SMS_PER_GPC.flatMap((n, g) => Array.from({ length: n }, (_, s) => `die-${g < 4 ? 0 : 1}/gpc-${g}/sm-${s}`));

const data: VariantInput = {
  id: "rubin-nvl72",
  name: "Rubin (Vera Rubin NVL72)",
  shortName: "NVL72",
  architecture: "rubin",
  die: "rubin",
  status: "live",
  enabled: {
    sms: allSms,
    hbmSites: Array.from({ length: 8 }, (_, i) => `hbm-${i}`),
    memoryControllers: Array.from({ length: 8 }, (_, i) => `mc-${i}`),
    l2MB: null,
  },
  node: { template: "vera-rubin-nvl72", gpus: 72 },
  totals: [
    { key: "peak.fp64", label: "FP64", value: 33e12, unit: "flops", provenance: "datasheet", sources: [...page(), ...platform("Table 3: FP64 vector")] },
    { key: "peak.fp32", label: "FP32", value: 130e12, unit: "flops", provenance: "datasheet", sources: [...page(), ...platform("Table 3: FP32 vector")] },
    { key: "peak.tf32", label: "TF32 Tensor Core", value: 2e15, unit: "flops", provenance: "datasheet", sources: page(), note: dense },
    { key: "peak.bf16", label: "BF16 Tensor Core", value: 4e15, unit: "flops", provenance: "datasheet", sources: page(), note: `${dense} NVIDIA lists FP16/BF16 together.` },
    { key: "peak.fp16", label: "FP16 Tensor Core", value: 4e15, unit: "flops", provenance: "datasheet", sources: page(), note: `${dense} NVIDIA lists FP16/BF16 together.` },
    { key: "peak.fp8", label: "FP8 Tensor Core", value: 17.5e15, unit: "flops", provenance: "datasheet", sources: page(), note: `${dense} NVIDIA lists "FP8/FP6 Training".` },
    { key: "peak.fp4", label: "NVFP4 Tensor Core", value: 35e15, unit: "flops", provenance: "datasheet", sources: [...page(), ...platform("Table 2: NVFP4 training")], note: `${dense} NVIDIA's "NVFP4 Training" figure.` },
    {
      key: "peak.fp4.sparse",
      label: "NVFP4 Tensor Core",
      value: 50e15,
      unit: "flops",
      provenance: "datasheet",
      sources: [...page(), ...platform("Table 2: NVFP4 inference"), ...blog("Figure 2")],
      note: "NVIDIA's \"NVFP4 Inference\" figure. The product page marks it \"Sparse specification\"; the platform blog calls it \"Transformer Engine compute\". It is not 2 × the dense figure.",
    },
    {
      key: "emul.fp32",
      label: "FP32 via Tensor Core emulation",
      value: 400e12,
      unit: "flops",
      provenance: "whitepaper",
      sources: platform("Table 3: FP32 matrix"),
      note: "\"Peak performance using Tensor Core-based emulation algorithms\"; not native FP32.",
    },
    {
      key: "emul.fp64",
      label: "FP64 via Tensor Core emulation",
      value: 200e12,
      unit: "flops",
      provenance: "whitepaper",
      sources: platform("Table 3: FP64 matrix"),
      note: "\"Peak performance using Tensor Core-based emulation algorithms\"; not native FP64.",
    },
    { key: "capacity.hbm", label: "GPU memory (HBM4)", value: 288e9, unit: "bytes", provenance: "datasheet", sources: [...page(), ...blog("How does Rubin GPU architecture support agentic workloads?")], note: "NVIDIA quotes \"288 GB\"." },
    {
      key: "bandwidth.hbm",
      label: "Memory bandwidth",
      value: 22e12,
      unit: "bytes_per_s",
      provenance: "whitepaper",
      sources: [...blog("How does Rubin GPU architecture support agentic workloads?"), ...blog("Figure 2"), cite("rubin-press")],
      note: "Peak (\"up to 22 TB/s\"). NVIDIA's NVL72 spec table lists 19.2 TB/s per GPU for an at-scale AI factory with DSX MaxLPS.",
    },
    {
      key: "count.hbm",
      label: "HBM4 stacks",
      value: 8,
      unit: "count",
      provenance: "derived",
      formula: "8 HBM controller blocks in NVIDIA's block diagram; 288 GB ÷ 8 = 36 GB per 12-Hi stack",
      sources: [...blog("Figure 2"), cite("wccftech-rubin", "eight 12-Hi stacks")],
      note: "NVIDIA states 12-Hi stacks but not how many; Wccftech reports eight.",
    },
    { key: "width.memory", label: "Memory interface", value: null, unit: "bits", provenance: "unpublished", note: "NVIDIA says HBM4 doubles the interface width of HBM3e but gives no bus width; Wccftech reports 4,096 bits per die." },
    { key: "capacity.l2", label: "L2 cache", value: null, unit: "bytes", provenance: "unpublished", note: "NVIDIA describes a large L2 (four blocks in the diagram) without a size." },
    { key: "count.sms", label: "SMs", value: 224, unit: "count", provenance: "whitepaper", sources: [...platform("Rubin GPU: \"integrates 224 Streaming Multiprocessors\""), ...blog("Figure 2")], note: "Figure 2 caption: \"Rubin GPUs contain up to 224 SMs … Available SM count and HBM varies by SKU.\" NVIDIA does not state a different count for the NVL72 GPU." },
    { key: "bandwidth.nvlink", label: "NVLink 6", value: 3.6e12, unit: "bytes_per_s", provenance: "whitepaper", sources: [...blog("NVLink 6"), ...platform("Table 4"), cite("rubin-press")], note: "Bidirectional, to the NVLink Switch. The NVL72 spec table lists 3 TB/s per GPU for an at-scale AI factory (DSX MaxLPS)." },
    { key: "bandwidth.c2c", label: "NVLink-C2C (to Vera)", value: 1.8e12, unit: "bytes_per_s", provenance: "datasheet", sources: [...page("Specifications: NVLink-C2C Bandwidth"), ...platform("Table 4")], note: "Per superchip (one Vera CPU, two Rubin GPUs)." },
    { key: "bandwidth.pcie", label: "Host link (PCIe Gen6 x16)", value: 256e9, unit: "bytes_per_s", provenance: "whitepaper", sources: blog("Figure 2") },
    { key: "bandwidth.network", label: "Scale-out networking per GPU", value: 0.45e12, unit: "bytes_per_s", provenance: "datasheet", sources: page(), note: "Bidirectional (product page footnote 4); ConnectX-9 SuperNICs." },
    { key: "power.tdp", label: "Max TDP", value: null, unit: "watts", provenance: "unpublished", note: "NVIDIA does not publish a per-GPU power figure for Rubin." },
    { key: "clock.boost", label: "Max boost clock", value: null, unit: "hz", provenance: "unpublished" },
  ],
  facts: {
    formFactor: "Rubin GPU package on a Vera Rubin superchip (1 Vera CPU + 2 Rubin GPUs), liquid-cooled compute tray",
    memoryType: "HBM4",
    tdp: "Not published per GPU",
    interconnect: "NVLink 6 3.6 TB/s · NVLink-C2C 1.8 TB/s · PCIe Gen6 x16",
    decoders: "NV-DEC (count not published)",
    serverOptions: "Vera Rubin NVL72 rack: 72 Rubin GPUs, 36 Vera CPUs",
  },
  sources: [cite("vera-rubin-nvl72-page"), cite("rubin-gpu-blog"), cite("rubin-platform-blog"), cite("rubin-press"), cite("dgx-vr-guide"), cite("vr-tuning-guide"), cite("vr-ref-arch")],
  notes: [
    "Illustrative: NVIDIA has not published how the 224 SMs split across the 8 GPCs. We draw 30, 30, 26, 26 SMs per die, a third-party reading (Wccftech) of NVIDIA's block diagram; which GPCs are the larger ones is our choice.",
    "NVIDIA has not published Rubin's SM internals. Each SM shows only its 4 Tensor Cores (896 ÷ 224) and the units every NVIDIA SM has; their sizes and counts are marked not published.",
    "Peak figures are NVIDIA's architectural peaks. The NVL72 spec table quotes 19.2 TB/s HBM4 and 3 TB/s NVLink per GPU for an at-scale AI factory with DSX MaxLPS power management.",
  ],
};

export const rubinNvl72: Variant = defineVariant(data);
