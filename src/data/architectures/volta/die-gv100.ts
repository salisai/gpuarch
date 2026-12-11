import { defineDie } from "@/data/define";
import type { Box, Die, DieInput, DieNodeInput, MetricInput, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * Full GV100 topology (NVIDIA Tesla V100 GPU Architecture whitepaper, "GV100 GPU Hardware
 * Architecture In-Depth"): 6 GPCs × 7 TPCs × 2 SMs = 84 SMs, eight 512-bit memory controllers
 * (a pair per HBM2 stack), 6,144 KB of L2. Geometry follows Figure 4: PCIe and the GigaThread
 * Engine on top, GPCs in two rows of three around the L2 band, HBM2 and memory controllers on the
 * left and right edges, the High-Speed Hub and six NVLinks along the bottom. The SM follows Figure 5.
 */

const KB = 1024;
const MB = 1e6;

const wp = (locator?: string) => [cite("volta-whitepaper", locator)];
const fig5 = (what: string) => wp(`Figure 5: Volta GV100 SM, ${what}`);
const t2 = (row: string) => wp(`Table 2: ${row}`);

const count = (key: string, label: string, value: number, sources: MetricInput["sources"], provenance: MetricInput["provenance"] = "whitepaper"): MetricInput => ({
  key,
  label,
  value,
  unit: "count",
  provenance,
  sources,
});

const PARTITION = "Volta Streaming Multiprocessor: \"each with 16 FP32 Cores, 8 FP64 Cores, 16 INT32 Cores, two … Tensor Cores …, a new L0 instruction cache, one warp scheduler, one dispatch unit, and a 64 KB Register File\"";

/* ------------------------------- SMSP ---------------------------------- */

function smsp(i: number): DieNodeInput {
  return {
    id: `smsp-${i}`,
    kind: "smsp",
    label: `Processing block ${i}`,
    shortLabel: `P${i}`,
    zoomable: true,
    unitDoc: "smsp",
    metrics: [
      count("count.fp32", "FP32 cores", 16, wp(PARTITION)),
      count("count.int32", "INT32 cores", 16, wp(PARTITION)),
      count("count.fp64", "FP64 cores", 8, wp(PARTITION)),
      count("count.tensor", "Tensor Cores (1st gen)", 2, wp(PARTITION)),
      { key: "capacity.rf", label: "Register file", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: wp(PARTITION), note: "16,384 × 32-bit registers (Figure 5)" },
    ],
    layout: {
      type: "absolute",
      // Matches the block's content aspect (≈ 2.25) inside the SM.
      size: { w: 400, h: 178 },
      boxes: {
        icache: { x: 0, y: 0, w: 400, h: 14 },
        scheduler: { x: 0, y: 17, w: 197, h: 14 },
        dispatch: { x: 203, y: 17, w: 197, h: 14 },
        "register-file": { x: 0, y: 34, w: 400, h: 22 },
        fp64: { x: 0, y: 60, w: 60, h: 88 },
        int32: { x: 66, y: 60, w: 76, h: 88 },
        fp32: { x: 148, y: 60, w: 76, h: 88 },
        "tensor-core": { x: 230, y: 60, w: 170, h: 88 },
        ldst: { x: 0, y: 152, w: 300, h: 26 },
        sfu: { x: 306, y: 152, w: 94, h: 26 },
      },
    },
    children: [
      { id: "icache", kind: "icache", label: "L0 Instruction Cache", shortLabel: "L0 I$", unitDoc: "icache", metrics: [{ key: "capacity.l0i", label: "L0 instruction cache size", value: null, unit: "bytes", provenance: "unpublished" }] },
      {
        id: "scheduler",
        kind: "scheduler",
        label: "Warp Scheduler (32 thread/clk)",
        shortLabel: "Sched",
        unitDoc: "scheduler",
        metrics: [count("rate.issue.threads", "Threads per clock", 32, fig5("\"Warp Scheduler (32 thread/clk)\""))],
      },
      {
        id: "dispatch",
        kind: "dispatch",
        label: "Dispatch Unit (32 thread/clk)",
        shortLabel: "Disp",
        unitDoc: "dispatch",
        metrics: [count("rate.dispatch", "Threads dispatched per clock", 32, fig5("\"Dispatch Unit (32 thread/clk)\""))],
      },
      {
        id: "register-file",
        kind: "register-file",
        label: "Register File · 16,384 × 32-bit",
        shortLabel: "RF 64 KB",
        unitDoc: "register-file",
        metrics: [
          { key: "capacity.rf", label: "Capacity", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: wp(PARTITION) },
          count("count.registers", "32-bit registers", 16384, fig5("\"Register File (16,384 x 32-bit)\"")),
        ],
      },
      { id: "fp64", kind: "fp64-core", label: "FP64", repeat: 8, repeatCols: 1, unitDoc: "fp64-core", metrics: [count("count.fp64", "FP64 cores in this block", 8, wp(PARTITION))] },
      { id: "int32", kind: "int32-core", label: "INT32", repeat: 16, repeatCols: 2, unitDoc: "int32-core", metrics: [count("count.int32", "INT32 cores in this block", 16, wp(PARTITION))] },
      { id: "fp32", kind: "fp32-core", label: "FP32", repeat: 16, repeatCols: 2, unitDoc: "fp32-core", metrics: [count("count.fp32", "FP32 cores in this block", 16, wp(PARTITION))] },
      {
        id: "tensor-core",
        kind: "tensor-core",
        label: "Tensor Cores",
        shortLabel: "TC",
        repeat: 2,
        repeatCols: 2,
        unitDoc: "tensor-core",
        metrics: [
          count("count.tensor", "Tensor Cores in this block", 2, wp(PARTITION)),
          count("tc.fma", "FP16 FMA per clock per Tensor Core", 64, wp("Tensor Cores: \"each Tensor Core performs 64 floating point FMA operations per clock\"")),
        ],
      },
      { id: "ldst", kind: "ldst", label: "LD/ST", repeat: 8, repeatCols: 8, unitDoc: "ldst", metrics: [count("count.ldst", "LD/ST units in this block", 8, fig5("eight LD/ST units per processing block"))] },
      {
        id: "sfu",
        kind: "sfu",
        label: "SFU",
        unitDoc: "sfu",
        metrics: [{ key: "count.sfu", label: "Special function units", value: null, unit: "count", provenance: "unpublished", note: "Figure 5 draws one SFU block per processing block without a unit count." }],
      },
    ],
  };
}

/* -------------------------------- SM ----------------------------------- */

const texture: MetricInput = count("count.texture", "Texture units per SM", 4, wp("GV100 GPU Hardware Architecture: \"Four texture units\" per SM"));

const smMetrics: MetricInput[] = [
  count("count.smsp", "Processing blocks (partitions)", 4, wp("Volta Streaming Multiprocessor: \"partitioned into four processing blocks\"")),
  count("count.fp32", "FP32 cores", 64, wp("GV100 GPU Hardware Architecture: 64 FP32 cores per SM")),
  count("count.fp64", "FP64 cores", 32, wp("GV100 GPU Hardware Architecture: 32 FP64 cores per SM")),
  count("count.int32", "INT32 cores", 64, wp("GV100 GPU Hardware Architecture: 64 INT32 cores per SM")),
  count("count.tensor", "Tensor Cores (1st gen)", 8, wp("Tensor Cores: \"eight (8) per SM and two (2) per each processing block\"")),
  { key: "capacity.l1smem", label: "L1 data cache + shared memory", value: 128 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("Enhanced L1 Data Cache and Shared Memory: \"The combined capacity is 128 KB/SM\"") },
  { key: "capacity.smem.max", label: "Max shared memory per SM", value: 96 * KB, unit: "bytes", provenance: "whitepaper", sources: t2("Shared Memory Size / SM, configurable up to 96 KB") },
  { key: "capacity.rf", label: "Register file", value: 256 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("Table 1: Register File Size / SM"), note: "65,536 × 32-bit registers (Table 2)" },
  count("limit.threads", "Max resident threads", 2048, t2("Max Threads / SM")),
  count("limit.warps", "Max resident warps", 64, t2("Max Warps / SM")),
  count("limit.blocks", "Max resident blocks", 32, t2("Max Thread Blocks / SM")),
  count("limit.regs.thread", "Max registers per thread", 255, t2("Max Registers / Thread"), "whitepaper"),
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
      // Matches the SM's content aspect (≈ 1.5) inside a 4-column GPC, so nothing is drawn stretched.
      size: { w: 820, h: 547 },
      boxes: {
        icache: { x: 0, y: 0, w: 820, h: 24 },
        "smsp-0": { x: 0, y: 30, w: 404, h: 210 },
        "smsp-1": { x: 416, y: 30, w: 404, h: 210 },
        "smsp-2": { x: 0, y: 246, w: 404, h: 210 },
        "smsp-3": { x: 416, y: 246, w: 404, h: 210 },
        "l1-smem": { x: 0, y: 464, w: 820, h: 40 },
        texture: { x: 0, y: 512, w: 820, h: 35 },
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
        label: "128 KB L1 Data Cache / Shared Memory",
        shortLabel: "L1/SMEM",
        unitDoc: "l1-smem",
        metrics: [
          { key: "capacity.l1smem", label: "Combined capacity", value: 128 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("Enhanced L1 Data Cache and Shared Memory") },
          { key: "capacity.smem.max", label: "Max shared memory carve-out", value: 96 * KB, unit: "bytes", provenance: "whitepaper", sources: t2("Shared Memory Size / SM") },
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
    layout: { type: "grid", cols: 1, gap: 10 },
    metrics: [count("count.sm", "SMs per TPC", 2, wp("GV100 GPU Hardware Architecture: \"Seven TPCs (each including two SMs)\""))],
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
    layout: { type: "grid", cols: 4, gap: 6 },
    metrics: [count("count.tpc", "TPC slots", 7, wp("GV100 GPU Hardware Architecture: \"Seven TPCs\" per GPC"))],
    children: Array.from({ length: 7 }, (_, t) => tpc(i, t)),
  };
}

/* -------------------------------- GPU ---------------------------------- */

const GPC_X = [180, 598, 1016];
const GPC_W = 404;
const TOP_Y = 96;
const BOTTOM_Y = 544;
const GPC_H = 360;
const MC_Y = [96, 290, 544, 738];
const MC_H = 166;

function dieBoxes(): Record<string, Box> {
  const boxes: Record<string, Box> = {
    pcie: { x: 180, y: 8, w: 1240, h: 36 },
    gigathread: { x: 180, y: 50, w: 1240, h: 36 },
    l2: { x: 180, y: 466, w: 1240, h: 68 },
    hshub: { x: 180, y: 912, w: 1240, h: 28 },
    nvlink: { x: 180, y: 948, w: 1240, h: 44 },
    "hbm-0": { x: 16, y: TOP_Y, w: 110, h: GPC_H },
    "hbm-1": { x: 16, y: BOTTOM_Y, w: 110, h: GPC_H },
    "hbm-2": { x: 1474, y: TOP_Y, w: 110, h: GPC_H },
    "hbm-3": { x: 1474, y: BOTTOM_Y, w: 110, h: GPC_H },
  };
  GPC_X.forEach((x, i) => {
    boxes[`gpc-${i}`] = { x, y: TOP_Y, w: GPC_W, h: GPC_H };
    boxes[`gpc-${i + 3}`] = { x, y: BOTTOM_Y, w: GPC_W, h: GPC_H };
  });
  MC_Y.forEach((y, i) => {
    boxes[`mc-${i}`] = { x: 134, y, w: 38, h: MC_H };
    boxes[`mc-${i + 4}`] = { x: 1428, y, w: 38, h: MC_H };
  });
  return boxes;
}

const gpuRoot: DieNodeInput = {
  id: "gpu",
  kind: "gpu",
  label: "GV100",
  zoomable: true,
  unitDoc: "gpu",
  layout: { type: "absolute", size: { w: 1600, h: 1000 }, boxes: dieBoxes() },
  children: [
    { id: "pcie", kind: "pcie", label: "PCI Express 3.0 Host Interface", shortLabel: "PCIe 3.0", unitDoc: "pcie" },
    { id: "gigathread", kind: "gigathread", label: "GigaThread Engine", shortLabel: "GigaThread", unitDoc: "gigathread" },
    ...Array.from({ length: 3 }, (_, i) => gpc(i)),
    {
      id: "l2",
      kind: "l2",
      label: "L2 Cache",
      unitDoc: "l2",
      metrics: [{ key: "capacity.l2.die", label: "Full-die capacity", value: 6144 * KB, unit: "bytes", provenance: "whitepaper", sources: wp("GV100 GPU Hardware Architecture: \"a total of 6144 KB of L2 cache\""), note: "6,144 KB." }],
    },
    ...Array.from({ length: 3 }, (_, i) => gpc(i + 3)),
    ...Array.from({ length: 4 }, (_, i) => ({
      id: `hbm-${i}`,
      kind: "hbm" as const,
      label: `HBM2 ${i}`,
      unitDoc: "hbm",
      metrics: [count("stack.dies", "DRAM dies per stack", 4, wp("HBM2 Memory Architecture: \"four memory dies per HBM2 stack, and four stacks\""))],
    })),
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `mc-${i}`,
      kind: "memory-controller" as const,
      label: `Memory controller ${i}`,
      shortLabel: `MC${i}`,
      unitDoc: "memory-controller",
      metrics: [{ key: "width.mc", label: "Interface width", value: 512, unit: "bits" as const, provenance: "whitepaper" as const, sources: wp("GV100 GPU Hardware Architecture: \"Eight 512-bit memory controllers (4096 bits total)\""), note: "Each HBM2 stack is controlled by a pair of memory controllers." }],
    })),
    { id: "hshub", kind: "link", label: "High-Speed Hub", shortLabel: "HSHUB", unitDoc: "hshub" },
    {
      id: "nvlink",
      kind: "nvlink",
      label: "NVLink 2 · 6 links",
      shortLabel: "NVLink",
      repeat: 6,
      repeatCols: 6,
      unitDoc: "nvlink",
      metrics: [
        count("count.nvlink", "NVLink links", 6, wp("NVLink: \"The number of links supported has been increased from four to six\"")),
        { key: "bandwidth.nvlink.link", label: "Per link, each direction", value: 25e9, unit: "bytes_per_s", provenance: "whitepaper", sources: wp("NVLink: \"Each link now provides 25 Gigabytes/second in each direction\"") },
        { key: "rate.nvlink.signal", label: "Signaling rate per lane", value: 25e9, unit: "hz", provenance: "whitepaper", sources: wp("NVLink: \"increases the signaling rate from 20 to 25 Gigabits/second\""), note: "25 Gb/s per differential pair; eight pairs form a sub-link in each direction (DGX-1 whitepaper §3)." },
      ],
    },
  ],
};

