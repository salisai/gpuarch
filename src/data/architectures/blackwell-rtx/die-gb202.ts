import { defineDie } from "@/data/define";
import type { Box, Die, DieInput, DieNodeInput, MetricInput, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * Full GB202 topology (NVIDIA RTX Blackwell GPU Architecture whitepaper): 12 GPCs × 8 TPCs ×
 * 2 SMs = 192 SMs, sixteen 32-bit memory controllers (512-bit), 128 MB of L2. Each GPC has a Raster
 * Engine and two ROP partitions of eight ROPs; each TPC a PolyMorph Engine and two SMs. Geometry
 * follows Figure 3 (die), Figure 4 (GPC) and Figure 5 (SM).
 */

const KB = 1024;
const MB = 1e6;

const wp = (locator?: string) => [cite("rtx-blackwell-whitepaper", locator)];
const fig5 = (what: string) => wp(`Figure 5: Blackwell SM, ${what}`);
const SM_TEXT = "SM Architecture: \"each SM includes 128 CUDA Cores, one Blackwell Fourth-Generation RT Core, four Blackwell Fifth-Generation Tensor Cores, 4 Texture Units, a 256 KB Register File, and 128 KB of L1/Shared Memory\"";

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
  sources: [...wp(SM_TEXT), ...fig5("four partitions")],
});

const unpublished = (key: string, label: string, unit: MetricInput["unit"] = "count", note?: string): MetricInput => ({ key, label, value: null, unit, provenance: "unpublished", ...(note ? { note } : {}) });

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
      perPartition("count.fp32", "FP32 / INT32 cores", 128, "CUDA cores"),
      count("count.tensor", "Tensor Cores (5th gen)", 1, fig5("one Tensor Core per partition")),
      { key: "capacity.rf", label: "Register file", value: 64 * KB, unit: "bytes", provenance: "derived", formula: "256 KB per SM ÷ 4 partitions", sources: wp(SM_TEXT), note: "16,384 × 32-bit registers (Figure 5)" },
    ],
    layout: {
      type: "absolute",
      size: { w: 400, h: 340 },
      boxes: {
        scheduler: { x: 0, y: 0, w: 400, h: 22 },
        "register-file": { x: 0, y: 28, w: 400, h: 40 },
        fp32: { x: 0, y: 74, w: 220, h: 228 },
        "tensor-core": { x: 228, y: 74, w: 172, h: 228 },
        ldst: { x: 0, y: 308, w: 300, h: 32 },
        sfu: { x: 306, y: 308, w: 94, h: 32 },
      },
    },
    children: [
      {
        id: "scheduler",
        kind: "scheduler",
        label: "L0 I-Cache + Warp Scheduler + Dispatch (32 thread/clk)",
        shortLabel: "Sched",
        unitDoc: "scheduler",
        metrics: [count("rate.issue.threads", "Threads per clock", 32, fig5("\"L0 i-Cache + Warp Scheduler + Dispatch (32 thread/clk)\"")), unpublished("capacity.l0i", "L0 instruction cache size", "bytes")],
      },
      {
        id: "register-file",
        kind: "register-file",
        label: "Register File · 16,384 × 32-bit",
        shortLabel: "RF 64 KB",
        unitDoc: "register-file",
        metrics: [
          { key: "capacity.rf", label: "Capacity", value: 64 * KB, unit: "bytes", provenance: "derived", formula: "256 KB per SM ÷ 4 partitions", sources: wp(SM_TEXT) },
          count("count.registers", "32-bit registers", 16384, fig5("\"Register File (16,384 x 32-bit)\"")),
        ],
      },
      {
        id: "fp32",
        kind: "fp32-core",
        label: "FP32 / INT32",
        repeat: 32,
        repeatCols: 4,
        unitDoc: "fp32-core",
        metrics: [perPartition("count.fp32", "FP32 / INT32 cores in this SMSP", 128, "CUDA cores")],
      },
      { id: "tensor-core", kind: "tensor-core", label: "Tensor Core (5th gen)", shortLabel: "TC", unitDoc: "tensor-core", metrics: [count("count.tensor", "Tensor Cores in this SMSP", 1, fig5("one Tensor Core per partition"))] },
      { id: "ldst", kind: "ldst", label: "LD/ST", repeat: 4, repeatCols: 4, unitDoc: "ldst", metrics: [count("count.ldst", "LD/ST units in this SMSP", 4, fig5("four LD/ST units per partition"))] },
      { id: "sfu", kind: "sfu", label: "SFU", unitDoc: "sfu", metrics: [unpublished("count.sfu", "Special function units", "count", "Figure 5 draws one SFU block per partition without a unit count.")] },
    ],
  };
}

