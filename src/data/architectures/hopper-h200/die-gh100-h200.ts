import { gh100Die } from "@/data/architectures/hopper/die-gh100";
import { defineDie } from "@/data/define";
import type { Die, DieInput, DieNodeInput, MetricInput, NodeTemplate, NodeTemplateInput } from "@/data/schema";
import { cite } from "@/data/sources";

/*
 * H200 products use the Hopper die topology published for H100 (GH100: 8 GPCs × 9 TPCs × 2 SMs,
 * six HBM sites, 18 NVLink links). The die is reused as is; only the node templates differ:
 * HGX H200 (same NVSwitch board as HGX H100) and H200 NVL (2- or 4-way NVLink bridges).
 */

const sheet = (locator?: string) => [cite("h200-datasheet", locator), cite("h200-product-page")];
const brief = (locator: string) => [cite("h200-nvl-product-brief", locator)];

const count = (key: string, label: string, value: number, sources: MetricInput["sources"], provenance: MetricInput["provenance"] = "datasheet"): MetricInput => ({
  key,
  label,
  value,
  unit: "count",
  provenance,
  sources,
});

function h100Template(id: string): NodeTemplate {
  const t = gh100Die.nodeTemplates.find((x) => x.id === id);
  if (!t) throw new Error(`GH100 node template "${id}" not found`);
  return t;
}

/** Relabel the GPU slots of a template ("GPU 3 · H100 SXM5" → "GPU 3 · H200 SXM"). */
const relabelSlots = (children: readonly DieNodeInput[], label: string): DieNodeInput[] =>
  children.map((c) => (c.kind === "gpu" ? { ...c, label: `${c.shortLabel ?? c.id} · ${label}` } : c));

/* ------------------------------ HGX H200 ------------------------------- */

const hgxH100 = h100Template("hgx-8-nvswitch");

