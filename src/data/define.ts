import type {
  Architecture,
  ArchitectureInput,
  Die,
  DieInput,
  DieNode,
  DieNodeInput,
  Layout,
  LayoutInput,
  Metric,
  MetricInput,
  NodeTemplate,
  NodeTemplateInput,
  Variant,
  VariantInput,
} from "@/data/schema";
import { DEFAULT_TERMS } from "@/data/terms";

/**
 * Zod-free constructors for data files. They apply exactly the defaults declared in
 * `schema.ts`, so the browser bundle does not ship zod (~90 KB gzip). Full validation runs
 * in `pnpm test` and `pnpm validate:data`, and a test asserts `Schema.parse(x)` deep-equals
 * `x` for every registered object, which keeps these defaults in step with the schema.
 */
const metric = (m: MetricInput): Metric => ({ ...m, sources: m.sources ?? [] });
const metrics = (ms: MetricInput[] | undefined): Metric[] => (ms ?? []).map(metric);

const layout = (l: LayoutInput): Layout => (l.type === "absolute" ? l : { ...l, gap: l.gap ?? 8 });

const node = (n: DieNodeInput): DieNode => {
  const { layout: l, children, ...rest } = n;
  return {
    ...rest,
    zoomable: n.zoomable ?? false,
    weight: n.weight ?? 1,
    metrics: metrics(n.metrics),
    ...(l ? { layout: layout(l) } : {}),
    ...(children ? { children: children.map(node) } : {}),
  };
};

const template = ({ extras, ...t }: NodeTemplateInput): NodeTemplate => ({
  ...t,
  root: node(t.root),
  links: t.links.map((l) => ({ ...l, weight: l.weight ?? 1 })),
  metrics: metrics(t.metrics),
  ...(extras ? { extras: { ...extras, metrics: metrics(extras.metrics) } } : {}),
  notes: t.notes ?? [],
});

export const defineDie = (d: DieInput): Die => ({
  ...d,
  root: node(d.root),
  metrics: metrics(d.metrics),
  facts: d.facts ?? {},
  nodeTemplates: d.nodeTemplates.map(template),
});

export const defineVariant = ({ nodeTotals, ...v }: VariantInput): Variant => ({
  ...v,
  totals: metrics(v.totals),
  ...(nodeTotals ? { nodeTotals: metrics(nodeTotals) } : {}),
  notes: v.notes ?? [],
});

export const defineArchitecture = (a: ArchitectureInput): Architecture => ({ ...a, terms: { ...DEFAULT_TERMS, ...a.terms, kindNames: { ...DEFAULT_TERMS.kindNames, ...a.terms?.kindNames } }, metrics: metrics(a.metrics) });
