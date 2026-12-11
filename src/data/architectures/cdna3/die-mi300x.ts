import { defineDie } from "@/data/define";
import type { Die, DieInput, DieNodeInput, MetricInput, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * MI300X package topology (AMD CDNA 3 white paper; ROCm MI300 microarchitecture page):
 * 4 I/O dies (IODs), each with 2 accelerator complex dies (XCDs) stacked on top; 40 CUs per XCD
 * (38 active); 8 HBM3 stacks, two per IOD; a 256 MB Infinity Cache spread across the IODs.
 *
 * Drawn as a plan view: each IOD holds its two XCDs, its Infinity Cache slice and its HBM3
 * interface; the HBM stacks sit on the left and right edges of the package. Which XCD sits on
 * which IOD, and which physical CUs are disabled, are not published: numbering is illustrative.
 */

const KB = 1024;
const MB = 1e6;

const wp = (locator?: string) => [cite("cdna3-whitepaper", locator)];
const ds = (locator?: string) => [cite("mi300x-datasheet", locator)];
const rocm = (locator?: string) => [cite("rocm-gpu-specs", locator ?? "AMD Instinct GPUs table, MI300X row")];
const hip = (locator?: string) => [cite("hip-hardware", locator)];

const count = (key: string, label: string, value: number, sources: MetricInput["sources"], provenance: MetricInput["provenance"] = "whitepaper", note?: string): MetricInput => ({
  key,
  label,
  value,
  unit: "count",
  provenance,
  sources,
  ...(note ? { note } : {}),
});

const unpublished = (key: string, label: string, note?: string): MetricInput => ({ key, label, value: null, unit: "count", provenance: "unpublished", note });

export const XCDS_PER_IOD = 2;
export const CUS_PER_XCD = 40;

/* -------------------------------- CU ----------------------------------- */

const VGPR = 512 * KB;

const cuMetrics: MetricInput[] = [
  count("count.simd", "SIMD units", 4, hip("Vector arithmetic logic unit: \"Four SIMD processors\"")),
  { key: "count.fp32", label: "Stream processors (FP32 lanes)", value: 64, unit: "count", provenance: "derived", formula: "19,456 stream processors ÷ 304 CUs", sources: ds("Specifications") },
  matrixPerCu("Matrix Cores"),
  { key: "capacity.rf", label: "Vector register file (VGPRs)", value: VGPR, unit: "bytes", provenance: "whitepaper", sources: rocm(), note: "Split across the four SIMDs (HIP documentation)." },
  { key: "capacity.sgpr", label: "Scalar register file (SGPRs)", value: 12.5 * KB, unit: "bytes", provenance: "whitepaper", sources: rocm() },
  { key: "capacity.lds", label: "Local Data Share (LDS)", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD CDNA 3 compute unit: \"The LDS ... remain at 64KB\""), ...rocm()] },
  { key: "capacity.l1", label: "L1 vector data cache", value: 32 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD CDNA 3 compute unit: L1 \"32KB\", 128-byte lines"), ...rocm()] },
  { key: "capacity.l1i", label: "Instruction cache (shared by 2 CUs)", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD CDNA 3 compute unit: \"shared between two CUs ... 64KB\""), ...rocm()] },
  { key: "capacity.sl1d", label: "Scalar cache (shared by 2 CUs)", value: 16 * KB, unit: "bytes", provenance: "whitepaper", sources: rocm() },
  count("limit.wavesize", "Wavefront size (threads)", 64, rocm()),
  count("limit.waves", "Wavefront slots per CU", 40, hip("Sequencer and scheduling: \"up to 40 concurrent warps per CU\""), "whitepaper", "Four pools of ten slots (eight per pool on CDNA 2)."),
];

const sharedPair = "Shared with the neighbouring CU.";

function matrixPerCu(label: string): MetricInput {
  return { key: "count.tensor", label, value: 4, unit: "count", provenance: "derived", formula: "1,216 Matrix Cores ÷ 304 CUs", sources: ds("Specifications") };
}

