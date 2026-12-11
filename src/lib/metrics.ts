/**
 * Per-unit metrics derived from the variant's datasheet totals (ARCHITECTURE §3.2).
 *
 * Source of truth = NVIDIA's per-GPU figures. Per-unit values are GPU total × (enabled
 * units in the subtree / enabled units in the GPU), so they always add up to the datasheet.
 * GPU totals are never recomputed from per-clock rates × clocks.
 */
import type { Metric, SourceRef } from "@/data/schema";
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import { formatMetric, formatNumber } from "@/lib/format";
import { DEFAULT_PRECISION, getPrecision, hasSparse, precisionLabel, type PrecisionInfo, type Sparsity } from "@/lib/precision";
import { isBlock, isGroup, isMatrix } from "@/lib/roles";

export interface MetricGroup {
  title: string;
  metrics: Metric[];
}

export interface UnitMetrics {
  /** Peak compute for the selected (or the unit's native) precision. */
  headline: Metric | null;
  /** Precision the headline refers to (may differ from the selection for CUDA cores). */
  precision: PrecisionInfo | null;
  sparsity: Sparsity;
  share: { text: string; fraction: number } | null;
  groups: MetricGroup[];
  notes: string[];
}

const fmt = formatMetric;

function totalMetric(tree: ResolvedTree, key: string): Metric | undefined {
  return tree.variant.totals.find((m) => m.key === key);
}

function derived(key: string, label: string, value: number | null, unit: Metric["unit"], formula: string, sources: SourceRef[] = [], note?: string): Metric {
  if (value === null) return { key, label, value: null, unit, provenance: "unpublished", sources: [], note };
  return { key, label, value, unit, provenance: "derived", formula, sources, note };
}

/**
 * Peak for one GPU at a precision/sparsity. Printed figures win: `peak.<id>` is the dense (or
 * non-tensor) value and `peak.<id>.sparse` the "with sparsity" value. When a product prints only
 * the sparse figure (H100), dense is derived as sparse ÷ 2.
 */
export function gpuPeak(tree: ResolvedTree, precisionId: string, sparsity: Sparsity): Metric | null {
  const p = getPrecision(precisionId);
  if (!p) return null;
  const plain = totalMetric(tree, `peak.${p.id}`);
  const sparse = totalMetric(tree, `peak.${p.id}.sparse`);
  const name = `${precisionLabel(p, tree.architecture.terms).replace(/ (TC|Matrix)$/, "")} ${tree.architecture.terms.matrixUnit.split(" ")[0]}`;
  if (sparsity === "sparse" && sparse) return { ...sparse, label: `${name} (sparse)` };
  if (plain) return plain;
  if (!sparse) return null;
  return derived(
    `peak.${p.id}.dense`,
    `${name} (dense)`,
    sparse.value === null ? null : sparse.value / 2,
    sparse.unit,
    `${fmt(sparse.value, sparse.unit)} (with sparsity) ÷ 2`,
    sparse.sources,
  );
}

/** Per-block peak (block = SM or CU): GPU total ÷ enabled blocks. */
export function smPeak(tree: ResolvedTree, precisionId: string, sparsity: Sparsity): Metric | null {
  const gpu = gpuPeak(tree, precisionId, sparsity);
  if (!gpu) return null;
  const n = tree.enabledSms;
  const t = tree.architecture.terms;
  return derived(
    `${gpu.key}.sm`,
    `${gpu.label} per ${t.block}`,
    gpu.value === null ? null : gpu.value / n,
    gpu.unit,
    `${fmt(gpu.value, gpu.unit)} ÷ ${n} ${t.blocks}`,
    gpu.sources,
  );
}

function effectivePrecision(node: ResolvedNode, selected: string): PrecisionInfo | null {
  const sel = getPrecision(selected) ?? getPrecision(DEFAULT_PRECISION) ?? null;
  switch (node.kind) {
    case "fp32-core":
      return getPrecision("fp32") ?? null;
    case "fp64-core":
      return getPrecision("fp64") ?? null;
    case "tensor-core":
    case "matrix-core":
      return sel && sel.engine === "tensor" ? sel : (getPrecision(DEFAULT_PRECISION) ?? null);
    case "simd":
      return sel && sel.engine === "cuda" ? sel : (getPrecision("fp32") ?? null);
    case "node":
    case "gpu":
    case "gpc":
    case "tpc":
    case "sm":
    case "smsp":
    case "iod":
    case "xcd":
    case "cu":
    case "die":
      return sel;
    default:
      return null;
  }
}

