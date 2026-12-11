import { z } from "zod";

/* -------------------------------------------------------------------------- */
/* Provenance and metrics                                                     */
/* -------------------------------------------------------------------------- */

export const Provenance = z.enum(["datasheet", "whitepaper", "derived", "measured", "unpublished"]);
export type Provenance = z.infer<typeof Provenance>;

export const SourceRef = z.object({
  id: z.string(), // key into sources.ts
  locator: z.string().optional(), // "Table 3", "Figure 7", "p. 2"
});
export type SourceRef = z.infer<typeof SourceRef>;

export const MetricUnit = z.enum(["flops", "ops", "bytes", "bytes_per_s", "hz", "watts", "count", "bits", "mm2"]);
export type MetricUnit = z.infer<typeof MetricUnit>;

export const Metric = z
  .object({
    key: z.string(), // "peak.fp16.sparse", "bandwidth.hbm", "capacity.l2"
    label: z.string(), // "FP16 Tensor (dense)"
    value: z.number().nullable(), // SI base unit: FLOP/s, B/s, B, Hz, W, count
    unit: MetricUnit,
    provenance: Provenance,
    formula: z.string().optional(), // required when provenance === "derived"
    sources: z.array(SourceRef).default([]),
    note: z.string().optional(),
  })
  .superRefine((m, ctx) => {
    if (m.provenance === "derived" && !m.formula) {
      ctx.addIssue({ code: "custom", message: `derived metric "${m.key}" needs a formula` });
    }
    if ((m.provenance === "datasheet" || m.provenance === "whitepaper" || m.provenance === "measured") && m.sources.length === 0) {
      ctx.addIssue({ code: "custom", message: `${m.provenance} metric "${m.key}" needs at least one source` });
    }
    if (m.provenance === "unpublished" && m.value !== null) {
      ctx.addIssue({ code: "custom", message: `unpublished metric "${m.key}" must have value null` });
    }
    if (m.value === null && m.provenance !== "unpublished") {
      ctx.addIssue({ code: "custom", message: `metric "${m.key}" has no value but is not marked unpublished` });
    }
  });
export type Metric = z.infer<typeof Metric>;
export type MetricInput = z.input<typeof Metric>;

/* -------------------------------------------------------------------------- */
/* Units and layout                                                           */
/* -------------------------------------------------------------------------- */

export const UnitKind = z.enum([
  "node", "gpu", "gpc", "tpc", "sm", "smsp",
  "tensor-core", "fp32-core", "fp64-core", "int32-core",
  "scheduler", "dispatch", "register-file", "icache", "l1-smem", "l2",
  "tma", "sfu", "ldst", "texture",
  "hbm", "memory-controller", "nvlink", "nvswitch", "pcie", "link",
  "gigathread", "media",
  // AMD CDNA: I/O die, accelerator complex die, compute unit and their internals.
  "iod", "xcd", "cu", "simd", "matrix-core", "lds", "l1", "infinity-cache", "infinity-fabric", "ace", "scalar-unit",
  // Multi-die packages (NVIDIA Rubin: two compute dies) and host CPUs drawn in a node view.
  "die", "cpu",
  // Graphics fixed function (GeForce / RTX): ray-tracing cores, raster engines, ROP partitions, PolyMorph engines.
  "rt-core", "raster", "rop", "polymorph",
]);
export type UnitKind = z.infer<typeof UnitKind>;

export const Box = z.object({ x: z.number(), y: z.number(), w: z.number().positive(), h: z.number().positive() });
export type Box = z.infer<typeof Box>;

export const Layout = z.discriminatedUnion("type", [
  /** Uniform grid. `gap` is in 1/400ths of the parent's shorter side. */
  z.object({ type: z.literal("grid"), cols: z.number().int().positive(), gap: z.number().default(8) }),
  /** Rows of child ids; widths follow each child's `weight`. */
  z.object({ type: z.literal("rows"), rows: z.array(z.array(z.string())), gap: z.number().default(8) }),
  /** Hand-tuned boxes in a design space of `size`, scaled into the parent's content rect. */
  z.object({
    type: z.literal("absolute"),
    size: z.object({ w: z.number().positive(), h: z.number().positive() }),
    boxes: z.record(z.string(), Box),
    /** Optional alternative for narrow screens (DESIGN_SYSTEM: SM stacks 1×4). */
    compact: z
      .object({ size: z.object({ w: z.number().positive(), h: z.number().positive() }), boxes: z.record(z.string(), Box) })
      .optional(),
  }),
]);
export type Layout = z.infer<typeof Layout>;
export type LayoutInput = z.input<typeof Layout>;