/* -------------------------------- SM ----------------------------------- */

const texture = count("count.texture", "Texture units per SM", 4, wp(SM_TEXT));

const smMetrics: MetricInput[] = [
  count("count.smsp", "Sub-partitions (SMSPs)", 4, fig5("four partitions")),
  count("count.fp32", "FP32 / INT32 CUDA cores", 128, wp(SM_TEXT)),
  count("count.fp64", "FP64 cores", 2, wp("Figure 3 note: \"384 FP64 Cores (two per SM)\"")),
  count("count.tensor", "Tensor Cores (5th gen)", 4, wp(SM_TEXT)),
  count("count.rt", "RT Cores (4th gen)", 1, wp(SM_TEXT)),
  { key: "capacity.l1smem", label: "L1 data cache + shared memory", value: 128 * KB, unit: "bytes", provenance: "whitepaper", sources: wp(SM_TEXT) },
  { key: "capacity.rf", label: "Register file", value: 256 * KB, unit: "bytes", provenance: "whitepaper", sources: wp(SM_TEXT) },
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
      size: { w: 820, h: 1035 },
      boxes: {
        "smsp-0": { x: 0, y: 0, w: 404, h: 387 },
        "smsp-1": { x: 416, y: 0, w: 404, h: 387 },
        "smsp-2": { x: 0, y: 397, w: 404, h: 387 },
        "smsp-3": { x: 416, y: 397, w: 404, h: 387 },
        fp64: { x: 0, y: 792, w: 120, h: 44 },
        "l1-smem": { x: 130, y: 792, w: 690, h: 44 },
        texture: { x: 0, y: 844, w: 820, h: 38 },
        "rt-core": { x: 0, y: 890, w: 820, h: 145 },
      },
    },
    children: [
      smsp(0),
      smsp(1),
      smsp(2),
      smsp(3),
      {
        id: "fp64",
        kind: "fp64-core",
        label: "FP64",
        repeat: 2,
        repeatCols: 2,
        unitDoc: "fp64-core",
        metrics: [count("count.fp64", "FP64 cores per SM", 2, wp("Figure 3 note: \"384 FP64 Cores (two per SM) which are not depicted in the above diagram\""))],
      },
      {
        id: "l1-smem",
        kind: "l1-smem",
        label: "128 KB L1 Data Cache / Shared Memory",
        shortLabel: "L1/SMEM",
        unitDoc: "l1-smem",
        metrics: [
          { key: "capacity.l1smem", label: "Combined capacity", value: 128 * KB, unit: "bytes", provenance: "whitepaper", sources: wp(SM_TEXT) },
          unpublished("capacity.smem.max", "Max shared memory carve-out", "bytes", "Not given in the RTX Blackwell whitepaper."),
        ],
      },
      { id: "texture", kind: "texture", label: "Tex", repeat: 4, repeatCols: 4, unitDoc: "texture", metrics: [texture] },
      {
        id: "rt-core",
        kind: "rt-core",
        label: "RT Core (4th gen)",
        shortLabel: "RT",
        unitDoc: "rt-core",
        metrics: [count("count.rt", "RT Cores per SM", 1, wp(SM_TEXT))],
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
    layout: {
      type: "absolute",
      size: { w: 1510, h: 1090 },
      boxes: {
        polymorph: { x: 0, y: 0, w: 1510, h: 80 },
        "sm-0": { x: 0, y: 90, w: 745, h: 1000 },
        "sm-1": { x: 765, y: 90, w: 745, h: 1000 },
      },
    },
    metrics: [count("count.sm", "SMs per TPC", 2, wp("GB202: \"Each TPC includes one PolyMorph Engine and two SMs\""))],
    children: [
      { id: "polymorph", kind: "polymorph", label: "PolyMorph Engine", shortLabel: "PolyMorph", unitDoc: "polymorph" },
      sm(gpc, i, 0),
      sm(gpc, i, 1),
    ],
  };
}

const GPC_TEXT = "GB202: \"Each GPC includes a dedicated Raster Engine, two Raster Operations (ROPs) partitions, with each partition containing eight individual ROP units, and eight TPCs\"";

