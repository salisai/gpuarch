/**
 * Spec-table rows for one or several variants: peak compute per precision (dense = derived,
 * sparse = datasheet) followed by the GPU-level metric groups the panel shows.
 */
import type { Metric } from "@/data/schema";
import type { ResolvedTree } from "@/lib/build-tree";
import { gpuPeak, unitMetrics } from "@/lib/metrics";
import { DEFAULT_PRECISION, availablePrecisions, hasSparse, precisionLabel } from "@/lib/precision";

export interface SpecRow {
  key: string;
  label: string;
  /** One cell per tree, in the order the trees were given; null when a variant lacks the row. */
  cells: (Metric | null)[];
}

export interface SpecSection {
  title: string;
  rows: SpecRow[];
}

function sectionsFor(tree: ResolvedTree): { title: string; metrics: { key: string; label: string; metric: Metric }[] }[] {
  const compute: { key: string; label: string; metric: Metric }[] = [];
  for (const p of availablePrecisions(tree.variant)) {
    const dense = gpuPeak(tree, p.id, "dense");
    const t = tree.architecture.terms;
    const name = p.engine === "tensor" ? `${precisionLabel(p, t).replace(new RegExp(` ${t.matrixShort}$`), "")} ${t.matrixUnit}` : precisionLabel(p, t);
    if (dense) compute.push({ key: `peak.${p.id}.dense`, label: name, metric: dense });
    if (hasSparse(tree.variant, p.id)) {
      const sparse = gpuPeak(tree, p.id, "sparse");
      if (sparse) compute.push({ key: `peak.${p.id}.sparse`, label: `${name}, with 2:4 sparsity`, metric: sparse });
    }
  }
  const rest = unitMetrics(tree, tree.gpu, DEFAULT_PRECISION, "dense").groups.map((g) => ({
    title: g.title,
    metrics: g.metrics.map((m) => ({ key: m.key, label: m.label, metric: m })),
  }));
  return [{ title: "Peak compute (per GPU)", metrics: compute }, ...rest];
}

/**
 * One row label that is true for every column when products label a row differently:
 * product-specific parentheses go ("GPU memory (HBM3)" / "(HBM2e)" → "GPU memory"), vendor
 * names for the matrix engine merge ("Tensor / Matrix Core"), and what still differs is joined.
 */
function mergedLabel(labels: string[]): string {
  const norm = labels.map((l) => l.replace(/\s*\([^)]*\)$/, "").replace(/\b(Tensor|Matrix) Core\b/, "Tensor / Matrix Core"));
  return [...new Set(norm)].join(" / ");
}

export function specSections(trees: readonly ResolvedTree[]): SpecSection[] {
  const per = trees.map(sectionsFor);
  const titles: string[] = [];
  for (const s of per.flat()) if (!titles.includes(s.title)) titles.push(s.title);
  return titles.map((title) => {
    const keys: { key: string; label: string }[] = [];
    for (const secs of per)
      for (const m of secs.find((s) => s.title === title)?.metrics ?? [])
        if (!keys.some((k) => k.key === m.key)) keys.push({ key: m.key, label: m.label });
    // When products label the same row differently ("GPU memory (HBM3)" vs "(HBM2e)"), drop the
    // product-specific part so the row label is true for every column.
    const labelsOf = (key: string) =>
      new Set(per.map((secs) => secs.find((s) => s.title === title)?.metrics.find((m) => m.key === key)?.label).filter((l): l is string => !!l));
    return {
      title,
      rows: keys.map(({ key, label }) => ({
        key,
        label: labelsOf(key).size > 1 ? mergedLabel([...labelsOf(key)]) : label,
        cells: per.map((secs) => secs.find((s) => s.title === title)?.metrics.find((m) => m.key === key)?.metric ?? null),
      })),
    };
  });
}
