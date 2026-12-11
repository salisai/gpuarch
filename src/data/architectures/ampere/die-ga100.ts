import { defineDie } from "@/data/define";
import type { Die, DieInput, DieNodeInput, MetricInput, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * Full GA100 topology (NVIDIA A100 Tensor Core GPU Architecture whitepaper, "A100 GPU hardware
 * architecture"): 8 GPCs × 8 TPCs × 2 SMs = 128 SMs, 6 HBM2 sites, 12 × 512-bit memory controllers.
 * Geometry follows NVIDIA's block diagram: GPCs in two rows of four with the L2 band between them,
 * HBM on the left and right edges, NVLink along the bottom, PCIe and the media engines at the top.
 */

const KB = 1024;
const MB = 1e6;

const wp = (locator?: string) => [cite("ampere-whitepaper", locator)];
const blog = (locator?: string) => [cite("ampere-in-depth", locator)];
const cuda = (locator?: string) => [cite("cuda-guide-cc80", locator)];

const count = (key: string, label: string, value: number, sources: MetricInput["sources"], provenance: MetricInput["provenance"] = "whitepaper"): MetricInput => ({
  key,
  label,
  value,
  unit: "count",
  provenance,
  sources,
});

const perPartition = (key: string, label: string, perSm: number, what: string): MetricInput => ({
  key,
  label,
  value: perSm / 4,
  unit: "count",
  provenance: "derived",
  formula: `${perSm} ${what} per SM ÷ 4 partitions`,
  sources: wp("Table 4"),
});

const unpublished = (key: string, label: string, note?: string): MetricInput => ({ key, label, value: null, unit: "count", provenance: "unpublished", note });

/* ------------------------------- SMSP ---------------------------------- */

// Design sizes match the on-screen aspect of each level (GPC 2 × 4 TPCs → SMs ≈ 1.2:1, SMSPs ≈ 2:1), so nothing is drawn stretched.
function smsp(i: number): DieNodeInput {
  return {
    id: `smsp-${i}`,
    kind: "smsp",
    label: `SMSP ${i}`,
    shortLabel: `P${i}`,
    zoomable: true,
    unitDoc: "smsp",
    metrics: [
      perPartition("count.fp32", "FP32 cores", 64, "FP32 cores"),
      perPartition("count.int32", "INT32 cores", 64, "INT32 cores"),
      perPartition("count.fp64", "FP64 cores", 32, "FP64 cores"),
      count("count.tensor", "Tensor Cores (3rd gen)", 1, blog("A100 SM architecture, Figure 6: \"an A100 SM [has] one\" Tensor Core per SM partition")),
      { key: "capacity.rf", label: "Register file", value: 64 * KB, unit: "bytes", provenance: "derived", formula: "256 KB per SM ÷ 4 partitions", sources: wp("Table 4: Register File Size / SM"), note: "16,384 × 32-bit registers" },
    ],
    layout: {
      type: "absolute",
      size: { w: 400, h: 205 },
      boxes: {
        icache: { x: 0, y: 0, w: 400, h: 16 },
        scheduler: { x: 0, y: 20, w: 197, h: 18 },
        dispatch: { x: 203, y: 20, w: 197, h: 18 },
        "register-file": { x: 0, y: 42, w: 400, h: 30 },
        int32: { x: 0, y: 77, w: 76, h: 94 },
        fp32: { x: 82, y: 77, w: 76, h: 94 },
        fp64: { x: 164, y: 77, w: 40, h: 94 },
        "tensor-core": { x: 210, y: 77, w: 190, h: 94 },
        ldst: { x: 0, y: 176, w: 290, h: 29 },
        sfu: { x: 296, y: 176, w: 104, h: 29 },
      },
    },
    children: [
      { id: "icache", kind: "icache", label: "L0 Instruction Cache", shortLabel: "L0 I$", unitDoc: "icache", metrics: [{ key: "capacity.l0i", label: "L0 instruction cache size", value: null, unit: "bytes", provenance: "unpublished" }] },
      { id: "scheduler", kind: "scheduler", label: "Warp Scheduler", shortLabel: "Sched", unitDoc: "scheduler", metrics: [unpublished("rate.issue", "Warp-instructions issued per clock", "Shown only in NVIDIA's SM diagram, not in text we could verify.")] },
      { id: "dispatch", kind: "dispatch", label: "Dispatch Unit", shortLabel: "Disp", unitDoc: "dispatch", metrics: [unpublished("rate.dispatch", "Threads dispatched per clock", "Shown only in NVIDIA's SM diagram, not in text we could verify.")] },
      {
        id: "register-file",
        kind: "register-file",
        label: "Register File · 16,384 × 32-bit",
        shortLabel: "RF 64 KB",
        unitDoc: "register-file",
        metrics: [
          { key: "capacity.rf", label: "Capacity", value: 64 * KB, unit: "bytes", provenance: "derived", formula: "256 KB per SM ÷ 4 partitions", sources: wp("Table 4: Register File Size / SM") },
          { key: "count.registers", label: "32-bit registers", value: 16384, unit: "count", provenance: "derived", formula: "65,536 registers per SM ÷ 4 partitions", sources: cuda("Table 34: 64 K 32-bit registers per SM") },
        ],
      },
      { id: "int32", kind: "int32-core", label: "INT32", repeat: 16, repeatCols: 2, unitDoc: "int32-core", metrics: [perPartition("count.int32", "INT32 cores in this SMSP", 64, "INT32 cores")] },
      { id: "fp32", kind: "fp32-core", label: "FP32", repeat: 16, repeatCols: 2, unitDoc: "fp32-core", metrics: [perPartition("count.fp32", "FP32 cores in this SMSP", 64, "FP32 cores")] },
      { id: "fp64", kind: "fp64-core", label: "FP64", repeat: 8, repeatCols: 1, unitDoc: "fp64-core", metrics: [perPartition("count.fp64", "FP64 cores in this SMSP", 32, "FP64 cores")] },
      { id: "tensor-core", kind: "tensor-core", label: "Tensor Core (3rd gen)", shortLabel: "TC", unitDoc: "tensor-core", metrics: [count("count.tensor", "Tensor Cores in this SMSP", 1, blog("A100 SM architecture, Figure 6"))] },
      { id: "ldst", kind: "ldst", label: "LD/ST", unitDoc: "ldst", metrics: [unpublished("count.ldst", "LD/ST units")] },
      { id: "sfu", kind: "sfu", label: "SFU", unitDoc: "sfu", metrics: [unpublished("count.sfu", "Special function units")] },
    ],
  };
}

/* -------------------------------- SM ----------------------------------- */

const texture: MetricInput = {
  key: "count.texture",
  label: "Texture units per SM",
  value: 4,
  unit: "count",
  provenance: "derived",
  formula: "432 texture units ÷ 108 SMs (A100)",
  sources: wp("Table 4: Texture Units"),
};

const smMetrics: MetricInput[] = [
  {
    key: "count.smsp",
    label: "Sub-partitions (SMSPs)",
    value: 4,
    unit: "count",
    provenance: "derived",
    formula: "4 Tensor Cores per SM ÷ 1 Tensor Core per partition",
    sources: blog("A100 SM architecture, Figure 6"),
  },
  count("count.fp32", "FP32 cores", 64, wp("Table 4: FP32 Cores / SM")),
  count("count.fp64", "FP64 cores (excl. Tensor)", 32, wp("Table 4: FP64 Cores / SM")),
  count("count.int32", "INT32 cores", 64, wp("Table 4: INT32 Cores / SM")),
  count("count.tensor", "Tensor Cores (3rd gen)", 4, wp("A100 GPU hardware architecture: \"4 Third-generation Tensor Cores/SM\"")),
  { key: "capacity.l1smem", label: "L1 data cache + shared memory", value: 192 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("A100 SM Architecture: key SM features") },
  { key: "capacity.smem.max", label: "Max shared memory per SM", value: 164 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("Table 4: Shared Memory Size / SM"), ...cuda("Table 34")], note: "Up to 163 KB per thread block (opt-in)." },
  { key: "capacity.rf", label: "Register file", value: 256 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("Table 4: Register File Size / SM"), ...cuda("Table 34")], note: "65,536 × 32-bit registers" },
  count("limit.threads", "Max resident threads", 2048, cuda("Table 33")),
  count("limit.warps", "Max resident warps", 64, cuda("Table 33")),
  count("limit.blocks", "Max resident blocks", 32, cuda("Table 33")),
  count("limit.regs.thread", "Max registers per thread", 255, cuda("Table 34")),
  texture,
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
      size: { w: 820, h: 680 },
      boxes: {
        icache: { x: 0, y: 0, w: 820, h: 36 },
        "smsp-0": { x: 0, y: 46, w: 404, h: 240 },
        "smsp-1": { x: 416, y: 46, w: 404, h: 240 },
        "smsp-2": { x: 0, y: 296, w: 404, h: 240 },
        "smsp-3": { x: 416, y: 296, w: 404, h: 240 },
        "l1-smem": { x: 0, y: 548, w: 820, h: 70 },
        texture: { x: 0, y: 628, w: 820, h: 52 },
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
        label: "192 KB L1 Data Cache / Shared Memory",
        shortLabel: "L1/SMEM",
        unitDoc: "l1-smem",
        metrics: [
          { key: "capacity.l1smem", label: "Combined capacity", value: 192 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("A100 SM Architecture: key SM features") },
          { key: "capacity.smem.max", label: "Max shared memory carve-out", value: 164 * KB, unit: "bytes", provenance: "whitepaper", sources: cuda("Table 35: 0, 8, 16, 32, 64, 100, 132 or 164 KB") },
          count("count.banks", "Shared memory banks", 32, cuda("Table 34")),
          { key: "bandwidth.smem", label: "Shared memory bandwidth per clock", value: null, unit: "bytes", provenance: "unpublished", note: "Bank width is not stated in the sources we could verify." },
        ],
      },
      { id: "texture", kind: "texture", label: "Tex", repeat: 4, repeatCols: 4, unitDoc: "texture", metrics: [texture] },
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
    metrics: [count("count.sm", "SMs per TPC", 2, wp("A100 GPU hardware architecture"))],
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
    layout: { type: "grid", cols: 2, gap: 8 },
    metrics: [count("count.tpc", "TPC slots", 8, wp("A100 GPU hardware architecture"))],
    children: Array.from({ length: 8 }, (_, t) => tpc(i, t)),
  };
}