const hgx: NodeTemplateInput = {
  id: "hgx-h200-8-nvswitch",
  label: "HGX H200 8-GPU",
  description:
    "Eight H200 SXM GPUs on the same NVSwitch baseboard design as HGX H100: any GPU reaches any other at the full 900 GB/s, with 1.1 TB of HBM3e across the board.",
  root: {
    ...hgxH100.root,
    label: "HGX H200 8-GPU",
    children: relabelSlots(hgxH100.root.children ?? [], "H200 SXM"),
  },
  links: hgxH100.links,
  metrics: [
    count("count.nvswitch", "NVSwitch chips (third generation)", 4, [cite("dgx-h100-guide", "Table 1: NVSwitch (DGX H100/H200)")]),
    {
      key: "bandwidth.nvlink.gpu",
      label: "NVLink per GPU (any-to-any)",
      value: 900e9,
      unit: "bytes_per_s",
      provenance: "datasheet",
      sources: [...sheet("Technical Specifications: Interconnect"), cite("hgx-ai-factory-components", "Table 2: NVLink")],
    },
    count("count.nvlink.gpu", "NVLink links per GPU", 18, [cite("hopper-in-depth", "Fourth-generation NVLink and NVLink Network")], "whitepaper"),
    {
      key: "split.nvlink",
      label: "Links from each GPU to each switch",
      value: null,
      unit: "count",
      provenance: "unpublished",
      note: "The per-switch link split is not stated in the sources we could verify, so every GPU–switch line is drawn with equal weight.",
    },
    {
      key: "bandwidth.pcie.gpu",
      label: "Host link per GPU (PCIe Gen5 x16)",
      value: 128e9,
      unit: "bytes_per_s",
      provenance: "datasheet",
      sources: [...sheet("Technical Specifications: Interconnect"), cite("hgx-ai-factory-components", "Table 2: PCI Express")],
    },
  ],
  extras: {
    title: "DGX H200 system",
    metrics: [
      { key: "dgx.gpumem", label: "Total GPU memory", value: 1128e9, unit: "bytes", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 1: GPU (For H200)")], note: "\"8 x NVIDIA H200 GPUs that provide 1,128 GB total GPU memory\"." },
      count("dgx.cpus", "CPUs", 2, [cite("dgx-h100-guide", "Table 1: CPU")]),
      { key: "dgx.memory", label: "System memory", value: 2e12, unit: "bytes", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 1: System memory")], note: "2 TB using 32 DIMMs." },
      count("dgx.nics", "Compute NICs (ConnectX-7)", 8, [cite("dgx-h100-guide", "Table 1: Networking")]),
      { key: "dgx.nic.speed", label: "Per compute NIC (InfiniBand)", value: 400e9 / 8, unit: "bytes_per_s", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 1: Networking")], note: "Up to 400 Gb/s." },
      { key: "dgx.power", label: "Max system power", value: 10200, unit: "watts", provenance: "datasheet", sources: [cite("dgx-h100-guide", "Table 3: Power Specifications")], note: "10.2 kW max. NVIDIA's DGX H100/H200 guide gives one figure for both systems." },
    ],
  },
  notes: [
    "NVIDIA's DGX H100/H200 user guide covers both systems in one table; only the GPU row differs (640 GB vs 1,128 GB of GPU memory).",
    "CPUs: 2 × Intel Xeon 8480C, 56 cores each (DGX H100/H200 user guide).",
    "NVIDIA's DGX guide lists the NVSwitch row as \"4 x 4th generation NVLinks that provide 900 GB/s GPU-to-GPU bandwidth\"; the HGX reference architecture says HGX H100 and H200 boards use third-generation NVSwitch.",
  ],
};

/* ------------------------------ H200 NVL ------------------------------- */

const pairsH100 = h100Template("pcie-bridged-pairs");
const pairBoxes = pairsH100.root.layout?.type === "absolute" ? pairsH100.root.layout : null;
if (!pairBoxes) throw new Error("pcie-bridged-pairs must use an absolute layout");

const box = (id: string) => {
  const b = pairBoxes.boxes[id];
  if (!b) throw new Error(`pcie-bridged-pairs has no box "${id}"`);
  return b;
};

/** A 4-way bridge spans one row of four cards: drawn above row 1 and below row 2. */
function bridgeBox(first: number, above: boolean) {
  const a = box(`gpu-${first}`);
  const d = box(`gpu-${first + 3}`);
  const h = 150;
  const gap = 60;
  return { x: a.x + 150, y: above ? a.y - gap - h : a.y + a.h + gap, w: d.x + d.w - a.x - 300, h };
}

const bridgeLabel = "4-way NVLink bridge · 900 GB/s per GPU";

const nvl: NodeTemplateInput = {
  id: "pcie-4way-bridges",
  label: "MGX H200 NVL server · two 4-way NVLink bridges",
  description:
    "Up to eight PCIe cards per server. One wide NVLink bridge joins two or four cards at 900 GB/s per GPU; GPUs on different bridges, and every GPU and the host, talk over PCIe Gen5.",
  root: {
    ...pairsH100.root,
    label: "MGX H200 NVL · 8 GPUs",
    layout: {
      type: "absolute",
      size: pairBoxes.size,
      boxes: { ...pairBoxes.boxes, "bridge-0": bridgeBox(0, true), "bridge-1": bridgeBox(4, false) },
    },
    children: [
      ...relabelSlots(pairsH100.root.children ?? [], "H200 NVL"),
      { id: "bridge-0", kind: "nvlink", label: "NVLink bridge · 4-slot", shortLabel: "Bridge", unitDoc: "nvlink-bridge" },
      { id: "bridge-1", kind: "nvlink", label: "NVLink bridge · 4-slot", shortLabel: "Bridge", unitDoc: "nvlink-bridge" },
    ],
  },
  links: [
    ...Array.from({ length: 8 }, (_, g) => ({
      from: `gpu-${g}`,
      to: g < 4 ? "bridge-0" : "bridge-1",
      kind: "nvlink" as const,
      weight: 2,
      label: g === 0 || g === 4 ? bridgeLabel : undefined,
    })),
    ...Array.from({ length: 8 }, (_, g) => ({ from: `gpu-${g}`, to: "host", kind: "pcie" as const, label: g === 0 ? "PCIe Gen5 x16 · 128 GB/s" : undefined })),
  ],
  metrics: [
    { key: "bandwidth.nvlink.gpu", label: "NVLink per GPU (2- or 4-way bridge)", value: 900e9, unit: "bytes_per_s", provenance: "datasheet", sources: [...sheet("Technical Specifications: Interconnect"), ...brief("Table 4-1")] },
    count("count.bridges", "NVLink bridges per card", 1, brief("Table 4-1: Total NVLink bridges supported")),
    count("count.nvlink.gpu", "NVLink links per GPU", 18, brief("Table 4-1: Total NVLink links supported")),
    count("count.bridge.span", "Cards per bridge (max)", 4, brief("§4.5: 4-slot bridge spans four cards")),
    { key: "bandwidth.pcie.gpu", label: "GPU ↔ host (PCIe Gen5 x16)", value: 128e9, unit: "bytes_per_s", provenance: "datasheet", sources: sheet("Technical Specifications: Interconnect") },
    count("count.gpus.max", "GPUs per server (max)", 8, sheet("Technical Specifications: Server Options")),
  ],
  notes: [
    "NVIDIA lists 2-slot (two cards) and 4-slot (four cards) bridges. We draw a full 8-GPU server as two groups of four, each joined by one 4-slot bridge.",
    "The product brief lists the 4-slot bridge's total NVLink bandwidth as 1,800 GB/s and the 2-slot bridge's as 900 GB/s; each GPU has 900 GB/s either way. NVIDIA does not publish how the 18 links are split between the cards on a 4-way bridge.",
  ],
};

/* -------------------------------- Die ---------------------------------- */

const die: DieInput = {
  ...gh100Die,
  id: "gh100-h200",
  architecture: "hopper-h200",
  nodeTemplates: [hgx, nvl],
};

export const gh100H200Die: Die = defineDie(die);
