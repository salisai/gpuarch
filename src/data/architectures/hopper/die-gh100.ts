import { defineDie } from "@/data/define";
import type { Die, DieInput, DieNodeInput, MetricInput, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * Full GH100 topology (DATA_H100 §3). Geometry is hand-tuned to resemble NVIDIA's
 * published block diagrams: GPCs in two rows of four with the L2 band between them,
 * HBM stacks on the left and right edges, NVLink along the bottom, PCIe at the top.
 */

const KB = 1024;
const MB = 1e6;

const wp = (locator?: string) => [cite("hopper-in-depth", locator), cite("hopper-whitepaper")];
const cuda = (locator?: string) => [cite("cuda-guide-cc90", locator)];

const count = (key: string, label: string, value: number, sources: MetricInput["sources"], provenance: MetricInput["provenance"] = "whitepaper"): MetricInput => ({
  key,
  label,
  value,
  unit: "count",
  provenance,
  sources,
});

/* ------------------------------- SMSP ---------------------------------- */

function smsp(i: number): DieNodeInput {
  return {
    id: `smsp-${i}`,
    kind: "smsp",
    label: `SMSP ${i}`,
    shortLabel: `P${i}`,
    zoomable: true,
    unitDoc: "smsp",
    metrics: [
      count("count.fp32", "FP32 cores", 32, [cite("hopper-whitepaper", "SM diagram")]),
      count("count.int32", "INT32 cores", 16, [cite("hopper-whitepaper", "SM diagram")]),
      count("count.fp64", "FP64 cores", 16, [cite("hopper-whitepaper", "SM diagram")]),
      count("count.tensor", "Tensor Cores (4th gen)", 1, [cite("hopper-whitepaper", "SM diagram")]),
      { key: "capacity.rf", label: "Register file", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: [cite("hopper-whitepaper", "SM diagram")], note: "16,384 × 32-bit registers" },
    ],
    layout: {
      type: "absolute",
      size: { w: 220, h: 330 },
      boxes: {
        icache: { x: 0, y: 0, w: 220, h: 22 },
        scheduler: { x: 0, y: 28, w: 220, h: 24 },
        dispatch: { x: 0, y: 58, w: 220, h: 24 },
        "register-file": { x: 0, y: 88, w: 220, h: 46 },
        int32: { x: 0, y: 142, w: 40, h: 128 },
        fp32: { x: 46, y: 142, w: 76, h: 128 },
        fp64: { x: 128, y: 142, w: 40, h: 128 },
        "tensor-core": { x: 174, y: 142, w: 46, h: 128 },
        ldst: { x: 0, y: 278, w: 108, h: 52 },
        sfu: { x: 112, y: 278, w: 108, h: 52 },
      },
    },
    children: [
      { id: "icache", kind: "icache", label: "L0 Instruction Cache", shortLabel: "L0 I$", unitDoc: "icache", metrics: [{ key: "capacity.l0i", label: "L0 instruction cache size", value: null, unit: "bytes", provenance: "unpublished" }] },
      { id: "scheduler", kind: "scheduler", label: "Warp Scheduler", shortLabel: "Sched", unitDoc: "scheduler", metrics: [count("rate.issue", "Warp-instructions issued per clock", 1, [cite("hopper-whitepaper", "SM diagram")])] },
      { id: "dispatch", kind: "dispatch", label: "Dispatch Unit", shortLabel: "Disp", unitDoc: "dispatch", metrics: [count("rate.dispatch", "Threads dispatched per clock", 32, [cite("hopper-whitepaper", "SM diagram")])] },
      {
        id: "register-file",
        kind: "register-file",
        label: "Register File · 16,384 × 32-bit",
        shortLabel: "RF 64 KB",
        unitDoc: "register-file",
        metrics: [
          { key: "capacity.rf", label: "Capacity", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: [cite("hopper-whitepaper", "SM diagram")] },
          count("count.registers", "32-bit registers", 16384, [cite("hopper-whitepaper", "SM diagram")]),
        ],
      },
      { id: "int32", kind: "int32-core", label: "INT32", repeat: 16, repeatCols: 2, unitDoc: "int32-core", metrics: [count("count.int32", "INT32 cores in this SMSP", 16, [cite("hopper-whitepaper", "SM diagram")])] },
      { id: "fp32", kind: "fp32-core", label: "FP32", repeat: 32, repeatCols: 4, unitDoc: "fp32-core", metrics: [count("count.fp32", "FP32 cores in this SMSP", 32, [cite("hopper-whitepaper", "SM diagram")])] },
      { id: "fp64", kind: "fp64-core", label: "FP64", repeat: 16, repeatCols: 2, unitDoc: "fp64-core", metrics: [count("count.fp64", "FP64 cores in this SMSP", 16, [cite("hopper-whitepaper", "SM diagram")])] },
      { id: "tensor-core", kind: "tensor-core", label: "Tensor Core", shortLabel: "TC", unitDoc: "tensor-core", metrics: [count("count.tensor", "Tensor Cores in this SMSP", 1, [cite("hopper-whitepaper", "SM diagram")])] },
      { id: "ldst", kind: "ldst", label: "LD/ST", unitDoc: "ldst", metrics: [{ key: "count.ldst", label: "LD/ST units", value: null, unit: "count", provenance: "unpublished" }] },
      { id: "sfu", kind: "sfu", label: "SFU", unitDoc: "sfu", metrics: [{ key: "count.sfu", label: "Special function units", value: null, unit: "count", provenance: "unpublished" }] },
    ],
  };
}

/* -------------------------------- SM ----------------------------------- */

const smMetrics: MetricInput[] = [
  count("count.smsp", "Sub-partitions (SMSPs)", 4, wp()),
  count("count.fp32", "FP32 cores", 128, wp("Table 3: FP32 Cores / SM")),
  count("count.fp64", "FP64 cores (excl. Tensor)", 64, wp("Table 3: FP64 Cores / SM")),
  count("count.int32", "INT32 cores", 64, wp("Table 3: INT32 Cores / SM")),
  count("count.tensor", "Tensor Cores (4th gen)", 4, wp("Table 3: Tensor Cores / SM")),
  { key: "capacity.l1smem", label: "L1 data cache + shared memory", value: 256 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("H100 SM key feature summary") },
  { key: "capacity.smem.max", label: "Max shared memory per SM", value: 228 * KB, unit: "bytes", provenance: "whitepaper", sources: [...cuda("Table 34, 35"), cite("hopper-in-depth", "Table 3")], note: "Up to 227 KB per thread block (opt-in)." },
  { key: "capacity.rf", label: "Register file", value: 256 * KB, unit: "bytes", provenance: "whitepaper", sources: [...cuda("Table 34"), cite("hopper-in-depth", "Table 3")], note: "65,536 × 32-bit registers" },
  count("limit.threads", "Max resident threads", 2048, cuda("Table 33")),
  count("limit.warps", "Max resident warps", 64, cuda("Table 33")),
  count("limit.blocks", "Max resident blocks", 32, cuda("Table 33")),
  count("limit.regs.thread", "Max registers per thread", 255, cuda("Table 34")),
  count("limit.cluster.portable", "Thread block cluster size (portable)", 8, cuda("2.1.10 Thread Block Clusters")),
  count("limit.cluster.max", "Thread block cluster size (max, opt-in)", 16, [cite("hopper-in-depth", "Table 4")]),
  count("count.tma", "Tensor Memory Accelerator", 1, wp("H100 SM key feature summary")),
  { key: "count.texture", label: "Texture units", value: 4, unit: "count", provenance: "derived", formula: "528 texture units ÷ 132 SMs (H100 SXM5)", sources: [cite("hopper-in-depth", "Table 3: Texture Units")] },
];

function sm(gpc: number, tpc: number, i: number): DieNodeInput {
  return {
    id: `sm-${i}`,
    kind: "sm",
    label: `SM ${gpc}.${tpc}.${i}`,
    shortLabel: `SM${i}`,
    zoomable: true,
    unitDoc: "sm",
    metrics: smMetrics,
    layout: {
      type: "absolute",
      size: { w: 450, h: 1000 },
      boxes: {
        icache: { x: 0, y: 0, w: 450, h: 50 },
        "smsp-0": { x: 0, y: 62, w: 219, h: 330 },
        "smsp-1": { x: 231, y: 62, w: 219, h: 330 },
        "smsp-2": { x: 0, y: 404, w: 219, h: 330 },
        "smsp-3": { x: 231, y: 404, w: 219, h: 330 },
        "l1-smem": { x: 0, y: 748, w: 450, h: 110 },
        tma: { x: 0, y: 870, w: 140, h: 130 },
        texture: { x: 152, y: 870, w: 298, h: 130 },
      },
    },
    children: [
      { id: "icache", kind: "icache", label: "L1 Instruction Cache", shortLabel: "L1 I$", unitDoc: "icache", metrics: [{ key: "capacity.l1i", label: "L1 instruction cache size", value: null, unit: "bytes", provenance: "unpublished" }] },
      smsp(0),
      smsp(1),
      smsp(2),
      smsp(3),
      {
        id: "l1-smem",
        kind: "l1-smem",
        label: "256 KB L1 Data Cache / Shared Memory",
        shortLabel: "L1/SMEM",
        unitDoc: "l1-smem",
        metrics: [
          { key: "capacity.l1smem", label: "Combined capacity", value: 256 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("H100 SM key feature summary") },
          { key: "capacity.smem.max", label: "Max shared memory carve-out", value: 228 * KB, unit: "bytes", provenance: "whitepaper", sources: cuda("Table 35") },
          count("count.banks", "Shared memory banks", 32, cuda("Table 34")),
          { key: "bandwidth.smem", label: "Shared memory bandwidth per clock", value: null, unit: "bytes", provenance: "unpublished", note: "Bank width is not stated in the sources we could verify." },
        ],
      },
      { id: "tma", kind: "tma", label: "TMA", shortLabel: "TMA", unitDoc: "tma", metrics: [count("count.tma", "Tensor Memory Accelerators per SM", 1, wp("H100 SM key feature summary"))] },
      {
        id: "texture",
        kind: "texture",
        label: "Tex",
        repeat: 4,
        repeatCols: 4,
        unitDoc: "texture",
        metrics: [{ key: "count.texture", label: "Texture units per SM", value: 4, unit: "count", provenance: "derived", formula: "528 texture units ÷ 132 SMs (H100 SXM5)", sources: [cite("hopper-in-depth", "Table 3: Texture Units")] }],
      },
    ],
  };
}

/* ----------------------------- TPC / GPC ------------------------------- */

function tpc(gpc: number, i: number): DieNodeInput {
  return {
    id: `tpc-${i}`,
    kind: "tpc",
    label: `TPC ${gpc}.${i}`,
    shortLabel: `T${i}`,
    zoomable: true,
    unitDoc: "tpc",
    layout: { type: "grid", cols: 2, gap: 10 },
    metrics: [count("count.sm", "SMs per TPC", 2, wp())],
    children: [sm(gpc, i, 0), sm(gpc, i, 1)],
  };
}

function gpc(i: number): DieNodeInput {
  return {
    id: `gpc-${i}`,
    kind: "gpc",
    label: `GPC ${i}`,
    shortLabel: `G${i}`,
    zoomable: true,
    unitDoc: "gpc",
    layout: { type: "grid", cols: 3, gap: 8 },
    metrics: [count("count.tpc", "TPC slots", 9, wp())],
    children: Array.from({ length: 9 }, (_, t) => tpc(i, t)),
  };
}

/* -------------------------------- GPU ---------------------------------- */

const GPC_X = [180, 494, 808, 1122];
const GPC_W = 298;
const HBM_Y = [80, 365, 650];

function dieBoxes(): Record<string, { x: number; y: number; w: number; h: number }> {
  const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {
    nvdec: { x: 180, y: 16, w: 220, h: 48 },
    nvjpg: { x: 410, y: 16, w: 220, h: 48 },
    pcie: { x: 640, y: 16, w: 320, h: 48 },
    gigathread: { x: 970, y: 16, w: 250, h: 48 },
    "l2-0": { x: 180, y: 452, w: 612, h: 80 },
    "l2-1": { x: 808, y: 452, w: 612, h: 80 },
    nvlink: { x: 180, y: 920, w: 1240, h: 56 },
  };
  GPC_X.forEach((x, i) => {
    boxes[`gpc-${i}`] = { x, y: 80, w: GPC_W, h: 360 };
    boxes[`gpc-${i + 4}`] = { x, y: 544, w: GPC_W, h: 360 };
  });
  HBM_Y.forEach((y, i) => {
    boxes[`hbm-${i}`] = { x: 16, y, w: 110, h: 270 };
    boxes[`hbm-${i + 3}`] = { x: 1474, y, w: 110, h: 270 };
    boxes[`mc-${2 * i}`] = { x: 134, y, w: 34, h: 130 };
    boxes[`mc-${2 * i + 1}`] = { x: 134, y: y + 140, w: 34, h: 130 };
    boxes[`mc-${2 * (i + 3)}`] = { x: 1432, y, w: 34, h: 130 };
    boxes[`mc-${2 * (i + 3) + 1}`] = { x: 1432, y: y + 140, w: 34, h: 130 };
  });
  return boxes;
}

const gpuRoot: DieNodeInput = {
  id: "gpu",
  kind: "gpu",
  label: "GH100",
  zoomable: true,
  unitDoc: "gpu",
  layout: { type: "absolute", size: { w: 1600, h: 1000 }, boxes: dieBoxes() },
  children: [
    { id: "nvdec", kind: "media", label: "NVDEC", repeat: 7, repeatCols: 7, unitDoc: "media" },
    { id: "nvjpg", kind: "media", label: "NVJPG", repeat: 7, repeatCols: 7, unitDoc: "media" },
    { id: "pcie", kind: "pcie", label: "PCIe Gen5 x16", shortLabel: "PCIe", unitDoc: "pcie" },
    { id: "gigathread", kind: "gigathread", label: "GigaThread Engine · MIG control", shortLabel: "GigaThread", unitDoc: "gigathread" },
    ...Array.from({ length: 4 }, (_, i) => gpc(i)),
    { id: "l2-0", kind: "l2", label: "L2 Cache · partition 0", shortLabel: "L2 · 0", unitDoc: "l2" },
    { id: "l2-1", kind: "l2", label: "L2 Cache · partition 1", shortLabel: "L2 · 1", unitDoc: "l2" },
    ...Array.from({ length: 4 }, (_, i) => gpc(i + 4)),
    ...Array.from({ length: 6 }, (_, i) => ({ id: `hbm-${i}`, kind: "hbm" as const, label: `HBM ${i}`, unitDoc: "hbm" })),
    ...Array.from({ length: 12 }, (_, i) => ({
      id: `mc-${i}`,
      kind: "memory-controller" as const,
      label: `Memory controller ${i}`,
      shortLabel: `MC${i}`,
      unitDoc: "memory-controller",
      metrics: [{ key: "width.mc", label: "Interface width", value: 512, unit: "bits" as const, provenance: "whitepaper" as const, sources: wp() }],
    })),
    {
      id: "nvlink",
      kind: "nvlink",
      label: "NVLink 4 · 18 links",
      shortLabel: "NVLink",
      repeat: 18,
      repeatCols: 18,
      unitDoc: "nvlink",
      metrics: [
        count("count.nvlink", "NVLink links", 18, [cite("hopper-in-depth", "Fourth-generation NVLink and NVLink Network")]),
        { key: "bandwidth.nvlink.link", label: "Per link, each direction", value: 25e9, unit: "bytes_per_s", provenance: "whitepaper", sources: [cite("hopper-in-depth", "Fourth-generation NVLink and NVLink Network")] },
      ],
    },
  ],
};

/* --------------------------- Node templates ---------------------------- */

const SLOT_W = 1600;
const SLOT_H = 1000;
const MARGIN = 300;
const GAP_X = 300;
const ROW1_Y = 300;
const BAND_Y = ROW1_Y + SLOT_H + 350;
const BAND_H = 300;
const ROW2_Y = BAND_Y + BAND_H + 350;
const NODE_W = MARGIN * 2 + SLOT_W * 4 + GAP_X * 3;
const NODE_H = ROW2_Y + SLOT_H + MARGIN;

function slotBox(i: number) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return { x: MARGIN + col * (SLOT_W + GAP_X), y: row === 0 ? ROW1_Y : ROW2_Y, w: SLOT_W, h: SLOT_H };
}

