"use client";

import { ArrowUpRight, ChevronRight, ZoomIn } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { memo, type ReactNode } from "react";

import { crumbLabel, describeUnit, kindName } from "@/lib/describe";
import { displayLabel } from "@/components/explorer/UnitNode";
import { MetricsGrid } from "@/components/panel/MetricsGrid";
import { MetricValue } from "@/components/panel/MetricValue";
import { ProvenanceBadge } from "@/components/panel/ProvenanceBadge";
import { Button } from "@/components/ui/button";
import { motionTokens } from "@/config/motion";
import { getSource } from "@/data/sources";
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import { unitMetrics } from "@/lib/metrics";
import { NODE_PATH } from "@/lib/paths";
import { getPrecision, precisionLabel as labelOf, type Sparsity } from "@/lib/precision";
import { isInactiveKind } from "@/lib/roles";
import { cn } from "@/lib/utils";

export interface UnitDocView {
  summary: string;
  whyItMatters: ReactNode;
  sources: { id: string; title: string; url: string }[];
}

export interface PanelContentProps {
  tree: ResolvedTree;
  focusPath: string;
  /** Selected child id (?unit=), or null for the focused unit itself. */
  unit: string | null;
  docs: Record<string, UnitDocView>;
  precision: string;
  sparsity: Sparsity;
  zoomTo: (path: string) => void;
  select: (unitId: string | null) => void;
}

/** id used in ?unit= for a child of the focus. */
export const unitIdOf = (n: ResolvedNode) => (n.path.startsWith("@") ? n.path.slice(1) : n.id);

/** The unit the panel describes: the selected child, else the focused unit. */
export function panelTarget(tree: ResolvedTree, focusPath: string, unit: string | null): ResolvedNode {
  const focus = tree.index.get(focusPath) ?? tree.node;
  if (!unit) return focus;
  return focus.children.find((c) => unitIdOf(c) === unit) ?? focus;
}

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-2", className)}>
      <h3 className="text-h3">{title}</h3>
      {children}
    </section>
  );
}