/** A unit of the physical die (or of a node template). Recursive. */
export interface DieNodeInput {
  id: string; // stable, URL-safe: "gpc-3", "tpc-4", "sm-1"
  kind: UnitKind;
  label: string; // "GPC 3"
  shortLabel?: string; // "G3" for tiny sizes
  zoomable?: boolean; // containers true; leaf units false
  /** Draw N identical cells (e.g. 32 FP32 cores) without N nodes. */
  repeat?: number;
  /** Columns for the repeat grid. */
  repeatCols?: number;
  layout?: LayoutInput;
  aspect?: number;
  weight?: number;
  unitDoc?: string; // key of the MDX file in units/
  /** Facts that belong to this unit regardless of variant (capacities, counts). */
  metrics?: MetricInput[];
  children?: DieNodeInput[];
}

export interface DieNode {
  id: string;
  kind: UnitKind;
  label: string;
  shortLabel?: string;
  zoomable: boolean;
  repeat?: number;
  repeatCols?: number;
  layout?: Layout;
  aspect?: number;
  weight: number;
  unitDoc?: string;
  metrics: Metric[];
  children?: DieNode[];
}

export const DieNode: z.ZodType<DieNode, DieNodeInput> = z.lazy(() =>
  z.object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids must be lowercase, URL-safe"),
    kind: UnitKind,
    label: z.string().min(1),
    shortLabel: z.string().optional(),
    zoomable: z.boolean().default(false),
    repeat: z.number().int().positive().optional(),
    repeatCols: z.number().int().positive().optional(),
    layout: Layout.optional(),
    aspect: z.number().positive().optional(),
    weight: z.number().positive().default(1),
    unitDoc: z.string().optional(),
    metrics: z.array(Metric).default([]),
    children: z.array(DieNode).optional(),
  }),
);

/* -------------------------------------------------------------------------- */
/* Node templates (level 0)                                                   */
/* -------------------------------------------------------------------------- */

export const NodeLink = z.object({
  from: z.string(), // child id in the template
  to: z.string(),
  /** nvlink / fabric (AMD Infinity Fabric) draw solid; pcie draws dashed. */
  kind: z.enum(["nvlink", "fabric", "pcie"]),
  /** Relative stroke weight (1 = default). */
  weight: z.number().positive().default(1),
  label: z.string().optional(),
  /** "chord" draws the centre-to-centre line (meshes); default attaches to facing edges. */
  route: z.enum(["edge", "chord"]).optional(),
});
export type NodeLink = z.infer<typeof NodeLink>;

export const NodeTemplate = z.object({
  id: z.string(), // "hgx-8-nvswitch" | "pcie-bridged-pairs"
  label: z.string(),
  description: z.string(),
  /** Root of the template tree (kind "node"). GPU slots are children of kind "gpu". */
  root: DieNode,
  links: z.array(NodeLink),
  /** Draw the links beneath the units, so dense fabrics (a 72-GPU rack) read as a bus instead of crossing other units. */
  linksBehind: z.boolean().optional(),
  /** Template-level facts (switch count, DGX extras …). */
  metrics: z.array(Metric).default([]),
  /** Optional expandable section, e.g. "DGX H100 system". */
  extras: z.object({ title: z.string(), metrics: z.array(Metric) }).optional(),
  notes: z.array(z.string()).default([]),
});
export type NodeTemplate = z.infer<typeof NodeTemplate>;
export type NodeTemplateInput = z.input<typeof NodeTemplate>;

/* -------------------------------------------------------------------------- */
/* Die, variant, architecture                                                 */
/* -------------------------------------------------------------------------- */

