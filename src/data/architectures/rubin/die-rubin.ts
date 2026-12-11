import { defineDie } from "@/data/define";
import type { Box, Die, DieInput, DieNodeInput, MetricInput, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * NVIDIA Rubin GPU. What NVIDIA publishes, and what this file infers:
 *
 * Published (rubin-gpu-blog Figure 2 and text, rubin-platform-blog): two reticle-limited compute dies
 * joined by NV-HBI; 224 SMs and 896 Tensor Cores; eight GPCs, four per die (block diagram); per die
 * two L2 blocks, a GigaThread Engine, MIG control, an NV-DEC block and four HBM controller blocks;
 * NVLink-C2C on one die, NVLink 6 and PCIe Gen6 on the other; 288 GB HBM4 in 12-Hi stacks.
 *
 * Inferred (illustrative, labeled in the UI): SMs per GPC (30 or 26, a third-party reading of
 * NVIDIA's block diagram; which GPCs have 30 is not stated), eight HBM4 stacks placed above and
 * below the dies, and the SM drawing (NVIDIA has not published Rubin's SM internals beyond
 * "4 Tensor Cores per SM" = 896 ÷ 224).
 */

const blog = (locator?: string) => [cite("rubin-gpu-blog", locator)];
const diagram = blog("Figure 2: NVIDIA Rubin GPU chip architecture");
const platform = (locator?: string) => [cite("rubin-platform-blog", locator)];
const third = (locator: string) => [cite("wccftech-rubin", locator)];

const count = (key: string, label: string, value: number, sources: MetricInput["sources"], provenance: MetricInput["provenance"] = "whitepaper"): MetricInput => ({
  key,
  label,
  value,
  unit: "count",
  provenance,
  sources,
});

const unpublished = (key: string, label: string, unit: MetricInput["unit"], note?: string): MetricInput => ({
  key,
  label,
  value: null,
  unit,
  provenance: "unpublished",
  ...(note ? { note } : {}),
});

/* -------------------------------- SM ----------------------------------- */

const tensorPerSm: MetricInput = {
  key: "count.tensor",
  label: "Tensor Cores",
  value: 4,
  unit: "count",
  provenance: "derived",
  formula: "896 Tensor Cores ÷ 224 SMs",
  sources: [...blog("How does Rubin GPU architecture support agentic workloads?"), ...diagram],
};

const smMetrics: MetricInput[] = [
  tensorPerSm,
  unpublished("count.fp32", "FP32 CUDA cores", "count", "NVIDIA has not published Rubin's per-SM core counts."),
  unpublished("count.fp64", "FP64 cores", "count"),
  unpublished("count.smsp", "Sub-partitions (SMSPs)", "count", "NVIDIA has not published Rubin's SM block diagram, so no sub-partitions are drawn."),
  unpublished("capacity.l1smem", "L1 data cache + shared memory", "bytes"),
  unpublished("capacity.rf", "Register file", "bytes"),
  unpublished("capacity.tmem", "Tensor Memory", "bytes", "The Rubin blog refers to Tensor Memory but does not give its size."),
];

function sm(gpc: number, i: number): DieNodeInput {
  return {
    id: `sm-${i}`,
    kind: "sm",
    label: `SM ${gpc}.${i}`,
    shortLabel: `SM${i}`,
    zoomable: true,
    unitDoc: "sm",
    metrics: smMetrics,
    layout: {
      type: "absolute",
      size: { w: 1000, h: 700 },
      boxes: {
        "tensor-core": { x: 0, y: 0, w: 1000, h: 250 },
        "cuda-cores": { x: 0, y: 270, w: 640, h: 200 },
        tma: { x: 660, y: 270, w: 340, h: 200 },
        "register-file": { x: 0, y: 490, w: 480, h: 210 },
        "l1-smem": { x: 500, y: 490, w: 500, h: 210 },
      },
    },
    children: [
      { id: "tensor-core", kind: "tensor-core", label: "Tensor Cores", shortLabel: "TC", repeat: 4, repeatCols: 4, unitDoc: "tensor-core", metrics: [tensorPerSm] },
      { id: "cuda-cores", kind: "fp32-core", label: "CUDA cores", shortLabel: "CUDA", unitDoc: "fp32-core", metrics: [unpublished("count.fp32", "FP32 cores per SM", "count")] },
      {
        id: "tma",
        kind: "tma",
        label: "TMA",
        unitDoc: "tma",
        metrics: [unpublished("count.tma", "Tensor Memory Accelerators per SM", "count", "The Rubin blog describes an enhanced TMA but not its count per SM.")],
      },
      { id: "register-file", kind: "register-file", label: "Register file", shortLabel: "RF", unitDoc: "register-file", metrics: [unpublished("capacity.rf", "Register file size", "bytes")] },
      { id: "l1-smem", kind: "l1-smem", label: "L1 / shared memory", shortLabel: "L1/SMEM", unitDoc: "l1-smem", metrics: [unpublished("capacity.l1smem", "L1 + shared memory size", "bytes")] },
    ],
  };
}

/* -------------------------------- GPC ---------------------------------- */

/** Illustrative: GPCs at the outer edge of each die hold 30 SMs, inner ones 26 (2 × 30 + 2 × 26 = 112 per die). */
const SMS_PER_GPC = [30, 30, 26, 26, 26, 26, 30, 30] as const;

function gpc(i: number): DieNodeInput {
  const n = SMS_PER_GPC[i] ?? 28;
  return {
    id: `gpc-${i}`,
    kind: "gpc",
    label: `GPC ${i}`,
    shortLabel: `G${i}`,
    zoomable: true,
    unitDoc: "gpc",
    metrics: [
      {
        key: "count.sm",
        label: "SMs in this GPC",
        value: n,
        unit: "count",
        provenance: "derived",
        formula: "Third-party reading of NVIDIA's block diagram: two GPC types, 30 and 26 SMs; 2 of each per die (2 × 30 + 2 × 26 = 112 SMs per die, 224 per GPU)",
        sources: [...third("GPCs with 30 and 26 SMs, based on the block diagram"), ...diagram],
        note: "Illustrative. NVIDIA has not published SMs per GPC or which GPCs are the larger ones.",
      },
    ],
    layout: { type: "grid", cols: 6, gap: 6 },
    children: Array.from({ length: n }, (_, s) => sm(i, s)),
  };
}

/* -------------------------------- Dies --------------------------------- */

const D_W = 1000;
const D_H = 700;

/** One compute die. `side` 0 is the left die in NVIDIA's diagram (NVLink-C2C), 1 the right (NVLink 6, PCIe Gen6). */
function die(side: 0 | 1): DieNodeInput {
  const g = side * 4; // GPC ids 0–3 on die 0, 4–7 on die 1
  const mc = side * 4; // memory controllers 0–3 on die 0, 4–7 on die 1
  // Column x positions: die 0 = [C2C | GPC col A | L2 | GPC col B]; die 1 mirrors it: [GPC col | L2 | GPC col | NVLink 6].
  const colA = side === 0 ? 170 : 10;
  const mid = side === 0 ? 480 : 320;
  const colB = side === 0 ? 690 : 530;
  const edge = side === 0 ? 10 : 840;

  const boxes: Record<string, Box> = {
    [`gpc-${g}`]: { x: colA, y: 80, w: 300, h: 250 },
    [`gpc-${g + 1}`]: { x: colA, y: 370, w: 300, h: 250 },
    [`gpc-${g + 2}`]: { x: colB, y: 80, w: 300, h: 250 },
    [`gpc-${g + 3}`]: { x: colB, y: 370, w: 300, h: 250 },
    [`mc-${mc}`]: { x: colA, y: 0, w: 300, h: 70 },
    [`mc-${mc + 1}`]: { x: colB, y: 0, w: 300, h: 70 },
    [`mc-${mc + 2}`]: { x: colA, y: 630, w: 300, h: 70 },
    [`mc-${mc + 3}`]: { x: colB, y: 630, w: 300, h: 70 },
    [`l2-${side * 2}`]: { x: mid, y: 80, w: 200, h: 220 },
    [`gigathread-${side}`]: { x: mid, y: 310, w: 200, h: 80 },
    [`l2-${side * 2 + 1}`]: { x: mid, y: 400, w: 200, h: 220 },
    // NV-DEC sits between the outer GPCs, MIG control between the inner ones (as drawn by NVIDIA).
    [`nvdec-${side}`]: { x: side === 0 ? colA : colB, y: 337, w: 300, h: 26 },
    [`mig-${side}`]: { x: side === 0 ? colB : colA, y: 337, w: 300, h: 26 },
  };
  const io: DieNodeInput[] =
    side === 0
      ? [{ id: "nvlink-c2c", kind: "nvlink", label: "NVLink-C2C", shortLabel: "C2C", unitDoc: "nvlink-c2c", metrics: [{ key: "bandwidth.c2c", label: "Coherent CPU–GPU bandwidth", value: 1.8e12, unit: "bytes_per_s", provenance: "whitepaper", sources: [...diagram, ...platform("Table 4")] }] }]
      : [
          { id: "pcie", kind: "pcie", label: "PCIe Gen6 x16", shortLabel: "PCIe 6", unitDoc: "pcie", metrics: [{ key: "bandwidth.pcie", label: "Host interface", value: 256e9, unit: "bytes_per_s", provenance: "whitepaper", sources: diagram, note: "\"x16 PCIe Gen 6 … up to 256 GB/s\"." }] },
          {
            id: "nvlink",
            kind: "nvlink",
            label: "NVLink 6",
            shortLabel: "NVLink",
            unitDoc: "nvlink",
            metrics: [
              { key: "bandwidth.nvlink", label: "To the NVLink Switch", value: 3.6e12, unit: "bytes_per_s", provenance: "whitepaper", sources: [...diagram, ...platform("Table 4")] },
              unpublished("count.nvlink", "NVLink 6 links", "count", "NVIDIA does not state the number of NVLink 6 links per Rubin GPU."),
            ],
          },
        ];
  if (side === 0) boxes["nvlink-c2c"] = { x: edge, y: 0, w: 150, h: D_H };
  else {
    boxes.pcie = { x: edge, y: 0, w: 150, h: 110 };
    boxes.nvlink = { x: edge, y: 120, w: 150, h: D_H - 120 };
  }

  return {
    id: `die-${side}`,
    kind: "die",
    label: `Compute die ${side}`,
    shortLabel: `Die ${side}`,
    zoomable: true,
    unitDoc: "die",
    metrics: [count("count.gpc", "GPCs on this die", 4, diagram)],
    layout: { type: "absolute", size: { w: D_W, h: D_H }, boxes },
    children: [
      ...[0, 1, 2, 3].map((k) => gpc(g + k)),
      { id: `l2-${side * 2}`, kind: "l2", label: "L2 cache", shortLabel: "L2", unitDoc: "l2", metrics: [unpublished("capacity.l2.block", "Capacity of this L2 block", "bytes")] },
      { id: `gigathread-${side}`, kind: "gigathread", label: "GigaThread Engine", shortLabel: "GigaThread", unitDoc: "gigathread" },
      { id: `l2-${side * 2 + 1}`, kind: "l2", label: "L2 cache", shortLabel: "L2", unitDoc: "l2", metrics: [unpublished("capacity.l2.block", "Capacity of this L2 block", "bytes")] },
      { id: `nvdec-${side}`, kind: "media", label: "NV-DEC", unitDoc: "media", metrics: [unpublished("count.nvdec.block", "Decoders in this block", "count")] },
      { id: `mig-${side}`, kind: "gigathread", label: "MIG control", shortLabel: "MIG", unitDoc: "mig-control" },
      ...Array.from({ length: 4 }, (_, k) => ({
        id: `mc-${mc + k}`,
        kind: "memory-controller" as const,
        label: `HBM controller ${mc + k}`,
        shortLabel: `HBM CTRL`,
        unitDoc: "memory-controller",
      })),
      ...io,
    ],
  };
}

/* ------------------------------ Package -------------------------------- */

const PKG_W = 2000;
const PKG_H = 1000;
/** Symmetric about the NV-HBI seam; the first stack starts clear of the "Rubin GPU" header label. */
const HBM_X = [270, 650, 1050, 1430];

function packageBoxes(): Record<string, Box> {
  const boxes: Record<string, Box> = {
    "die-0": { x: 20, y: 170, w: 950, h: 660 },
    "nv-hbi": { x: 975, y: 170, w: 50, h: 660 },
    "die-1": { x: 1030, y: 170, w: 950, h: 660 },
  };
  HBM_X.forEach((x, i) => {
    boxes[`hbm-${i}`] = { x, y: 20, w: 300, h: 130 };
    boxes[`hbm-${i + 4}`] = { x, y: 850, w: 300, h: 130 };
  });
  return boxes;
}

const gpuRoot: DieNodeInput = {
  id: "gpu",
  kind: "gpu",
  label: "Rubin GPU",
  zoomable: true,
  unitDoc: "gpu",
  layout: { type: "absolute", size: { w: PKG_W, h: PKG_H }, boxes: packageBoxes() },
  children: [
    die(0),
    {
      id: "nv-hbi",
      kind: "link",
      label: "NV-HBI",
      unitDoc: "nv-hbi",
      metrics: [unpublished("bandwidth.nvhbi", "Die-to-die bandwidth", "bytes_per_s", "NVIDIA names the NV-HBI link but does not give its bandwidth for Rubin.")],
    },
    die(1),
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `hbm-${i}`,
      kind: "hbm" as const,
      label: `HBM4 ${i}`,
      unitDoc: "hbm",
      metrics: [{ key: "stack.height", label: "DRAM dies per stack", value: 12, unit: "count" as const, provenance: "whitepaper" as const, sources: blog("How does Rubin GPU architecture support agentic workloads?"), note: "\"12-Hi stacks\"." }],
    })),
  ],
};