/* ---------------------- Node: DGX-1 with Tesla V100 -------------------- */

/*
 * NVIDIA's DGX-1 Figure 4 (hybrid cube mesh). Every GPU has six NVLinks. Doubled pairs (2 links,
 * 100 GB/s) form the ring 0-3-2-1-5-6-7-4-0; single links are 0-1, 4-5, the quad diagonals
 * 0-2, 1-3, 4-6, 5-7, and the cross links 3-7 and 2-6.
 */
const DOUBLE: [number, number][] = [[0, 3], [3, 2], [2, 1], [1, 5], [5, 6], [6, 7], [7, 4], [4, 0]];
const SINGLE: [number, number][] = [[0, 1], [4, 5], [0, 2], [1, 3], [4, 6], [5, 7], [3, 7], [2, 6]];

// Octagon-like placement keeps every NVLink visible: inner columns (GPUs 0/1, 4/5) sit high and
// low, outer columns (3/2, 7/6) sit in the middle, so the 3–7 and 2–6 links pass between them.
const SW = 1120;
const SH = 700;
const COL = { outerL: 300, innerL: 2100, innerR: 3780, outerR: 5580 };
const Y = { top: 1100, bottom: 3700, midTop: 1950, midBottom: 2850 };
const NODE_W = COL.outerR + SW + 300;
const NODE_H = Y.bottom + SH + 300;