/* -------------------------------- GPU ---------------------------------- */

const GPC_X = [180, 494, 808, 1122];
const GPC_W = 298;
const HBM_Y = [80, 365, 650];

function dieBoxes(): Record<string, { x: number; y: number; w: number; h: number }> {
  const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {
    nvdec: { x: 180, y: 16, w: 250, h: 48 },
    nvjpg: { x: 440, y: 16, w: 130, h: 48 },
    ofa: { x: 580, y: 16, w: 130, h: 48 },
    pcie: { x: 720, y: 16, w: 340, h: 48 },
    gigathread: { x: 1070, y: 16, w: 350, h: 48 },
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

const media = (locator: string) => wp(locator);

const gpuRoot: DieNodeInput = {
  id: "gpu",
  kind: "gpu",
  label: "GA100",
  zoomable: true,
  unitDoc: "gpu",
  layout: { type: "absolute", size: { w: 1600, h: 1000 }, boxes: dieBoxes() },
  children: [
    { id: "nvdec", kind: "media", label: "NVDEC", repeat: 5, repeatCols: 5, unitDoc: "media" },
    {
      id: "nvjpg",
      kind: "media",
      label: "NVJPG",
      repeat: 5,
      repeatCols: 5,
      unitDoc: "media",
      metrics: [count("count.nvjpg.cores", "JPEG decode cores in the engine", 5, media("NVJPG Decode for DL Training: \"a 5-core hardware JPEG decode engine\""))],
    },
    { id: "ofa", kind: "media", label: "Optical Flow", shortLabel: "OFA", unitDoc: "media" },
    { id: "pcie", kind: "pcie", label: "PCIe Gen4 x16", shortLabel: "PCIe", unitDoc: "pcie" },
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
      metrics: [{ key: "width.mc", label: "Interface width", value: 512, unit: "bits" as const, provenance: "whitepaper" as const, sources: wp("A100 GPU hardware architecture: \"12 512-bit Memory Controllers\"") }],
    })),
    {
      id: "nvlink",
      kind: "nvlink",
      label: "NVLink 3 · 12 links",
      shortLabel: "NVLink",
      repeat: 12,
      repeatCols: 12,
      unitDoc: "nvlink",
      metrics: [
        count("count.nvlink", "NVLink links", 12, blog("Third-generation NVLink")),
        { key: "bandwidth.nvlink.link", label: "Per link, each direction", value: 25e9, unit: "bytes_per_s", provenance: "whitepaper", sources: blog("Third-generation NVLink") },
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

const SWITCHES = 6;
const SWITCH_GAP = 260;
const SWITCH_W = (NODE_W - 2 * MARGIN - SWITCH_GAP * (SWITCHES - 1)) / SWITCHES;

function slotBox(i: number) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return { x: MARGIN + col * (SLOT_W + GAP_X), y: row === 0 ? ROW1_Y : ROW2_Y, w: SLOT_W, h: SLOT_H };
}

const dgx = (locator: string) => [cite("dgx-a100-guide", locator)];

const hgx: NodeTemplateInput = {
  id: "hgx-a100-8-nvswitch",
  label: "HGX A100 8-GPU",
  description:
    "Eight A100 SXM4 GPUs on one baseboard. Each GPU sends two of its twelve NVLinks to each of six NVSwitch chips, so any GPU reaches any other at the full 600 GB/s.",
  root: {
    id: "node",
    kind: "node",
    label: "HGX A100 8-GPU",
    zoomable: true,
    unitDoc: "node",
    layout: {
      type: "absolute",
      size: { w: NODE_W, h: NODE_H },
      boxes: {
        ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`gpu-${i}`, slotBox(i)])),
        ...Object.fromEntries(Array.from({ length: SWITCHES }, (_, j) => [`nvswitch-${j}`, { x: MARGIN + j * (SWITCH_W + SWITCH_GAP), y: BAND_Y, w: SWITCH_W, h: BAND_H }])),
      },
    },
    children: [
      ...Array.from({ length: 8 }, (_, i) => ({ id: `gpu-${i}`, kind: "gpu" as const, label: `GPU ${i} · A100 SXM4`, shortLabel: `GPU ${i}`, zoomable: true, unitDoc: "gpu" })),
      ...Array.from({ length: SWITCHES }, (_, j) => ({
        id: `nvswitch-${j}`,
        kind: "nvswitch" as const,
        label: `NVSwitch ${j}`,
        unitDoc: "nvswitch",
        metrics: [
          count("count.links.gpu", "NVLinks from each GPU", 2, [cite("dgx-a100-blog", "Third-generation NVLink and NVSwitch")]),
          count("count.gpus", "GPUs connected", 8, [cite("hgx-a100-blog", "HGX A100 8-GPU connected with NVSwitch")]),
          unpublished("count.ports", "NVLink ports per switch", "Not stated in the A100-era NVIDIA sources we could verify."),
        ],
      })),
    ],
  },
  links: Array.from({ length: 8 }, (_, g) =>
    Array.from({ length: SWITCHES }, (_, j) => ({
      from: `gpu-${g}`,
      to: `nvswitch-${j}`,
      kind: "nvlink" as const,
      ...(g === 0 && j === 0 ? { label: "2 NVLinks · 100 GB/s" } : {}),
    })),
  ).flat(),
  metrics: [
    count("count.nvswitch", "NVSwitch chips (second generation)", SWITCHES, [cite("dgx-a100-datasheet", "System specifications: NVIDIA NVSwitches"), ...dgx("Model Differentiation: NVIDIA NVSwitch")], "datasheet"),
    { key: "bandwidth.nvlink.gpu", label: "NVLink per GPU (any-to-any)", value: 600e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("a100-datasheet", "Interconnect"), cite("hgx-a100-blog", "HGX A100 8-GPU connected with NVSwitch")] },
    count("count.nvlink.gpu", "NVLink links per GPU", 12, blog("Third-generation NVLink")),
    count("split.nvlink", "Links from each GPU to each switch", 2, [cite("dgx-a100-blog", "Third-generation NVLink and NVSwitch: \"two links from each GPU to each switch\"")]),
    { key: "bandwidth.pcie.gpu", label: "Host link per GPU (PCIe Gen4 x16)", value: 64e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("a100-datasheet", "Interconnect")] },
  ],
  extras: {
    title: "DGX A100 system (640 GB)",
    metrics: [
      { key: "dgx.gpumem", label: "Total GPU memory", value: 640e9, unit: "bytes", provenance: "datasheet", sources: dgx("Model Differentiation: 640GB System") },
      count("dgx.cpus", "CPUs (AMD EPYC 7742)", 2, dgx("Component Description: \"2x AMD EPYC 7742 CPU w/64 cores\""), "datasheet"),
      count("dgx.cores", "CPU cores", 128, [...dgx("Model Differentiation: CPU"), cite("dgx-a100-datasheet", "CPU")], "datasheet"),
      { key: "dgx.memory", label: "System memory", value: 2e12, unit: "bytes", provenance: "datasheet", sources: dgx("Model Differentiation: 640GB System, factory ship config") },
      count("dgx.nics", "Compute NICs (single-port, InfiniBand)", 8, [cite("dgx-a100-datasheet", "Networking"), cite("ampere-whitepaper", "Table 10")], "datasheet"),
      { key: "dgx.nic.speed", label: "Per compute NIC", value: 200e9 / 8, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("dgx-a100-datasheet", "Networking"), ...dgx("Component Description: Network (Cluster) card")], note: "200 Gb/s HDR InfiniBand (ConnectX-6; later systems ship ConnectX-7)." },
      { key: "dgx.power", label: "Max system power", value: 6500, unit: "watts", provenance: "datasheet", sources: [cite("dgx-a100-datasheet", "System Power Usage")], note: "6.5 kW max, as printed on the DGX A100 (320 GB) datasheet. The user guide lists six 3 kW power supplies in 3+3 redundancy." },
    ],
  },
  notes: [
    "NVIDIA's DGX A100 write-up: \"Each A100 GPU uses twelve NVLink interconnects to communicate with all six NVSwitch nodes, which means that there are two links from each GPU to each switch.\" Every GPU–switch line therefore carries the same two links.",
    "With all eight GPUs exchanging data, total NVLink traffic peaks at 4.8 TB/s (DGX A100 blog), which equals 8 × 600 GB/s.",
  ],
};

