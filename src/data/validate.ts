/**
 * Cross-file data checks that zod cannot express. Used by `pnpm validate:data` and the tests.
 * Returns a list of human-readable problems (empty = valid).
 */
import { Architecture, Die, Variant, type DieNode, type Metric } from "@/data/schema";
import { architectures, dies, getDie, getNodeTemplate, variants } from "@/data/registry";
import { getSource } from "@/data/sources";
import { buildTree, dieRelative, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitPeak } from "@/lib/metrics";
import { availablePrecisions, hasSparse, type Sparsity } from "@/lib/precision";
import { isBlock } from "@/lib/roles";

function walkDie(n: DieNode, path: string, visit: (n: DieNode, path: string) => void) {
  visit(n, path);
  for (const c of n.children ?? []) walkDie(c, `${path}/${c.id}`, visit);
}

function checkMetric(m: Metric, where: string, errors: string[]) {
  if (m.provenance === "derived" && !m.formula) errors.push(`${where}: derived metric "${m.key}" has no formula`);
  if ((m.provenance === "datasheet" || m.provenance === "whitepaper") && m.sources.length === 0) {
    errors.push(`${where}: ${m.provenance} metric "${m.key}" has no source`);
  }
  if (m.provenance === "unpublished" && m.value !== null) errors.push(`${where}: unpublished metric "${m.key}" has a value`);
  for (const s of m.sources) if (!getSource(s.id)) errors.push(`${where}: metric "${m.key}" cites unknown source "${s.id}"`);
}

function checkLayout(n: DieNode, path: string, errors: string[]) {
  const ids = (n.children ?? []).map((c) => c.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) errors.push(`${path}: duplicate child ids ${dupes.join(", ")}`);
  if (n.layout?.type === "absolute") {
    for (const id of ids) if (!n.layout.boxes[id]) errors.push(`${path}: absolute layout has no box for "${id}"`);
    for (const id of Object.keys(n.layout.boxes)) if (!ids.includes(id)) errors.push(`${path}: layout box "${id}" has no child`);
  }
  if (n.layout?.type === "rows") {
    const listed = n.layout.rows.flat();
    for (const id of ids) if (!listed.includes(id)) errors.push(`${path}: rows layout does not place "${id}"`);
  }
  if (n.children?.length && !n.layout) errors.push(`${path}: has children but no layout`);
}

export function validateAll(): string[] {
  const errors: string[] = [];

  for (const a of architectures) {
    const r = Architecture.safeParse(a);
    if (!r.success) errors.push(`architecture ${a.id}: ${r.error.message}`);
    a.metrics.forEach((m) => checkMetric(m, `architecture ${a.id}`, errors));
    a.innovations.forEach((inn) => inn.sources.forEach((s) => !getSource(s.id) && errors.push(`innovation ${inn.id}: unknown source ${s.id}`)));
  }

  for (const d of dies) {
    const r = Die.safeParse(d);
    if (!r.success) errors.push(`die ${d.id}: ${r.error.message}`);
    d.metrics.forEach((m) => checkMetric(m, `die ${d.id}`, errors));
    walkDie(d.root, d.root.id, (n, path) => {
      checkLayout(n, path, errors);
      n.metrics.forEach((m) => checkMetric(m, path, errors));
    });
    for (const t of d.nodeTemplates) {
      walkDie(t.root, `${t.id}`, (n, path) => {
        checkLayout(n, path, errors);
        n.metrics.forEach((m) => checkMetric(m, path, errors));
      });
      t.metrics.forEach((m) => checkMetric(m, `template ${t.id}`, errors));
      t.extras?.metrics.forEach((m) => checkMetric(m, `template ${t.id} extras`, errors));
      const childIds = new Set((t.root.children ?? []).map((c) => c.id));
      for (const l of t.links) {
        if (!childIds.has(l.from) || !childIds.has(l.to)) errors.push(`template ${t.id}: link ${l.from} → ${l.to} references a missing unit`);
      }
    }
  }

  const variantIds = new Set<string>();
  for (const v of variants) {
    const where = `variant ${v.id}`;
    if (variantIds.has(v.id)) errors.push(`${where}: duplicate id`);
    variantIds.add(v.id);
    const r = Variant.safeParse(v);
    if (!r.success) errors.push(`${where}: ${r.error.message}`);
    v.totals.forEach((m) => checkMetric(m, where, errors));
    v.sources.forEach((s) => !getSource(s.id) && errors.push(`${where}: unknown source ${s.id}`));

    const die = getDie(v.die);
    if (!die) {
      errors.push(`${where}: unknown die ${v.die}`);
      continue;
    }
    if (!getNodeTemplate(die, v.node.template)) errors.push(`${where}: unknown node template ${v.node.template}`);

    const smPaths = new Set<string>();
    const ids = new Map<string, Set<string>>();
    walkDie(die.root, "gpu", (n, path) => {
      if (isBlock(n.kind)) smPaths.add(dieRelative(path));
      if (!ids.has(n.kind)) ids.set(n.kind, new Set());
      ids.get(n.kind)?.add(n.id);
    });
    for (const s of v.enabled.sms) if (!smPaths.has(s)) errors.push(`${where}: enabled SM "${s}" does not exist in die ${die.id}`);
    if (new Set(v.enabled.sms).size !== v.enabled.sms.length) errors.push(`${where}: duplicate enabled SMs`);
    for (const h of v.enabled.hbmSites) if (!ids.get("hbm")?.has(h)) errors.push(`${where}: unknown HBM site ${h}`);
    for (const mc of v.enabled.memoryControllers) if (!ids.get("memory-controller")?.has(mc)) errors.push(`${where}: unknown memory controller ${mc}`);

    const smCount = v.totals.find((m) => m.key === "count.sms");
    if (!smCount || smCount.value !== v.enabled.sms.length) {
      errors.push(`${where}: enabled SMs (${v.enabled.sms.length}) ≠ count.sms (${smCount?.value ?? "missing"})`);
    }
    const hbmCount = v.totals.find((m) => m.key === "count.hbm");
    if (hbmCount && hbmCount.value !== v.enabled.hbmSites.length) errors.push(`${where}: enabled HBM sites ≠ count.hbm`);

    // Derived per-SM numbers must add up to the datasheet totals.
    const tree = buildTree(v.id);
    const sms: ResolvedNode[] = [];
    const collect = (n: ResolvedNode) => {
      if (isBlock(n.kind) && n.enabled) sms.push(n);
      n.children.forEach(collect);
    };
    collect(tree.gpu);
    for (const p of availablePrecisions(v)) {
      const modes: Sparsity[] = hasSparse(v, p.id) ? ["dense", "sparse"] : ["dense"];
      for (const s of modes) {
        const total = gpuPeak(tree, p.id, s)?.value;
        if (total == null) continue;
        const sum = sms.reduce((acc, sm) => acc + (unitPeak(tree, sm, p.id, s)?.value ?? 0), 0);
        if (Math.abs(sum - total) / total > 1e-9) errors.push(`${where}: Σ per-SM ${p.id}/${s} = ${sum} ≠ GPU total ${total}`);
      }
    }
  }

  return errors;
}