/* ------------------------- Rack: Vera Rubin NVL72 ----------------------- */

const SLOT_W = 600; // GPU slot keeps the package's 2:1 aspect
const SLOT_H = 300;
const CPU_H = 110;
const COL_GAP = 80;
const MARGIN = 200;
const TRAYS_PER_BANK = 9;
const BANK_W = TRAYS_PER_BANK * SLOT_W + (TRAYS_PER_BANK - 1) * COL_GAP;
/** Tray column, top to bottom: CPU A, GPU, GPU, CPU B, GPU, GPU. */
const TRAY_Y = [0, CPU_H + 25, CPU_H + 25 + SLOT_H + 25, CPU_H + 2 * (SLOT_H + 25) + 40, 2 * CPU_H + 2 * (SLOT_H + 25) + 40 + 25] as const;
const TRAY_H = (TRAY_Y[4] ?? 0) + SLOT_H + 25 + SLOT_H;
const TOP_Y = MARGIN;
const SPINE_Y = TOP_Y + TRAY_H + 100;
const SPINE_H = 140;
const BOTTOM_Y = SPINE_Y + SPINE_H + 100;
const SWITCH_X = MARGIN + BANK_W + 250;
const SWITCH_W = 700;
const RACK_W = SWITCH_X + SWITCH_W + MARGIN;
const RACK_H = BOTTOM_Y + TRAY_H + MARGIN;
const SWITCH_GAP = 40;
const SWITCH_H = (RACK_H - 2 * MARGIN - (9 - 1) * SWITCH_GAP) / 9;