/** A per-block count from the die data (e.g. "count.fp32" = 128 per SM, "count.simd" = 4 per CU). */
export function perSmCount(tree: ResolvedTree, key: string): number | null {
  const block = firstBlock(tree.gpu);
  const m = block?.metrics.find((x) => x.key === key);
  return m?.value ?? null;
}

function firstBlock(n: ResolvedNode): ResolvedNode | undefined {
  if (isBlock(n.kind)) return n;
  for (const c of n.children) {
    const hit = firstBlock(c);
    if (hit) return hit;
  }
  return undefined;
}

/** Peak compute of one unit at a precision. Null when the unit does not compute it. */
export function unitPeak(tree: ResolvedTree, node: ResolvedNode, precisionId: string, sparsity: Sparsity): Metric | null {
  const p = effectivePrecision(node, precisionId);
  if (!p) return null;
  const sparse = sparsity === "sparse" && hasSparse(tree.variant, p.id) ? "sparse" : "dense";
  const gpu = gpuPeak(tree, p.id, sparse);
  const sm = smPeak(tree, p.id, sparse);
  if (!gpu || !sm || sm.value === null || gpu.value === null) return gpu;

  const t = tree.architecture.terms;
  if (isGroup(node.kind)) {
    const k = node.sms.enabled;
    return derived(`${gpu.key}.${node.kind}`, `${gpu.label}`, sm.value * k, gpu.unit, `${fmt(sm.value, sm.unit)} per ${t.block} × ${k} enabled ${t.blocks}`, gpu.sources);
  }
  if (isBlock(node.kind)) return node.enabled ? sm : derived(sm.key, sm.label, 0, sm.unit, `Fused off: 0 ${t.blocks} active`);
  if (isMatrix(node.kind)) {
    const n = perSmCount(tree, "count.tensor") ?? 4;
    return derived(`${gpu.key}.tc`, `${gpu.label} per ${t.matrixUnit}`, sm.value / n, gpu.unit, `${fmt(sm.value, sm.unit)} per ${t.block} ÷ ${n} ${t.matrixUnits}`, gpu.sources);
  }
  switch (node.kind) {
    case "node": {
      const g = tree.variant.node.gpus;
      return derived(`${gpu.key}.node`, `${gpu.label} · ${g} GPUs`, gpu.value * g, gpu.unit, `${fmt(gpu.value, gpu.unit)} × ${g} GPUs`, gpu.sources);
    }
    case "gpu":
      return gpu;
    case "smsp":
      return derived(`${gpu.key}.smsp`, `${gpu.label} per SMSP`, sm.value / 4, gpu.unit, `${fmt(sm.value, sm.unit)} per SM ÷ 4 SMSPs`, gpu.sources);
    case "simd": {
      const n = perSmCount(tree, "count.simd");
      if (!n) return null;
      return derived(`${gpu.key}.simd`, `${gpu.label} per SIMD`, sm.value / n, gpu.unit, `${fmt(sm.value, sm.unit)} per ${t.block} ÷ ${n} SIMDs`, gpu.sources);
    }
    case "fp32-core":
    case "fp64-core": {
      const key = node.kind === "fp32-core" ? "count.fp32" : "count.fp64";
      const cores = perSmCount(tree, key);
      if (!cores) return null;
      return derived(`${gpu.key}.core`, `${gpu.label} per core`, sm.value / cores, gpu.unit, `${fmt(sm.value, sm.unit)} per SM ÷ ${cores} cores`, gpu.sources);
    }
    default:
      return null;
  }
}