const gpuSlots = (label: string): DieNodeInput[] =>
  Array.from({ length: 8 }, (_, i) => ({ id: `gpu-${i}`, kind: "gpu" as const, label: `GPU ${i} · ${label}`, shortLabel: `GPU ${i}`, zoomable: true, unitDoc: "gpu" }));

const gpuSlotBoxes = () => Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`gpu-${i}`, slotBox(i)]));

const hgx: NodeTemplateInput = {
  id: "hgx-8-nvswitch",
  label: "HGX H100 8-GPU",
  description: "Eight H100 SXM5 GPUs, each linked to all four NVSwitch chips: any GPU reaches any other at the full 900 GB/s.",
  root: {
    id: "node",
    kind: "node",
    label: "HGX H100 8-GPU",
    zoomable: true,
    unitDoc: "node",
    layout: {
      type: "absolute",
      size: { w: NODE_W, h: NODE_H },
      boxes: {
        ...gpuSlotBoxes(),
        ...Object.fromEntries(Array.from({ length: 4 }, (_, j) => [`nvswitch-${j}`, { x: MARGIN + j * (SLOT_W + GAP_X) + 150, y: BAND_Y, w: SLOT_W - 300, h: BAND_H }])),
      },
    },
    children: [
      ...gpuSlots("H100 SXM5"),
      ...Array.from({ length: 4 }, (_, j) => ({
        id: `nvswitch-${j}`,
        kind: "nvswitch" as const,
        label: `NVSwitch ${j}`,
        unitDoc: "nvswitch",
        metrics: [
          count("count.ports", "NVLink 4 ports", 64, [cite("hopper-in-depth", "Third-generation NVSwitch")]),
          { key: "throughput.switch", label: "Total switch throughput", value: 13.6e12 / 8, unit: "bytes_per_s" as const, provenance: "whitepaper" as const, sources: [cite("hopper-in-depth", "Third-generation NVSwitch")], note: "Quoted as 13.6 Tbit/s." },
        ],
      })),
    ],
  },
  links: Array.from({ length: 8 }, (_, g) =>
    Array.from({ length: 4 }, (_, j) => ({ from: `gpu-${g}`, to: `nvswitch-${j}`, kind: "nvlink" as const })),
  ).flat(),
  metrics: [
    count("count.nvswitch", "NVSwitch chips (third generation)", 4, [cite("dgx-h100-guide", "Table 1: NVSwitch")], "datasheet"),
    { key: "bandwidth.nvlink.gpu", label: "NVLink per GPU (any-to-any)", value: 900e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("h100-product-page", "Interconnect"), cite("dgx-h100-guide", "Table 1")] },
    count("count.nvlink.gpu", "NVLink links per GPU", 18, [cite("hopper-in-depth", "Fourth-generation NVLink and NVLink Network")]),
    { key: "split.nvlink", label: "Links from each GPU to each switch", value: null, unit: "count", provenance: "unpublished", note: "The per-switch link split is not stated in the sources we could verify, so every GPU–switch line is drawn with equal weight." },
    { key: "bandwidth.pcie.gpu", label: "Host link per GPU (PCIe Gen5 x16)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("h100-product-page", "Interconnect")] },
  ],
  extras: {
    title: "DGX H100 system",
    metrics: [
      count("dgx.cpus", "CPUs", 2, [cite("dgx-h100-guide", "Table 1")], "datasheet"),
      { key: "dgx.memory", label: "System memory", value: 2e12, unit: "bytes", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 1")], note: "2 TB using 32 DIMMs." },
      count("dgx.nics", "Compute NICs (ConnectX-7)", 8, [cite("dgx-h100-guide", "Table 1")], "datasheet"),
      { key: "dgx.nic.speed", label: "Per compute NIC (InfiniBand)", value: 400e9 / 8, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 1")], note: "Up to 400 Gb/s." },
      { key: "dgx.gpumem", label: "Total GPU memory", value: 640e9, unit: "bytes", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 1")] },
      { key: "dgx.power", label: "Max system power", value: 10200, unit: "watts", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 3: Power Specifications")], note: "10.2 kW max at 200–240 V AC." },
    ],
  },
  notes: [
    "CPUs: 2 × Intel Xeon 8480C, 56 cores each (DGX H100 user guide).",
    "NVIDIA's DGX guide lists the NVSwitch row as \"4 x 4th generation NVLinks that provide 900 GB/s GPU-to-GPU bandwidth\".",
  ],
};

const bridged: NodeTemplateInput = {
  id: "pcie-bridged-pairs",
  label: "PCIe server · 4 NVLink-bridged pairs",
  description:
    "Up to eight PCIe cards per server. Only the two GPUs of a pair share NVLink (three bridges, 600 GB/s); everything else travels over PCIe Gen5 through the host.",
  root: {
    id: "node",
    kind: "node",
    label: "PCIe server · 8 GPUs",
    zoomable: true,
    unitDoc: "node",
    layout: {
      type: "absolute",
      size: { w: NODE_W, h: NODE_H },
      boxes: { ...gpuSlotBoxes(), host: { x: MARGIN, y: BAND_Y, w: NODE_W - 2 * MARGIN, h: BAND_H } },
    },
    children: [
      ...gpuSlots("PCIe card"),
      { id: "host", kind: "pcie", label: "Host · CPUs + PCIe Gen5 switches", shortLabel: "Host", unitDoc: "pcie" },
    ],
  },
  links: [
    ...[0, 2, 4, 6].map((g) => ({ from: `gpu-${g}`, to: `gpu-${g + 1}`, kind: "nvlink" as const, weight: 3, label: "NVLink bridge × 3 · 600 GB/s" })),
    ...Array.from({ length: 8 }, (_, g) => ({ from: `gpu-${g}`, to: "host", kind: "pcie" as const, label: g === 0 ? "PCIe Gen5 x16 · 128 GB/s" : undefined })),
  ],
  metrics: [
    { key: "bandwidth.nvlink.pair", label: "NVLink bridge within a pair", value: 600e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("h100-product-page", "Interconnect"), cite("h100-nvl-product-brief", "Table 6")] },
    count("count.bridges", "NVLink bridges per pair", 3, [cite("h100-nvl-product-brief", "NVLink Bridge Support")], "datasheet"),
    { key: "bandwidth.pcie.gpu", label: "GPU ↔ host (PCIe Gen5 x16)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("h100-product-page", "Interconnect")] },
    count("count.gpus.max", "GPUs per server (max)", 8, [cite("h100-product-page", "Server Options: 1–8 GPUs")], "datasheet"),
  ],
  notes: ["Systems ship with 1–8 GPUs; we draw a full server of 8 as four bridged pairs."],
};

/* -------------------------------- Die ---------------------------------- */

const gh100: DieInput = {
  id: "gh100",
  name: "GH100",
  architecture: "hopper",
  root: gpuRoot,
  facts: { process: "TSMC 4N (customized for NVIDIA)" },
  metrics: [
    count("die.gpcs", "GPCs", 8, wp()),
    count("die.tpcs", "TPCs", 72, wp()),
    count("die.sms", "SMs (full die)", 144, wp()),
    count("die.fp32", "FP32 cores (full die)", 18432, wp()),
    count("die.tensor", "Tensor Cores (full die)", 576, wp()),
    count("die.hbm", "HBM sites", 6, wp()),
    count("die.mc", "Memory controllers (512-bit)", 12, wp()),
    { key: "die.l2", label: "L2 cache (full die)", value: 60 * MB, unit: "bytes", provenance: "whitepaper", sources: wp() },
    count("die.nvlink", "NVLink 4 links", 18, wp("Fourth-generation NVLink and NVLink Network")),
    count("die.transistors", "Transistors", 80e9, [cite("hopper-in-depth", "NVIDIA H100 GPU architecture in-depth"), cite("h100-datasheet")], "datasheet"),
    { key: "die.area", label: "Die size", value: 814, unit: "mm2", provenance: "whitepaper", sources: [cite("hopper-in-depth", "Table 3: GPU Die Size")] },
  ],
  nodeTemplates: [hgx, bridged],
};

export const gh100Die: Die = defineDie(gh100);

/** Exposed for the layout engine and tests. */
export const nodeGeometry = { slotW: SLOT_W, slotH: SLOT_H, width: NODE_W, height: NODE_H } as const;