function trayOrigin(t: number): { x: number; y: number } {
  const col = t % TRAYS_PER_BANK;
  const bank = Math.floor(t / TRAYS_PER_BANK);
  return { x: MARGIN + col * (SLOT_W + COL_GAP), y: bank === 0 ? TOP_Y : BOTTOM_Y };
}

function rackBoxes(): Record<string, Box> {
  const boxes: Record<string, Box> = {
    spine: { x: MARGIN, y: SPINE_Y, w: BANK_W, h: SPINE_H },
  };
  for (let t = 0; t < 18; t++) {
    const o = trayOrigin(t);
    const [cpuA, g0, g1, cpuB, g2] = TRAY_Y;
    boxes[`cpu-${2 * t}`] = { x: o.x, y: o.y + cpuA, w: SLOT_W, h: CPU_H };
    boxes[`gpu-${4 * t}`] = { x: o.x, y: o.y + g0, w: SLOT_W, h: SLOT_H };
    boxes[`gpu-${4 * t + 1}`] = { x: o.x, y: o.y + g1, w: SLOT_W, h: SLOT_H };
    boxes[`cpu-${2 * t + 1}`] = { x: o.x, y: o.y + cpuB, w: SLOT_W, h: CPU_H };
    boxes[`gpu-${4 * t + 2}`] = { x: o.x, y: o.y + g2, w: SLOT_W, h: SLOT_H };
    boxes[`gpu-${4 * t + 3}`] = { x: o.x, y: o.y + g2 + SLOT_H + 25, w: SLOT_W, h: SLOT_H };
  }
  for (let s = 0; s < 9; s++) boxes[`switch-${s}`] = { x: SWITCH_X, y: MARGIN + s * (SWITCH_H + SWITCH_GAP), w: SWITCH_W, h: SWITCH_H };
  return boxes;
}