function gpc(i: number): DieNodeInput {
  const tpcBoxes: Record<string, Box> = {};
  // Figure 4 draws the eight TPCs in one row; two rows of four keep each TPC and SM legible when zoomed.
  for (let t = 0; t < 8; t++) tpcBoxes[`tpc-${t}`] = { x: (t % 4) * 310, y: t < 4 ? 60 : 317, w: 300, h: 247 };
  return {
    id: `gpc-${i}`,
    kind: "gpc",
    label: `GPC ${i}`,
    shortLabel: `G${i}`,
    zoomable: true,
    unitDoc: "gpc",
    layout: {
      type: "absolute",
      size: { w: 1230, h: 624 },
      boxes: {
        raster: { x: 0, y: 0, w: 1230, h: 50 },
        ...tpcBoxes,
        "rop-0": { x: 0, y: 574, w: 610, h: 50 },
        "rop-1": { x: 620, y: 574, w: 610, h: 50 },
      },
    },
    metrics: [count("count.tpc", "TPC slots", 8, wp(GPC_TEXT)), count("count.rop.gpc", "ROPs", 16, wp("Figure 4: \"8 TPCs, 16 SMs, and 16 ROPs\""))],
    children: [
      { id: "raster", kind: "raster", label: "Raster Engine", unitDoc: "raster" },
      ...Array.from({ length: 8 }, (_, t) => tpc(i, t)),
      ...[0, 1].map((r) => ({
        id: `rop-${r}`,
        kind: "rop" as const,
        label: `ROP partition · 8 ROPs`,
        shortLabel: "ROP",
        repeat: 8,
        repeatCols: 8,
        unitDoc: "rop",
        metrics: [count("count.rop.partition", "ROP units in this partition", 8, wp(GPC_TEXT))],
      })),
    ],
  };
}

/* -------------------------------- GPU ---------------------------------- */

const DIE_W = 2700;
const DIE_H = 700;
const GPC_X = [120, 532, 944, 1356, 1768, 2180];
const GPC_W = 400;
const TOP_Y = 124;
const BOTTOM_Y = 456;
const GPC_H = 236;

function dieBoxes(): Record<string, Box> {
  const boxes: Record<string, Box> = {
    pcie: { x: 120, y: 8, w: 2460, h: 32 },
    amp: { x: 120, y: 46, w: 1224, h: 32 },
    gigathread: { x: 1356, y: 46, w: 1224, h: 32 },
    ofa: { x: 120, y: 84, w: 300, h: 32 },
    nvenc: { x: 428, y: 84, w: 1072, h: 32 },
    nvdec: { x: 1508, y: 84, w: 1072, h: 32 },
    l2: { x: 120, y: 368, w: 2460, h: 80 },
  };
  GPC_X.forEach((x, i) => {
    boxes[`gpc-${i}`] = { x, y: TOP_Y, w: GPC_W, h: GPC_H };
    boxes[`gpc-${i + 6}`] = { x, y: BOTTOM_Y, w: GPC_W, h: GPC_H };
  });
  for (let m = 0; m < 8; m++) {
    const y = TOP_Y + m * 71;
    boxes[`mc-${m}`] = { x: 20, y, w: 90, h: 66 };
    boxes[`mc-${m + 8}`] = { x: 2590, y, w: 90, h: 66 };
  }
  return boxes;
}

const gpuRoot: DieNodeInput = {
  id: "gpu",
  kind: "gpu",
  label: "GB202",
  zoomable: true,
  unitDoc: "gpu",
  layout: { type: "absolute", size: { w: DIE_W, h: DIE_H }, boxes: dieBoxes() },
  children: [
    { id: "pcie", kind: "pcie", label: "PCI Express 5.0 Host Interface", shortLabel: "PCIe 5.0", unitDoc: "pcie" },
    { id: "amp", kind: "gigathread", label: "AI Management Processor (AMP)", shortLabel: "AMP", unitDoc: "amp" },
    { id: "gigathread", kind: "gigathread", label: "GigaThread Engine", shortLabel: "GigaThread", unitDoc: "gigathread" },
    { id: "ofa", kind: "media", label: "Optical Flow Engine", shortLabel: "OFA", unitDoc: "media" },
    {
      id: "nvenc",
      kind: "media",
      label: "NVENC (9th gen) · 4 on the full die",
      shortLabel: "NVENC",
      repeat: 4,
      repeatCols: 4,
      unitDoc: "media",
      metrics: [count("die.nvenc", "NVENC engines on the full die", 4, wp("Figure 3: GB202 block diagram"))],
    },
    {
      id: "nvdec",
      kind: "media",
      label: "NVDEC (6th gen) · 4 on the full die",
      shortLabel: "NVDEC",
      repeat: 4,
      repeatCols: 4,
      unitDoc: "media",
      metrics: [count("die.nvdec", "NVDEC engines on the full die", 4, wp("Figure 3: GB202 block diagram"))],
    },
    ...Array.from({ length: 6 }, (_, i) => gpc(i)),
    {
      id: "l2",
      kind: "l2",
      label: "L2 Cache",
      unitDoc: "l2",
      metrics: [{ key: "capacity.l2.die", label: "Full-die capacity", value: 128 * MB, unit: "bytes", provenance: "whitepaper", sources: wp("GB202: \"The full GB202 GPU includes 128 MB of L2 cache\""), note: "Appendix A prints 131,072 KB." }],
    },
    ...Array.from({ length: 6 }, (_, i) => gpc(i + 6)),
    ...Array.from({ length: 16 }, (_, i) => ({
      id: `mc-${i}`,
      kind: "memory-controller" as const,
      label: `Memory controller ${i}`,
      shortLabel: `MC${i}`,
      unitDoc: "memory-controller",
      metrics: [{ key: "width.mc", label: "Interface width", value: 32, unit: "bits" as const, provenance: "whitepaper" as const, sources: wp("GB202: \"a 512-bit memory interface with sixteen 32-bit memory controllers\"") }],
    })),
  ],
};