function cu(xcd: number, i: number): DieNodeInput {
  return {
    id: `cu-${i}`,
    kind: "cu",
    label: `CU ${xcd}.${i}`,
    shortLabel: `CU${i}`,
    zoomable: true,
    unitDoc: "cu",
    metrics: cuMetrics,
    // Design size matches the on-screen aspect of a CU cell (8 × 5 grid in the XCD), so nothing is stretched.
    layout: {
      type: "absolute",
      size: { w: 600, h: 450 },
      boxes: {
        scheduler: { x: 0, y: 0, w: 292, h: 36 },
        "scalar-unit": { x: 304, y: 0, w: 296, h: 36 },
        vgpr: { x: 0, y: 44, w: 600, h: 40 },
        "simd-0": { x: 0, y: 92, w: 144, h: 150 },
        "simd-1": { x: 152, y: 92, w: 144, h: 150 },
        "simd-2": { x: 304, y: 92, w: 144, h: 150 },
        "simd-3": { x: 456, y: 92, w: 144, h: 150 },
        matrix: { x: 0, y: 250, w: 600, h: 90 },
        lds: { x: 0, y: 348, w: 292, h: 48 },
        l1: { x: 304, y: 348, w: 296, h: 48 },
        ldst: { x: 0, y: 404, w: 196, h: 46 },
        sfu: { x: 204, y: 404, w: 196, h: 46 },
        icache: { x: 408, y: 404, w: 92, h: 46 },
        "scalar-cache": { x: 508, y: 404, w: 92, h: 46 },
      },
    },
    children: [
      {
        id: "scheduler",
        kind: "scheduler",
        label: "Sequencer · 4 wave pools",
        shortLabel: "Sched",
        unitDoc: "scheduler",
        metrics: [
          count("limit.waves", "Wavefront slots", 40, hip("Sequencer and scheduling")),
          count("rate.issue", "Instructions issued per clock (max, to different units)", 5, hip("Sequencer and scheduling: \"a theoretical maximum of five instructions per cycle\"")),
        ],
      },
      {
        id: "scalar-unit",
        kind: "scalar-unit",
        label: "Scalar unit · 12.5 KB SGPRs",
        shortLabel: "Scalar",
        unitDoc: "scalar-unit",
        metrics: [{ key: "capacity.sgpr", label: "Scalar registers", value: 12.5 * KB, unit: "bytes", provenance: "whitepaper", sources: [...rocm(), ...hip("Scalar arithmetic logic unit (SALU)")] }],
      },
      {
        id: "vgpr",
        kind: "register-file",
        label: "Vector registers · 512 KB",
        shortLabel: "VGPR",
        unitDoc: "register-file",
        metrics: [
          { key: "capacity.rf", label: "Capacity (whole CU)", value: VGPR, unit: "bytes", provenance: "whitepaper", sources: rocm() },
          { key: "capacity.rf.simd", label: "Per SIMD", value: VGPR / 4, unit: "bytes", provenance: "derived", formula: "512 KB ÷ 4 SIMDs", sources: hip("Vector arithmetic logic unit: VGPR storage \"split across the four SIMDs\"") },
        ],
      },
      ...Array.from({ length: 4 }, (_, s) => ({
        id: `simd-${s}`,
        kind: "simd" as const,
        label: `SIMD ${s}`,
        repeat: 16,
        repeatCols: 4,
        unitDoc: "simd",
        metrics: [count("count.lanes", "Lanes (single-precision ALUs)", 16, hip("Vector arithmetic logic unit: \"Each containing 16 single-precision ALUs\""))],
      })),
      {
        id: "matrix",
        kind: "matrix-core",
        label: "Matrix Cores",
        shortLabel: "MC",
        repeat: 4,
        repeatCols: 4,
        unitDoc: "matrix-core",
        metrics: [matrixPerCu("Matrix Cores in this CU")],
      },
      {
        id: "lds",
        kind: "lds",
        label: "Local Data Share · 64 KB",
        shortLabel: "LDS",
        unitDoc: "lds",
        metrics: [{ key: "capacity.lds", label: "Capacity", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD CDNA 3 compute unit"), ...rocm()] }],
      },
      {
        id: "l1",
        kind: "l1",
        label: "L1 vector cache · 32 KB",
        shortLabel: "L1",
        unitDoc: "l1",
        metrics: [
          { key: "capacity.l1", label: "Capacity", value: 32 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD CDNA 3 compute unit"), ...rocm()] },
          { key: "size.line", label: "Cache line", value: 128, unit: "bytes", provenance: "whitepaper", sources: wp("AMD CDNA 3 compute unit: \"The cache line size has doubled to 128B\"") },
        ],
      },
      { id: "ldst", kind: "ldst", label: "Vector memory", shortLabel: "VMEM", unitDoc: "ldst", metrics: [unpublished("count.ldst", "Load/store units", "AMD describes the vector memory unit and load/store units but does not publish a count.")] },
      { id: "sfu", kind: "sfu", label: "Transcendental", shortLabel: "SFU", unitDoc: "sfu", metrics: [unpublished("count.sfu", "Transcendental units", "AMD documents the functions (exp, log, sin, rcp…) but not the unit count.")] },
      {
        id: "icache",
        kind: "icache",
        label: "I-cache 64 KB",
        shortLabel: "I$",
        unitDoc: "icache",
        metrics: [{ key: "capacity.l1i", label: "Capacity", value: 64 * KB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD CDNA 3 compute unit: 64KB, 8-way"), ...rocm()], note: sharedPair }],
      },
      {
        id: "scalar-cache",
        kind: "l1",
        label: "Scalar cache 16 KB",
        shortLabel: "K$",
        unitDoc: "l1",
        metrics: [{ key: "capacity.sl1d", label: "Capacity", value: 16 * KB, unit: "bytes", provenance: "whitepaper", sources: rocm(), note: sharedPair }],
      },
    ],
  };
}

/* -------------------------------- XCD ---------------------------------- */

const CU_COLS = 8;
const CU_W = (540 - (CU_COLS - 1) * 6) / CU_COLS;
const CU_H = (290 - 4 * 6) / 5;

function xcdBoxes(): Record<string, { x: number; y: number; w: number; h: number }> {
  const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {
    hws: { x: 0, y: 0, w: 116, h: 40 },
    ace: { x: 124, y: 0, w: 416, h: 40 },
    l2: { x: 0, y: 350, w: 540, h: 50 },
  };
  for (let i = 0; i < CUS_PER_XCD; i++) {
    const col = i % CU_COLS;
    const row = Math.floor(i / CU_COLS);
    boxes[`cu-${i}`] = { x: col * (CU_W + 6), y: 50 + row * (CU_H + 6), w: CU_W, h: CU_H };
  }
  return boxes;
}

function xcd(i: number): DieNodeInput {
  return {
    id: `xcd-${i}`,
    kind: "xcd",
    label: `XCD ${i}`,
    shortLabel: `X${i}`,
    zoomable: true,
    unitDoc: "xcd",
    metrics: [
      count("count.cu", "CU slots", CUS_PER_XCD, [...wp("Figure 3 and text: \"each associated with 40 CUs\""), cite("rocm-mi300-microarch", "\"The XCD has 40 CUs\"")]),
      count("count.cu.active", "Active CUs", 38, [...wp("\"only 38 CUs active, with 2 disabled for yield management\""), ...rocm("Compute Units: \"304 (38 per XCD)\"")]),
    ],
    layout: { type: "absolute", size: { w: 540, h: 400 }, boxes: xcdBoxes() },
    children: [
      {
        id: "hws",
        kind: "scheduler",
        label: "HWS",
        unitDoc: "hws",
        metrics: [unpublished("rate.hws", "Queues managed", "AMD names the hardware scheduler (HWS) but does not publish its limits.")],
      },
      {
        id: "ace",
        kind: "ace",
        label: "ACE",
        repeat: 4,
        repeatCols: 4,
        unitDoc: "ace",
        metrics: [count("count.ace", "Asynchronous Compute Engines", 4, wp("\"four Asynchronous Compute Engines (ACE) that send compute shader workgroups to the Compute Units\""))],
      },
      ...Array.from({ length: CUS_PER_XCD }, (_, c) => cu(i, c)),
      {
        id: "l2",
        kind: "l2",
        label: "L2 cache · 4 MB · 16 channels",
        shortLabel: "L2",
        unitDoc: "l2",
        metrics: [
          { key: "capacity.l2.xcd", label: "This XCD's L2", value: 4 * MB, unit: "bytes", provenance: "whitepaper", sources: [...wp("Memory hierarchy: \"The L2 is a 4MB and 16-way set associative cache\""), ...rocm("L2 Cache: \"32 (4 per XCD)\"")], note: "16 channels × 256 KB (AMD writes this as 4 MB)." },
          count("count.l2.channels", "Channels", 16, wp("Memory hierarchy: \"16 channels that are each 256KB\"")),
          count("assoc.l2", "Associativity (ways)", 16, wp("Memory hierarchy: \"16-way set associative\"")),
          { key: "bw.l2.read", label: "Read bandwidth per clock", value: 2048, unit: "bytes", provenance: "whitepaper", sources: wp("Memory hierarchy: \"a combined throughput of 2KBytes/clock for each XCD\"") },
        ],
      },
    ],
  };
}

/* -------------------------------- IOD ---------------------------------- */

function iod(i: number): DieNodeInput {
  const first = i * XCDS_PER_IOD;
  return {
    id: `iod-${i}`,
    kind: "iod",
    label: `IOD ${i}`,
    shortLabel: `IOD${i}`,
    zoomable: true,
    unitDoc: "iod",
    metrics: [
      count("count.xcd", "XCDs stacked on this IOD", XCDS_PER_IOD, wp("\"vertically stacked beneath a pair of XCDs\"")),
      count("count.hbm.iod", "HBM3 stacks served", 2, wp("\"each IOD fans out through the package to two stacks of memory\"")),
      count("count.if.iod", "Inter-package Infinity Fabric links (x16)", 2, wp("Communication and scaling: \"Each IOD includes two 16-lane, bi-directional\" links")),
    ],
    // Content aspect of an IOD quadrant ≈ 1.75:1.
    layout: {
      type: "absolute",
      size: { w: 700, h: 400 },
      boxes: {
        [`xcd-${first}`]: { x: 0, y: 0, w: 344, h: 290 },
        [`xcd-${first + 1}`]: { x: 356, y: 0, w: 344, h: 290 },
        [`ic-${i}`]: { x: 0, y: 302, w: 700, h: 46 },
        [`hbm-if-${i}`]: { x: 0, y: 356, w: 700, h: 44 },
      },
    },
    children: [
      xcd(first),
      xcd(first + 1),
      {
        id: `ic-${i}`,
        kind: "infinity-cache",
        label: "Infinity Cache · 64 MB slice",
        shortLabel: "Infinity Cache",
        unitDoc: "infinity-cache",
        metrics: [
          { key: "capacity.ic.iod", label: "This IOD's slice", value: 64 * MB, unit: "bytes", provenance: "derived", formula: "2 HBM stacks × 16 channels × 2 MB", sources: wp("AMD Infinity Cache: \"Each stack of HBM memory is associated with 16 parallel channels ... 2 MB\"") },
          { key: "count.ic.channels", label: "Channels (64 B wide)", value: 32, unit: "count", provenance: "derived", formula: "2 HBM stacks × 16 channels", sources: wp("AMD Infinity Cache") },
          count("assoc.ic", "Associativity (ways)", 16, wp("AMD Infinity Cache: \"16-way set-associative\"")),
        ],
      },
      {
        id: `hbm-if-${i}`,
        kind: "memory-controller",
        label: "HBM3 interface · 2 stacks",
        shortLabel: "HBM3 I/F",
        unitDoc: "memory-controller",
        metrics: [
          { key: "width.mc", label: "Interface width", value: 2048, unit: "bits", provenance: "derived", formula: "2 stacks × 1,024 bits", sources: wp("Table 2: \"1024-bits x 8 Stacks\"") },
          { key: "rate.hbm", label: "Data rate", value: 5.2e9, unit: "hz", provenance: "datasheet", sources: ds("Specifications: Memory clock \"Up to 5.2 GT/s\""), note: "5.2 GT/s per pin." },
          unpublished("count.mc", "Memory controllers", "AMD describes the interface by stacks and channels, not by controller count."),
        ],
      },
    ],
  };
}

/* -------------------------------- GPU ---------------------------------- */

const IOD_X = [180, 808];
const IOD_Y = [80, 500];
const HBM_Y = [80, 290, 500, 710];

function packageBoxes(): Record<string, { x: number; y: number; w: number; h: number }> {
  const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {
    decoders: { x: 180, y: 16, w: 360, h: 48 },
    jpeg: { x: 550, y: 16, w: 360, h: 48 },
    pcie: { x: 920, y: 16, w: 500, h: 48 },
    fabric: { x: 180, y: 920, w: 1240, h: 56 },
  };
  IOD_Y.forEach((y, r) =>
    IOD_X.forEach((x, c) => {
      boxes[`iod-${r * 2 + c}`] = { x, y, w: 612, h: 404 };
    }),
  );
  HBM_Y.forEach((y, i) => {
    boxes[`hbm-${i}`] = { x: 20, y, w: 140, h: 194 };
    boxes[`hbm-${i + 4}`] = { x: 1440, y, w: 140, h: 194 };
  });
  return boxes;
}

const gpuRoot: DieNodeInput = {
  id: "gpu",
  kind: "gpu",
  label: "MI300X",
  zoomable: true,
  unitDoc: "gpu",
  layout: { type: "absolute", size: { w: 1600, h: 1000 }, boxes: packageBoxes() },
  children: [
    {
      id: "decoders",
      kind: "media",
      label: "Video decoders · 4 groups",
      shortLabel: "Decode",
      repeat: 4,
      repeatCols: 4,
      unitDoc: "media",
    },
    {
      id: "jpeg",
      kind: "media",
      label: "JPEG/MJPEG · 32 cores",
      shortLabel: "JPEG",
      repeat: 4,
      repeatCols: 4,
      unitDoc: "media",
      metrics: [count("count.jpeg.group", "Cores per group", 8, ds("Decoders and virtualization: \"32 cores, 8 cores per group\""), "datasheet")],
    },
    { id: "pcie", kind: "pcie", label: "PCIe Gen5 x16 · host", shortLabel: "PCIe", unitDoc: "pcie" },
    ...Array.from({ length: 4 }, (_, i) => iod(i)),
    ...Array.from({ length: 8 }, (_, i) => ({ id: `hbm-${i}`, kind: "hbm" as const, label: `HBM3 ${i}`, unitDoc: "hbm" })),
    {
      id: "fabric",
      kind: "infinity-fabric",
      label: "Infinity Fabric · 7 × x16 links to peer GPUs",
      shortLabel: "Infinity Fabric",
      repeat: 7,
      repeatCols: 7,
      unitDoc: "infinity-fabric",
      metrics: [
        count("count.if", "Links to peer GPUs", 7, ds("Specifications: Scale-up Infinity Fabric Links \"7x 128 GB/s\""), "datasheet"),
        { key: "bandwidth.if.link", label: "Per link (bidirectional)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...ds("Specifications"), cite("mi300x-platform-datasheet", "\"128 GB/s bidirectional links\"")] },
        { key: "rate.if.lane", label: "Signalling rate per lane (max)", value: 32e9, unit: "hz", provenance: "whitepaper", sources: wp("Communication and scaling: \"up to 32Gbps\""), note: "32 Gbps per lane, 16 lanes per link." },
      ],
    },
  ],
};

/* --------------------------- Node template ----------------------------- */

const SLOT_W = 1600;
const SLOT_H = 1000;
const RX = 3150;
const RY = 2220;
const MARGIN = 360;
const NODE_W = 2 * (RX + SLOT_W / 2 + MARGIN);
const NODE_H = 2 * (RY + SLOT_H / 2 + MARGIN);

/** Eight OAMs on an octagon, so every one of the 28 GPU-to-GPU links is visible. */
function slotBox(i: number) {
  const a = ((22.5 + 45 * i) * Math.PI) / 180;
  const cx = NODE_W / 2 + RX * Math.sin(a);
  const cy = NODE_H / 2 - RY * Math.cos(a);
  return { x: Math.round(cx - SLOT_W / 2), y: Math.round(cy - SLOT_H / 2), w: SLOT_W, h: SLOT_H };
}

const plat = (locator: string) => [cite("mi300x-platform-datasheet", locator)];

const platform: NodeTemplateInput = {
  id: "mi300x-platform-8",
  label: "AMD Instinct MI300X Platform (8 GPUs)",
  description:
    "Eight MI300X OAM modules on one universal baseboard (UBB 2.0). There is no switch: every GPU has a direct x16 Infinity Fabric link to each of the other seven (128 GB/s each), plus its own PCIe Gen5 x16 link to the host.",
  root: {
    id: "node",
    kind: "node",
    label: "MI300X Platform · 8 OAM",
    zoomable: true,
    unitDoc: "node",
    layout: {
      type: "absolute",
      size: { w: NODE_W, h: NODE_H },
      boxes: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`gpu-${i}`, slotBox(i)])),
    },
    children: Array.from({ length: 8 }, (_, i) => ({ id: `gpu-${i}`, kind: "gpu" as const, label: `GPU ${i} · MI300X`, shortLabel: `GPU ${i}`, zoomable: true, unitDoc: "gpu" })),
  },
  links: Array.from({ length: 8 }, (_, a) =>
    Array.from({ length: 8 - a - 1 }, (_, k) => ({
      from: `gpu-${a}`,
      to: `gpu-${a + k + 1}`,
      kind: "fabric" as const,
      ...(a === 0 && k === 0 ? { label: "x16 Infinity Fabric · 128 GB/s" } : {}),
    })),
  ).flat(),
  metrics: [
    count("count.gpus", "GPUs (OAM modules)", 8, [...plat("Specifications: Form factor"), ...wp("Figure 9")], "datasheet"),
    count("count.links.gpu", "Direct links per GPU", 7, plat("\"Each MI300X connects with its peers through seven links\""), "datasheet"),
    { key: "count.links.node", label: "GPU-to-GPU links in the node", value: 28, unit: "count", provenance: "derived", formula: "8 GPUs × 7 links ÷ 2 ends", sources: plat("Infinity Fabric mesh") },
    { key: "bandwidth.if.pair", label: "Between any two GPUs (bidirectional)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: plat("\"direct connectivity between each of the GPUs over 128 GB/s bidirectional links\"") },
    { key: "bandwidth.if.gpu", label: "Peer-to-peer aggregate per GPU", value: 896e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...plat("Specifications: \"Ring of 8 aggregate bandwidth 896 GB/s\""), ...wp("Table 2: P2P peak aggregate I/O bandwidth")], note: "7 links × 128 GB/s." },
    { key: "bandwidth.pcie.gpu", label: "Host link per GPU (PCIe Gen5 x16)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: plat("Specifications: Scale-out network bandwidth") },
    { key: "node.hbm.printed", label: "Total HBM3 (as printed)", value: 1.5e12, unit: "bytes", provenance: "datasheet", sources: plat("Specifications: Memory capacity \"1.5 TB HBM3\""), note: "8 × 192 GB = 1,536 GB." },
    { key: "node.fp8.sparse", label: "FP8 with sparsity (as printed)", value: 41.8e15, unit: "flops", provenance: "datasheet", sources: plat("AI peak theoretical performance") },
  ],
  notes: [
    "Unlike NVIDIA's HGX boards there is no switch chip: the eight GPUs form a fully connected mesh of 28 direct links. Any pair talks at 128 GB/s; one GPU reaches all seven peers at once at 896 GB/s.",
    "Each I/O die carries two x16 Infinity Fabric links (eight per GPU). Seven go to peer GPUs; the eighth is multipurpose and serves as the PCIe Gen5 x16 host link. AMD does not publish which I/O die carries which link.",
  ],
};