const vr = (locator: string) => [cite("dgx-vr-guide", locator)];
const tuning = (locator: string) => [cite("vr-tuning-guide", locator)];
const page = (locator: string) => [cite("vera-rubin-nvl72-page", locator)];

const veraMetrics: MetricInput[] = [
  count("vera.cores", "CPU cores (NVIDIA Olympus, Arm-compatible)", 88, [...page("Specifications: CPU Core Count"), ...platform("Table 1")], "datasheet"),
  count("vera.threads", "Hardware threads (Spatial Multithreading)", 176, [...page("Specifications: CPU Core Count"), ...platform("Table 1")], "datasheet"),
  { key: "vera.memory", label: "LPDDR5X memory (max)", value: 1.5e12, unit: "bytes", provenance: "datasheet", sources: [...page("Specifications: CPU Memory"), ...platform("Table 1")], note: "Up to 1.5 TB per Vera CPU (SOCAMM LPDDR5X)." },
  { key: "vera.memory.bw", label: "LPDDR5X bandwidth", value: 1.2e12, unit: "bytes_per_s", provenance: "whitepaper", sources: platform("Table 1"), note: "Up to 1.2 TB/s." },
  { key: "vera.c2c", label: "NVLink-C2C to its two GPUs", value: 1.8e12, unit: "bytes_per_s", provenance: "datasheet", sources: [...page("Specifications: NVLink-C2C Bandwidth (Superchip)"), ...platform("Table 1")] },
];