function PanelContentImpl({
  tree,
  focusPath,
  unit,
  docs,
  precision,
  sparsity,
  zoomTo,
  select,
}: PanelContentProps) {
  const reduced = useReducedMotion() ?? false;
  const node = panelTarget(tree, focusPath, unit);
  const isFocus = node.path === focusPath;
  const doc = docs[node.unitDoc ?? node.kind];
  const fused = docs["fused-off"];
  const m = unitMetrics(tree, node, precision, sparsity);
  const title = isFocus ? crumbLabel(tree, node) : displayLabel(node).label;
  const zoomTarget = node.target ?? node.path;
  const canZoom = !isFocus && node.zoomable && node.enabled;
  const listed = isFocus ? node.children : [];
  const notes = [...m.notes, ...(node.path === NODE_PATH || node.kind === "gpu" ? tree.variant.notes : [])];

  // Sources: the unit text's citations plus every cited metric, de-duplicated.
  const cited = new Map<string, { title: string; url: string; locators: Set<string> }>();
  for (const s of doc?.sources ?? []) cited.set(s.id, { title: s.title, url: s.url, locators: new Set() });
  for (const g of m.groups)
    for (const metric of g.metrics)
      for (const ref of metric.sources) {
        const src = getSource(ref.id);
        if (!src) continue;
        const e = cited.get(ref.id) ?? { title: src.title, url: src.url, locators: new Set<string>() };
        if (ref.locator) e.locators.add(ref.locator);
        cited.set(ref.id, e);
      }

  const vendor = tree.architecture.vendor;
  const shown = m.precision ?? getPrecision(precision);
  const precisionLabel = shown ? labelOf(shown, tree.architecture.terms) : precision;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.article
        key={node.path}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={motionTokens.fade}
        className="space-y-6"
        aria-labelledby="panel-title"
      >
        <header className="space-y-2">
          <p className="label-mono text-fg-subtle">
            {kindName(node.kind, tree.architecture.terms)}
            {!node.enabled && (
              <span className="ml-2 text-fg-muted">
                · {isInactiveKind(node.kind) ? "Inactive" : "Fused off"}
              </span>
            )}
          </p>
          {/* No layoutId here: the article already cross-fades, and a shared-layout title makes Motion
              measure the page on every commit, which forces a full SVG layout in the middle of a zoom. */}
          <h2 id="panel-title" className="text-h2">
            {title}
          </h2>
          {doc && <p className="text-body text-fg-muted">{doc.summary}</p>}
          {canZoom && (
            <Button variant="secondary" onClick={() => zoomTo(zoomTarget)} className="mt-1">
              <ZoomIn className="size-4" strokeWidth={1.5} /> Zoom in
            </Button>
          )}
        </header>

        {!node.enabled && fused && (
          <div className="space-y-2 rounded-sm border border-border bg-surface-2 p-4 text-small text-fg-muted">
            <p className="text-fg">{fused.summary}</p>
            <div className="prose-panel">{fused.whyItMatters}</div>
          </div>
        )}

        {(m.headline || m.share) && (
          <section
            aria-label="Peak compute"
            className="space-y-3 rounded-sm border border-border bg-surface-2 p-4"
          >
            {m.headline && (
              <div className="space-y-1">
                <p className="text-xs text-fg-muted">
                  Peak {precisionLabel} · {m.sparsity === "sparse" ? "with 2:4 structured sparsity" : "dense"}
                </p>
                <div className="flex items-center justify-between gap-3">
                  <MetricValue
                    value={m.headline.value}
                    unit={m.headline.unit}
                    vendor={vendor}
                    className="text-metric text-fg"
                  />
                  <ProvenanceBadge metric={m.headline} vendor={vendor} />
                </div>
              </div>
            )}
            {m.share && (
              <div className="space-y-1.5">
                <p className="num text-xs text-fg-muted">{m.share.text}</p>
                <div className="h-1 w-full bg-surface-3" aria-hidden>
                  <motion.div
                    className="h-full bg-accent"
                    initial={false}
                    animate={{
                      width: `${Math.max(m.share.fraction * 100, m.share.fraction > 0 ? 0.6 : 0)}%`,
                    }}
                    transition={motionTokens.number}
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {notes.length > 0 && (
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n} className="border-l-2 border-data pl-3 text-small text-fg-muted">
                {n}
              </li>
            ))}
          </ul>
        )}

        {m.groups.length > 0 && <MetricsGrid groups={m.groups} vendor={vendor} />}

        {doc && (
          <Section title="Why it matters">
            <div className="prose-panel text-body text-fg-muted">{doc.whyItMatters}</div>
          </Section>
        )}

        {listed.length > 0 && (
          <Section title={`Inside ${title}`}>
            <ul className="divide-y divide-border border-y border-border">
              {listed.map((c) => {
                const zoom = c.zoomable && c.enabled;
                return (
                  <li key={c.path}>
                    <button
                      type="button"
                      onClick={() => (zoom ? zoomTo(c.target ?? c.path) : select(unitIdOf(c)))}
                      aria-label={describeUnit(c, tree.architecture.terms)}
                      className={cn(
                        "group flex w-full cursor-pointer items-center justify-between gap-3 py-2 text-left text-small transition-colors hover:text-fg",
                        c.enabled ? "text-fg-muted" : "text-fg-subtle",
                      )}
                    >
                      <span className="truncate">{displayLabel(c).label}</span>
                      <ChevronRight
                        className="size-4 shrink-0 opacity-50 group-hover:opacity-100"
                        strokeWidth={1.5}
                        aria-hidden
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        {!isFocus && (
          <Button variant="ghost" size="sm" onClick={() => select(null)} className="-ml-2">
            Back to {crumbLabel(tree, tree.index.get(focusPath) ?? tree.node)}
          </Button>
        )}

        {cited.size > 0 && (
          <Section title="Sources">
            <ul className="space-y-1.5 text-small">
              {[...cited].map(([id, s]) => (
                <li key={id}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-start gap-1 text-data-text hover:underline"
                  >
                    <span>
                      {s.title}
                      {s.locators.size > 0 && (
                        <span className="text-fg-subtle"> ({[...s.locators].join(", ")})</span>
                      )}
                    </span>
                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </motion.article>
    </AnimatePresence>
  );
}

/** Memoized: the explorer feeds it a deferred value, so the camera starts moving before the panel re-renders. */
export const PanelContent = memo(PanelContentImpl);