/* ------------------------- Node: a desktop PC -------------------------- */

const desktop: NodeTemplateInput = {
  id: "desktop-1-card",
  label: "Desktop PC · one graphics card",
  description:
    "A GeForce card is a standalone GPU: one card in a PC, talking to the CPU and system memory over PCI Express 5.0, the only interconnect NVIDIA lists for it.",
  root: {
    id: "node",
    kind: "node",
    label: "Desktop PC",
    zoomable: true,
    unitDoc: "node",
    layout: {
      type: "absolute",
      size: { w: 3300, h: 1600 },
      boxes: {
        "gpu-0": { x: 300, y: 200, w: 2700, h: 700 },
        host: { x: 900, y: 1150, w: 1500, h: 250 },
      },
    },
    children: [
      { id: "gpu-0", kind: "gpu", label: "GeForce RTX 5090", shortLabel: "RTX 5090", zoomable: true, unitDoc: "gpu" },
      { id: "host", kind: "pcie", label: "Host PC · CPU, system memory, PCIe 5.0 slot", shortLabel: "Host", unitDoc: "pcie" },
    ],
  },
  links: [{ from: "gpu-0", to: "host", kind: "pcie", label: "PCI Express 5.0" }],
  metrics: [count("count.gpus", "GPUs", 1, wp("Appendix A: GeForce RTX 5090"))],
  notes: ["A single consumer graphics card: the node view is the PC around it. The RTX 5090 specification lists PCI Express Gen 5 as its interface and no NVLink."],
};

/* -------------------------------- Die ---------------------------------- */

const gb202: DieInput = {
  id: "gb202",
  name: "GB202",
  architecture: "blackwell-rtx",
  root: gpuRoot,
  facts: { process: "TSMC 4nm 4N NVIDIA Custom Process" },
  metrics: [
    count("die.gpcs", "GPCs", 12, wp("Blackwell GB202 GPU")),
    count("die.tpcs", "TPCs", 96, wp("Blackwell GB202 GPU")),
    count("die.sms", "SMs (full die)", 192, wp("Blackwell GB202 GPU")),
    count("die.fp32", "CUDA cores (full die)", 24576, wp("Blackwell GB202 GPU")),
    count("die.tensor", "Tensor Cores (full die)", 768, wp("Blackwell GB202 GPU")),
    count("die.rt", "RT Cores (full die)", 192, wp("Blackwell GB202 GPU")),
    count("die.texture", "Texture units (full die)", 768, wp("Blackwell GB202 GPU")),
    count("die.rop", "ROPs (full die)", 192, wp("Appendix A")),
    count("die.fp64", "FP64 cores (full die)", 384, wp("Figure 3 note")),
    count("die.mc", "Memory controllers (32-bit)", 16, wp("Blackwell GB202 GPU")),
    { key: "die.l2", label: "L2 cache (full die)", value: 128 * MB, unit: "bytes", provenance: "whitepaper", sources: wp("Blackwell GB202 GPU"), note: "Appendix A prints 131,072 KB." },
    count("die.transistors", "Transistors", 92.2e9, wp("Appendix A: \"92.2 billion transistors\"")),
    { key: "die.area", label: "Die size", value: 750, unit: "mm2", provenance: "whitepaper", sources: wp("Appendix A, Table 3: Die Size") },
  ],
  nodeTemplates: [desktop],
};

export const gb202Die: Die = defineDie(gb202);