const switchTrayMetrics: MetricInput[] = [
  count("switch.asics", "NVSwitch ASICs in this tray", 4, vr("§1.3 NVLink Switch Trays"), "datasheet"),
  count("switch.ports", "NVLink 6 ports per ASIC", 72, vr("§1.3 NVLink Switch Trays"), "datasheet"),
  { key: "switch.bw", label: "Switch tray bandwidth", value: 28.8e12, unit: "bytes_per_s", provenance: "whitepaper", sources: platform("Figure 10: NVLink 6 switch"), note: "\"up to 28.8 TB/s per switch tray\"." },
];

const nvl72: NodeTemplateInput = {
  id: "vera-rubin-nvl72",
  label: "Vera Rubin NVL72 rack",
  description:
    "One liquid-cooled rack: 18 compute trays (each 2 Vera CPUs + 4 Rubin GPUs) and 9 NVLink 6 switch trays. All 72 GPUs form a single NVLink domain: every GPU reaches every other at 3.6 TB/s through 36 NVSwitch ASICs.",
  linksBehind: true,
  root: {
    id: "node",
    kind: "node",
    label: "Vera Rubin NVL72",
    zoomable: true,
    unitDoc: "node",
    layout: { type: "absolute", size: { w: RACK_W, h: RACK_H }, boxes: rackBoxes() },
    children: [
      ...Array.from({ length: 72 }, (_, i) => ({
        id: `gpu-${i}`,
        kind: "gpu" as const,
        label: `GPU ${i} · tray ${Math.floor(i / 4)}`,
        shortLabel: `GPU ${i}`,
        zoomable: true,
        unitDoc: "gpu",
      })),
      ...Array.from({ length: 36 }, (_, i) => ({
        id: `cpu-${i}`,
        kind: "cpu" as const,
        label: `Vera CPU ${i} · tray ${Math.floor(i / 2)}`,
        shortLabel: `Vera ${i}`,
        unitDoc: "cpu",
        metrics: veraMetrics,
      })),
      {
        id: "spine",
        kind: "link" as const,
        label: "NVLink 6 spine · passive copper cable cartridges",
        shortLabel: "NVLink spine",
        unitDoc: "nvlink-spine",
        metrics: [count("count.cartridges", "Passive cable cartridges", 4, [...vr("Chapter 1: NVLink passive copper cable cartridge backplane"), ...tuning("NVLink 6 Domain")], "datasheet")],
      },
      ...Array.from({ length: 9 }, (_, s) => ({
        id: `switch-${s}`,
        kind: "nvswitch" as const,
        label: `NVLink 6 switch tray ${s}`,
        shortLabel: `Switch ${s}`,
        unitDoc: "nvswitch",
        metrics: switchTrayMetrics,
      })),
    ],
  },
  links: [
    // NVLink-C2C inside each superchip: one Vera CPU, two Rubin GPUs.
    ...Array.from({ length: 36 }, (_, c) =>
      [0, 1].map((k) => ({ from: `cpu-${c}`, to: `gpu-${2 * c + k}`, kind: "nvlink" as const, label: c === 0 && k === 0 ? "NVLink-C2C · 1.8 TB/s" : undefined })),
    ).flat(),
    // Every GPU into the NVLink spine, every switch tray onto it: one all-to-all domain.
    ...Array.from({ length: 72 }, (_, g) => ({ from: `gpu-${g}`, to: "spine", kind: "nvlink" as const, label: g === 3 ? "NVLink 6 · 3.6 TB/s per GPU" : undefined })),
    ...Array.from({ length: 9 }, (_, s) => ({ from: `switch-${s}`, to: "spine", kind: "nvlink" as const, weight: 3 })),
  ],
  metrics: [
    count("count.trays.compute", "Compute trays", 18, vr("§1.1 Rack Configuration"), "datasheet"),
    count("count.trays.switch", "NVLink 6 switch trays", 9, vr("§1.1 Rack Configuration"), "datasheet"),
    count("count.nvswitch", "NVSwitch ASICs (NVLink 6)", 36, [...tuning("NVLink 6 Domain"), ...vr("§1.3: 4 ASICs per tray × 9 trays")], "datasheet"),
    count("count.nvswitch.ports", "NVLink 6 ports per NVSwitch ASIC", 72, vr("§1.3 NVLink Switch Trays"), "datasheet"),
    count("count.cpus", "Vera CPUs", 36, page("Specifications: Configuration"), "datasheet"),
    { key: "bandwidth.nvlink.gpu", label: "NVLink 6 per GPU (all-to-all)", value: 3.6e12, unit: "bytes_per_s", provenance: "whitepaper", sources: [...blog("NVLink 6"), cite("rubin-press")], note: "Bidirectional. NVIDIA's spec table lists 3 TB/s per GPU for an at-scale AI factory (DSX MaxLPS)." },
    { key: "bandwidth.nvlink.rack", label: "NVLink bandwidth per rack (NVIDIA figure)", value: 260e12, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("rubin-press"), ...platform("Figure 10")], note: "NVIDIA's spec table lists 216 TB/s for an at-scale AI factory (DSX MaxLPS)." },
    count("count.cx9.tray", "ConnectX-9 SuperNIC ASICs per compute tray", 8, tuning("Rack Topology"), "datasheet"),
    { key: "bandwidth.cx9.gpu", label: "ConnectX-9 bandwidth per GPU", value: 1.6e12 / 8, unit: "bytes_per_s", provenance: "whitepaper", sources: platform("Figure 3: compute tray"), note: "1.6 Tb/s per GPU." },
    count("count.bf4.tray", "BlueField-4 DPUs per compute tray", 1, [...tuning("Rack Topology"), ...vr("§1.2 Compute Trays")], "datasheet"),
    { key: "power.shelves", label: "Power shelf capacity (4 × 110 kW)", value: 440_000, unit: "watts", provenance: "derived", formula: "4 power shelves × 110 kW rating", sources: vr("§1.4 Power Shelves"), note: "Shelf rating, not the rack's power draw, which NVIDIA does not state in these sources." },
  ],
  extras: {
    title: "Vera CPU",
    metrics: [
      ...veraMetrics,
      { key: "vera.memory.rack", label: "LPDDR5X per rack (max)", value: 54e12, unit: "bytes", provenance: "datasheet", sources: page("Specifications: CPU Memory") },
    ],
  },
  notes: [
    "Schematic, not the physical rack elevation: compute trays are drawn as two banks of nine with the switch trays alongside. Each tray holds two superchips, one Vera CPU with two Rubin GPUs over NVLink-C2C.",
    "Every GPU connects to the NVLink 6 switch trays through four passive copper cable cartridges at the back of the rack (drawn as one spine). NVIDIA does not publish how each GPU's links are split across the 36 NVSwitch ASICs.",
    "NVIDIA's NVL72 spec table quotes some per-GPU figures for an at-scale AI factory with DSX MaxLPS power management (19.2 TB/s HBM4, 3 TB/s NVLink); its architecture blogs give the peaks shown here (22 TB/s, 3.6 TB/s).",
  ],
};