/* -------------------------------- Die ---------------------------------- */

const ga100: DieInput = {
  id: "ga100",
  name: "GA100",
  architecture: "ampere",
  root: gpuRoot,
  facts: { process: "TSMC 7 nm N7" },
  metrics: [
    count("die.gpcs", "GPCs", 8, wp("A100 GPU hardware architecture")),
    { key: "die.tpcs", label: "TPCs", value: 64, unit: "count", provenance: "derived", formula: "8 GPCs × 8 TPCs per GPC", sources: wp("A100 GPU hardware architecture") },
    count("die.sms", "SMs (full die)", 128, wp("A100 GPU hardware architecture")),
    count("die.fp32", "FP32 cores (full die)", 8192, wp("A100 GPU hardware architecture")),
    count("die.tensor", "Tensor Cores (full die)", 512, wp("A100 GPU hardware architecture")),
    count("die.hbm", "HBM sites", 6, wp("A100 GPU hardware architecture")),
    count("die.mc", "Memory controllers (512-bit)", 12, wp("A100 GPU hardware architecture")),
    {
      key: "die.l2",
      label: "L2 cache (full die)",
      value: 48 * MB,
      unit: "bytes",
      provenance: "derived",
      formula: "12 memory controllers × 8 L2 slices × 512 KB = 49,152 KB (48 MB in NVIDIA's convention, where A100's 40,960 KB is \"40 MB\")",
      sources: wp("A100 L2 Cache: \"Eight 512 KB L2 slices are associated with each memory controller\""),
      note: "NVIDIA does not print the full-die L2 size.",
    },
    { key: "die.l2.bw", label: "L2 read bandwidth per clock", value: 5120, unit: "bytes", provenance: "whitepaper", sources: wp("A100 L2 Cache: \"5120 Bytes/clk\""), note: "A100 (as shipped): 2.3× V100's L2 bandwidth." },
    count("die.transistors", "Transistors", 54.2e9, wp("A100 Tensor Core GPU overview: \"54.2 billion transistors\"")),
    { key: "die.area", label: "Die size", value: 826, unit: "mm2", provenance: "whitepaper", sources: wp("Table 4: GPU Die Size") },
  ],
  nodeTemplates: [hgx],
};

export const ga100Die: Die = defineDie(ga100);