function share(tree: ResolvedTree, node: ResolvedNode): UnitMetrics["share"] {
  const total = tree.enabledSms;
  const t = tree.architecture.terms;
  const pct = (k: number) => formatNumber((k / total) * 100);
  if (isGroup(node.kind)) {
    return { text: `${node.sms.enabled} of ${total} ${t.blocks} · ${pct(node.sms.enabled)} % of GPU compute`, fraction: node.sms.enabled / total };
  }
  if (isBlock(node.kind)) {
    return node.enabled
      ? { text: `1 of ${total} ${t.blocks} · ${pct(1)} % of GPU compute`, fraction: 1 / total }
      : { text: `Fused off · 0 of ${total} ${t.blocks}`, fraction: 0 };
  }
  if (isMatrix(node.kind)) {
    const n = perSmCount(tree, "count.tensor") ?? 4;
    return { text: `1 of ${total * n} ${t.matrixUnits} · ${pct(1 / n)} % of GPU matrix compute`, fraction: 1 / n / total };
  }
  switch (node.kind) {
    case "smsp":
      return { text: `1 of ${total * 4} SMSPs · ${pct(0.25)} % of GPU compute`, fraction: 0.25 / total };
    case "simd": {
      const n = perSmCount(tree, "count.simd");
      return n ? { text: `1 of ${total * n} SIMDs · ${pct(1 / n)} % of GPU vector compute`, fraction: 1 / n / total } : null;
    }
    default:
      return null;
  }
}

/** Variant-level metric groups for the GPU and node levels. */
function gpuGroups(tree: ResolvedTree): MetricGroup[] {
  const pick = (keys: string[]) => keys.map((k) => totalMetric(tree, k)).filter((m): m is Metric => !!m);
  const fp32 = totalMetric(tree, "peak.fp32");
  const cores = perSmCount(tree, "count.fp32");
  const tcs = perSmCount(tree, "count.tensor");
  const t = tree.architecture.terms;
  const n = tree.enabledSms;
  const groups: MetricGroup[] = [
    { title: "Memory", metrics: pick(["capacity.hbm", "bandwidth.hbm", "count.hbm", "width.memory", "capacity.l2", "capacity.infinity-cache"]) },
    { title: "Compute units", metrics: [
      ...pick(["count.sms"]),
      derived("count.fp32.gpu", t.vectorCores, cores === null ? null : n * cores, "count", `${n} ${t.blocks} × ${cores ?? "?"}`),
      derived("count.tensor.gpu", t.matrixUnits, tcs === null ? null : n * tcs, "count", `${n} ${t.blocks} × ${tcs ?? "?"}`),
    ] },
    { title: "Interconnect", metrics: pick(["bandwidth.nvlink", "bandwidth.fabric", "bandwidth.pcie", "bandwidth.io"]) },
    { title: "Power and clocks", metrics: pick(["power.tdp", "clock.boost"]) },
    { title: "Graphics", metrics: pick(["peak.rt", "count.rop", "rate.pixel", "rate.texel"]) },
    { title: "Engines", metrics: pick(["count.nvenc", "count.nvdec", "count.nvjpg", "count.ofa", "count.decoders", "count.jpeg", "count.mig", "count.partitions"]) },
  ];
  if (fp32?.value != null) {
    const perClk = tree.architecture.metrics.find((m) => m.key === "perclk.fp32");
    if (perClk?.value) {
      groups[3]?.metrics.push(
        derived("clock.implied.fp32", "Implied FP32 clock", fp32.value / (n * perClk.value), "hz", `${fmt(fp32.value, "flops")} ÷ (${n} ${t.blocks} × ${perClk.value} FLOP/clk)`),
      );
    }
  }
  return groups.filter((g) => g.metrics.length > 0);
}