const gpuBoxes: Record<string, Box> = {
  "gpu-0": { x: COL.innerL, y: Y.top, w: SW, h: SH },
  "gpu-1": { x: COL.innerL, y: Y.bottom, w: SW, h: SH },
  "gpu-3": { x: COL.outerL, y: Y.midTop, w: SW, h: SH },
  "gpu-2": { x: COL.outerL, y: Y.midBottom, w: SW, h: SH },
  "gpu-4": { x: COL.innerR, y: Y.top, w: SW, h: SH },
  "gpu-5": { x: COL.innerR, y: Y.bottom, w: SW, h: SH },
  "gpu-7": { x: COL.outerR, y: Y.midTop, w: SW, h: SH },
  "gpu-6": { x: COL.outerR, y: Y.midBottom, w: SW, h: SH },
  "cpu-0": { x: COL.outerL, y: 250, w: COL.innerL + SW - COL.outerL, h: 520 },
  "cpu-1": { x: COL.innerR, y: 250, w: COL.outerR + SW - COL.innerR, h: 520 },
};

const dgx = (locator: string) => [cite("dgx1-v100-whitepaper", locator)];

const cpuMetrics: MetricInput[] = [
  count("cpu.cores", "Cores (Intel Xeon E5-2698 v4)", 20, [...dgx("Figure 2: \"2X 20-Core Intel Xeon E5-2698 v4 2.2 GHz\""), ...wp("Table 3")], "datasheet"),
  { key: "cpu.clock", label: "Base clock", value: 2.2e9, unit: "hz", provenance: "datasheet", sources: dgx("Figure 2") },
];