/* ------------------------------ Package -------------------------------- */

const mi300x: DieInput = {
  id: "mi300x",
  name: "MI300X package",
  architecture: "cdna3",
  root: gpuRoot,
  facts: { process: "XCD: TSMC 5 nm FinFET · IOD: TSMC 6 nm FinFET" },
  metrics: [
    count("die.iods", "I/O dies (IODs)", 4, [...wp("Introduction: \"4 I/O dies (IOD)\""), ...ds("Specifications")], "whitepaper"),
    count("die.xcds", "Accelerator complex dies (XCDs)", 8, [...wp("Table 2: Accelerated complex dies 8"), cite("rocm-mi300-microarch")]),
    { key: "die.cus", label: "CU slots (all XCDs)", value: 320, unit: "count", provenance: "derived", formula: "8 XCDs × 40 CUs", sources: wp("AMD CDNA 3 XCD") },
    count("die.hbm", "HBM3 stacks", 8, wp("Introduction: \"8 stacks of high-bandwidth memory\"")),
    { key: "die.infinity-cache", label: "Infinity Cache (all IODs)", value: 256 * MB, unit: "bytes", provenance: "whitepaper", sources: [...wp("AMD Infinity Cache: \"128 channels or 256MB\""), ...ds("Specifications")] },
    { key: "die.infinity-cache.bw", label: "Infinity Cache peak bandwidth", value: 17.2e12, unit: "bytes_per_s", provenance: "whitepaper", sources: wp("AMD Infinity Cache: \"17.2 TB/s\"") },
    { key: "die.l2.bw", label: "L2 aggregate read bandwidth (8 XCDs)", value: 34.4e12, unit: "bytes_per_s", provenance: "whitepaper", sources: wp("Memory hierarchy: \"up to 34.4 TB/s aggregate read bandwidth\"") },
    count("die.transistors", "Transistors", 153e9, wp("Table 2: Transistor count")),
    { key: "die.area", label: "Package / die area", value: null, unit: "mm2", provenance: "unpublished", note: "AMD does not publish XCD or IOD die sizes." },
  ],
  nodeTemplates: [platform],
};

export const mi300xDie: Die = defineDie(mi300x);