/* -------------------------------- Die ---------------------------------- */

const rubin: DieInput = {
  id: "rubin",
  name: "Rubin",
  architecture: "rubin",
  root: gpuRoot,
  facts: {
    process: "TSMC 3 nm class (N3P), as reported by Wccftech; not stated on NVIDIA's Rubin pages",
  },
  metrics: [
    count("die.dies", "Compute dies (reticle-limited)", 2, [...blog("How does Rubin GPU architecture support agentic workloads?"), ...platform("Table 2")]),
    count("die.gpcs", "GPCs", 8, diagram),
    count("die.sms", "SMs (full chip)", 224, [...blog("How does Rubin GPU architecture support agentic workloads?"), ...platform("Rubin GPU")]),
    count("die.tensor", "Tensor Cores (full chip)", 896, [...blog("How does Rubin GPU architecture support agentic workloads?"), ...diagram]),
    count("die.hbmctrl", "HBM controller blocks", 8, diagram),
    count("die.transistors", "Transistors (full chip)", 336e9, [...blog("How does Rubin GPU architecture support agentic workloads?"), ...platform("Table 2")]),
    unpublished("die.l2", "L2 cache", "bytes", "NVIDIA shows four L2 blocks (two per die) but does not give their size."),
  ],
  nodeTemplates: [nvl72],
};

export const rubinDie: Die = defineDie(rubin);