const dgx1: NodeTemplateInput = {
  id: "dgx1-hybrid-cube-mesh",
  label: "DGX-1 with Tesla V100",
  description:
    "Eight V100 SXM2 GPUs wired directly to each other with NVLink in a hybrid cube mesh: no switch. Each GPU spends its six links on four neighbours, two of them over doubled links, so bandwidth between two GPUs depends on which pair you pick.",
  root: {
    id: "node",
    kind: "node",
    label: "DGX-1 (Tesla V100)",
    zoomable: true,
    unitDoc: "node",
    layout: { type: "absolute", size: { w: NODE_W, h: NODE_H }, boxes: gpuBoxes },
    children: [
      ...Array.from({ length: 8 }, (_, i) => ({ id: `gpu-${i}`, kind: "gpu" as const, label: `GPU ${i} · V100 SXM2`, shortLabel: `GPU ${i}`, zoomable: true, unitDoc: "gpu" })),
      ...[0, 1].map((c) => ({
        id: `cpu-${c}`,
        kind: "cpu" as const,
        label: `CPU ${c} · Xeon E5-2698 v4 · PCIe to GPUs ${c === 0 ? "0–3" : "4–7"}`,
        shortLabel: `CPU ${c}`,
        unitDoc: "cpu",
        metrics: cpuMetrics,
      })),
    ],
  },
  links: [
    ...DOUBLE.map(([a, b], k) => ({
      from: `gpu-${a}`,
      to: `gpu-${b}`,
      kind: "nvlink" as const,
      route: "chord" as const,
      weight: 2.5,
      ...(k === 0 ? { label: "2 NVLinks · 100 GB/s" } : {}),
    })),
    ...SINGLE.map(([a, b], k) => ({
      from: `gpu-${a}`,
      to: `gpu-${b}`,
      kind: "nvlink" as const,
      route: "chord" as const,
      ...(k === 6 ? { label: "1 NVLink · 50 GB/s" } : {}),
    })),
  ],
  metrics: [
    count("count.nvlink.gpu", "NVLinks per GPU", 6, dgx("§3.1: \"Each Tesla V100 GPU has six NVLink connection points\"")),
    { key: "bandwidth.nvlink.gpu", label: "NVLink per GPU (all six links)", value: 300e9, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("v100-datasheet", "Interconnect Bandwidth, V100 SXM2"), ...dgx("§2.1")], note: "Bidirectional. Unlike an NVSwitch system, no single peer gets all of it." },
    { key: "bandwidth.nvlink.link", label: "Per NVLink (bidirectional)", value: 50e9, unit: "bytes_per_s", provenance: "whitepaper", sources: dgx("§3: \"A single link supports up to 50 GB/s of bidirectional bandwidth\"") },
    { key: "bandwidth.nvlink.pair2", label: "Between a doubly linked pair", value: 100e9, unit: "bytes_per_s", provenance: "derived", formula: "2 NVLinks × 50 GB/s", sources: dgx("Figure 4") },
    { key: "count.nvlink.total", label: "NVLinks in the mesh", value: 24, unit: "count", provenance: "derived", formula: "8 GPUs × 6 links ÷ 2 ends (8 doubled pairs + 8 single pairs)", sources: dgx("Figure 4") },
    { key: "dgx.gpumem", label: "Total GPU memory", value: 128e9, unit: "bytes", provenance: "datasheet", sources: [...dgx("§2.1: \"a total of 128 GB HBM2 memory\""), ...wp("Table 3")] },
  ],
  extras: {
    title: "DGX-1 system (Tesla V100)",
    metrics: [
      count("dgx.cpus", "CPUs (Intel Xeon E5-2698 v4, 20 cores)", 2, dgx("Figure 2"), "datasheet"),
      { key: "dgx.memory", label: "System memory (DDR4 LRDIMM)", value: 512e9, unit: "bytes", provenance: "datasheet", sources: dgx("Figure 2: \"512 GB DDR4 LRDIMM\"") },
      count("dgx.ib", "InfiniBand EDR ports (100 Gb/s)", 4, dgx("§2.1: \"four high-bandwidth, low-latency EDR IB … ports\""), "datasheet"),
      count("dgx.eth", "10 GbE ports", 2, dgx("§2.1"), "datasheet"),
      count("dgx.ssd", "1.92 TB SSDs (RAID 0 cache)", 4, dgx("§2.1"), "datasheet"),
      { key: "dgx.power", label: "System TDP", value: 3500, unit: "watts", provenance: "datasheet", sources: dgx("§2.1: \"The thermal design power (TDP) of DGX-1 is 3.5 kW\""), note: "4 × 1,600 W power supplies (Figure 2)." },
      { key: "dgx.tensor", label: "Tensor performance (8 GPUs)", value: 1e15, unit: "flops", provenance: "datasheet", sources: wp("Table 3: \"1 (GPU Tensor PFLOP)\""), note: "8 × 125 TFLOPS. The Volta whitepaper text also quotes \"960 Tensor TFLOPS\" for the V100-based DGX-1." },
    ],
  },
  notes: [
    "Drawn from NVIDIA's DGX-1 Figure 4. Thick lines are doubled links (2 NVLinks, 100 GB/s); thin lines single links (50 GB/s). Placement is rearranged into an octagon so every link stays visible; the wiring is exact.",
    "NVIDIA: \"a cube with GPUs at its corners and with all twelve edges connected through NVLink (some edges have two NVLink connections), and with two of the six faces having their diagonals connected as well.\" GPUs 0–3 and 4–7 each form a fully connected quad.",
    "Each CPU reaches its four GPUs over PCIe Gen3 through PCIe switches (not drawn); the two CPUs are joined by QPI, and four EDR InfiniBand NICs hang off the PCIe switches.",
  ],
};