function nodeGroups(tree: ResolvedTree): MetricGroup[] {
  const g = tree.variant.node.gpus;
  const mem = totalMetric(tree, "capacity.hbm");
  const bw = totalMetric(tree, "bandwidth.hbm");
  const nv = totalMetric(tree, "bandwidth.nvlink");
  const out: Metric[] = [];
  if (mem?.value) out.push(derived("node.hbm", "Total GPU memory", mem.value * g, "bytes", `${fmt(mem.value, "bytes")} × ${g} GPUs`, mem.sources));
  if (bw?.value) out.push(derived("node.bw", "Aggregate memory bandwidth", bw.value * g, "bytes_per_s", `${fmt(bw.value, "bytes_per_s")} × ${g} GPUs`, bw.sources));
  // Only a switched fabric gives every GPU its full NVLink bandwidth at once.
  const switched = tree.node.children.some((c) => c.kind === "nvswitch");
  if (nv?.value && switched) {
    out.push(derived("node.nvlink", "Aggregate NVLink bandwidth", nv.value * g, "bytes_per_s", `${fmt(nv.value, "bytes_per_s")} × ${g} GPUs`, nv.sources));
  }
  const groups: MetricGroup[] = [
    { title: "Node totals", metrics: out },
    { title: "Fabric", metrics: tree.template.metrics },
  ];
  if (tree.template.extras) groups.push({ title: tree.template.extras.title, metrics: tree.template.extras.metrics });
  return groups.filter((x) => x.metrics.length > 0);
}

function memoryGroups(tree: ResolvedTree, node: ResolvedNode): MetricGroup[] {
  const v = tree.variant;
  const bw = totalMetric(tree, "bandwidth.hbm");
  const cap = totalMetric(tree, "capacity.hbm");
  if (node.kind === "hbm") {
    if (!node.enabled) return [];
    const n = v.enabled.hbmSites.length;
    return [{ title: "This stack", metrics: [
      derived("hbm.bw", "Bandwidth per stack", bw?.value != null ? bw.value / n : null, "bytes_per_s", `${fmt(bw?.value ?? null, "bytes_per_s")} ÷ ${n} active stacks`, bw?.sources),
      derived("hbm.cap", "Capacity per stack", cap?.value != null ? cap.value / n : null, "bytes", `${fmt(cap?.value ?? null, "bytes")} ÷ ${n} active stacks`, cap?.sources),
    ] }];
  }
  if (node.kind === "memory-controller") {
    if (!node.enabled) return [{ title: "This controller", metrics: node.metrics }];
    const n = v.enabled.memoryControllers.length;
    return [{ title: "This controller", metrics: [
      ...node.metrics,
      derived("mc.bw", "Bandwidth share", bw?.value != null ? bw.value / n : null, "bytes_per_s", `${fmt(bw?.value ?? null, "bytes_per_s")} ÷ ${n} active controllers`, bw?.sources),
    ] }];
  }
  if (node.kind === "l2") {
    const l2 = totalMetric(tree, "capacity.l2");
    // A slice that states its own capacity (AMD: 4 MB per XCD) shows that; otherwise divide the total.
    const own = node.metrics.filter((m) => m.key.startsWith("capacity."));
    const parts = countKind(tree.gpu, "l2");
    return [{ title: "L2 cache", metrics: [
      ...(l2 ? [l2] : []),
      ...(own.length > 0
        ? node.metrics
        : [derived("l2.partition", "This partition", l2?.value != null ? l2.value / parts : null, "bytes", `${fmt(l2?.value ?? null, "bytes")} ÷ ${parts} partitions`, l2?.sources, l2?.value == null ? `Not stated in the ${tree.architecture.vendor} sources we could verify.` : undefined)]),
      ...tree.die.metrics.filter((m) => m.key === "die.l2" || m.key.startsWith("die.l2.")),
    ] }];
  }
  if (node.kind === "infinity-cache") {
    return [{ title: "Infinity Cache", metrics: [
      ...node.metrics,
      ...tree.variant.totals.filter((m) => m.key === "capacity.infinity-cache"),
      ...tree.die.metrics.filter((m) => m.key.startsWith("die.infinity-cache")),
    ] }];
  }
  return [];
}

function countKind(n: ResolvedNode, kind: ResolvedNode["kind"]): number {
  return (n.kind === kind ? 1 : 0) + n.children.reduce((a, c) => a + countKind(c, kind), 0);
}