export const Die = z.object({
  id: z.string(), // "gh100"
  name: z.string(), // "GH100"
  architecture: z.string(),
  root: DieNode, // kind "gpu"
  metrics: z.array(Metric).default([]), // die-level facts (transistors, die size …)
  facts: z.record(z.string(), z.string()).default({}), // non-numeric facts (process …)
  nodeTemplates: z.array(NodeTemplate),
});
export type Die = z.infer<typeof Die>;
export type DieInput = z.input<typeof Die>;

export const Variant = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), // "h100-sxm" (URL segment)
  name: z.string(), // "H100 SXM5"
  shortName: z.string(), // "SXM5"
  architecture: z.string(), // "hopper"
  die: z.string(), // "gh100"
  status: z.enum(["live", "draft"]),
  enabled: z.object({
    sms: z.array(z.string()), // full SM paths enabled, e.g. "gpc-0/tpc-0/sm-0"
    hbmSites: z.array(z.string()),
    memoryControllers: z.array(z.string()),
    l2MB: z.number().nullable(),
  }),
  node: z.object({ template: z.string(), gpus: z.number().int().positive() }),
  totals: z.array(Metric), // datasheet numbers for ONE GPU
  nodeTotals: z.array(Metric).optional(),
  facts: z.record(z.string(), z.union([z.string(), z.number()])),
  sources: z.array(SourceRef),
  notes: z.array(z.string()).default([]),
});
export type Variant = z.infer<typeof Variant>;
export type VariantInput = z.input<typeof Variant>;

export const Innovation = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  sources: z.array(SourceRef).min(1),
});

/**
 * Vendor vocabulary for text the engine writes itself (formulas, shares, labels). Defaults are
 * NVIDIA's terms, so NVIDIA architectures need not set it.
 */
export const Terms = z.object({
  /** The compute block whose count every per-unit number divides by: "SM", "CU". */
  block: z.string().default("SM"),
  blocks: z.string().default("SMs"),
  /** Matrix engine: "Tensor Core", "Matrix Core". */
  matrixUnit: z.string().default("Tensor Core"),
  matrixUnits: z.string().default("Tensor Cores"),
  /** Suffix for matrix precisions in the selector: "FP64 TC", "FP64 Matrix". */
  matrixShort: z.string().default("TC"),
  /** Where non-matrix precisions run: "CUDA cores", "SIMD vector units". */
  vectorEngine: z.string().default("CUDA cores"),
  /** GPU-level count of FP32 lanes: "FP32 CUDA cores", "Stream processors". */
  vectorCores: z.string().default("FP32 CUDA cores"),
  /** Kind-badge overrides, e.g. { scheduler: "Scheduler" }. */
  kindNames: z.record(z.string(), z.string()).default({}),
  /** Precision-selector label overrides in the vendor's words, e.g. { fp4: "NVFP4" }. */
  precisionLabels: z.record(z.string(), z.string()).default({}),
});
export type Terms = z.infer<typeof Terms>;

export const Architecture = z.object({
  id: z.string(), // "hopper"
  name: z.string(), // "Hopper"
  vendor: z.string(), // "NVIDIA"
  year: z.number(),
  summary: z.string(),
  computeCapability: z.string().optional(),
  /** Vendor vocabulary (defaults: NVIDIA's). */
  terms: Terms.default(Terms.parse({})), // = DEFAULT_TERMS in data/terms.ts (kept zod-free for the client)
  /** Architecture-specific notes shown in every SM panel (e.g. which clock NVIDIA's peaks assume). */
  smNotes: z.array(z.string()).optional(),
  /** Per-clock and per-SM facts shared by every product of the family. */
  metrics: z.array(Metric),
  innovations: z.array(Innovation),
  sources: z.array(SourceRef),
});
export type Architecture = z.infer<typeof Architecture>;
export type ArchitectureInput = z.input<typeof Architecture>;

export const Source = z.object({
  id: z.string(),
  title: z.string(),
  publisher: z.string(),
  url: z.url(),
  note: z.string().optional(),
});
export type Source = z.infer<typeof Source>;