/* -------------------------------- Die ---------------------------------- */

const gv100: DieInput = {
  id: "gv100",
  name: "GV100",
  architecture: "volta",
  root: gpuRoot,
  facts: { process: "TSMC 12 nm FFN (FinFET NVIDIA)" },
  metrics: [
    count("die.gpcs", "GPCs", 6, wp("GV100 GPU Hardware Architecture")),
    { key: "die.tpcs", label: "TPCs", value: 42, unit: "count", provenance: "derived", formula: "6 GPCs × 7 TPCs per GPC", sources: wp("GV100 GPU Hardware Architecture") },
    count("die.sms", "SMs (full die)", 84, wp("GV100 GPU Hardware Architecture")),
    count("die.fp32", "FP32 cores (full die)", 5376, wp("GV100 GPU Hardware Architecture")),
    count("die.fp64", "FP64 cores (full die)", 2688, wp("GV100 GPU Hardware Architecture")),
    count("die.tensor", "Tensor Cores (full die)", 672, wp("GV100 GPU Hardware Architecture")),
    count("die.texture", "Texture units (full die)", 336, wp("GV100 GPU Hardware Architecture")),
    count("die.hbm", "HBM2 sites", 4, wp("HBM2 Memory Architecture")),
    count("die.mc", "Memory controllers (512-bit)", 8, wp("GV100 GPU Hardware Architecture")),
    { key: "die.l2", label: "L2 cache (full die)", value: 6 * MB, unit: "bytes", provenance: "whitepaper", sources: wp("GV100 GPU Hardware Architecture: 6144 KB"), note: "Printed as 6,144 KB; shown in NVIDIA's decimal-MB convention." },
    count("die.transistors", "Transistors", 21.1e9, wp("Tesla V100: \"21.1 billion transistors\"")),
    { key: "die.area", label: "Die size", value: 815, unit: "mm2", provenance: "whitepaper", sources: wp("Tesla V100: \"die size of 815 mm2\"") },
  ],
  nodeTemplates: [dgx1],
};

export const gv100Die: Die = defineDie(gv100);