/** Everything the detail panel shows for one unit. */
export function unitMetrics(tree: ResolvedTree, node: ResolvedNode, precisionId: string, sparsity: Sparsity): UnitMetrics {
  const precision = effectivePrecision(node, precisionId);
  const sp: Sparsity = precision && sparsity === "sparse" && hasSparse(tree.variant, precision.id) ? "sparse" : "dense";
  const headline = node.enabled || isBlock(node.kind) ? unitPeak(tree, node, precisionId, sparsity) : null;
  const notes: string[] = [];
  const groups: MetricGroup[] = [];

  const t = tree.architecture.terms;
  const sel = getPrecision(precisionId);
  const selLabel = sel ? precisionLabel(sel, t) : precisionId;
  if (precision && precisionId !== precision.id && isMatrix(node.kind)) {
    notes.push(`${selLabel} runs on the ${t.vectorEngine}, so this card shows ${precisionLabel(precision, t)} instead.`);
  }
  if (precision && precisionId !== precision.id && node.kind === "simd") {
    notes.push(`${selLabel} runs on the ${t.matrixUnits}, so this card shows ${precisionLabel(precision, t)} instead.`);
  }
  if (sparsity === "sparse" && precision && !hasSparse(tree.variant, precision.id)) {
    notes.push(`${tree.architecture.vendor} lists no "with sparsity" figure for ${precisionLabel(precision, t)}; the dense value is shown.`);
  }

  switch (node.kind) {
    case "node":
      groups.push(...nodeGroups(tree));
      break;
    case "gpu":
      groups.push(...gpuGroups(tree));
      groups.push({ title: `${tree.die.name} die`, metrics: tree.die.metrics });
      break;
    case "sm":
    case "cu": {
      groups.push({ title: `Inside one ${t.block}`, metrics: node.metrics });
      groups.push({ title: `Per-clock rates (per ${t.block})`, metrics: tree.architecture.metrics });
      notes.push(...(tree.architecture.smNotes ?? []));
      break;
    }
    case "hbm":
    case "memory-controller":
    case "l2":
    case "infinity-cache":
      groups.push(...memoryGroups(tree, node));
      break;
    case "nvlink": {
      const nv = totalMetric(tree, "bandwidth.nvlink");
      groups.push({ title: "NVLink", metrics: [...node.metrics, ...(nv ? [nv] : [])] });
      break;
    }
    case "infinity-fabric": {
      const f = totalMetric(tree, "bandwidth.fabric");
      groups.push({ title: "Infinity Fabric", metrics: [...node.metrics, ...(f ? [f] : [])] });
      break;
    }
    case "pcie": {
      const pc = totalMetric(tree, "bandwidth.pcie");
      groups.push({ title: "Host interface", metrics: pc ? [pc] : [] });
      break;
    }
    case "media": {
      // Engine counts live in the variant totals as `count.<unit id>` (count.nvdec, count.nvjpg, count.ofa, count.decoders, count.jpeg).
      const m = totalMetric(tree, `count.${node.id}`);
      groups.push({ title: "Engines", metrics: [...(m ? [m] : []), ...node.metrics] });
      break;
    }
    case "rt-core": {
      // Per RT Core: the product's RT TFLOPS ÷ (enabled SMs × RT Cores per SM).
      const rt = totalMetric(tree, "peak.rt");
      const per = perSmCount(tree, "count.rt") ?? 1;
      const n = tree.enabledSms * per;
      groups.push({ title: "Ray tracing", metrics: [
        ...node.metrics,
        ...(rt?.value != null ? [derived("peak.rt.core", "RT TFLOPS per RT Core", rt.value / n, "flops", `${fmt(rt.value, "flops")} ÷ ${n} RT Cores`, rt.sources)] : []),
      ] });
      break;
    }
    case "gigathread": {
      const m = totalMetric(tree, "count.mig");
      groups.push({ title: "Partitioning", metrics: m ? [m] : [] });
      break;
    }
    default:
      if (node.metrics.length > 0) groups.push({ title: "Facts", metrics: node.metrics });
  }

  return {
    headline,
    precision,
    sparsity: sp,
    share: share(tree, node),
    groups: groups.filter((g) => g.metrics.length > 0),
    notes,
  };
}
