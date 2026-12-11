"use client";

import type { Metric } from "@/data/schema";
import { getSource } from "@/data/sources";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const LABEL: Record<Metric["provenance"], string> = {
  datasheet: "Datasheet",
  whitepaper: "Whitepaper",
  derived: "Derived",
  measured: "Measured",
  unpublished: "Not published",
};

const explain = (p: Metric["provenance"], vendor: string): string =>
  ({
    datasheet: `Printed in an ${vendor} datasheet or product page.`,
    whitepaper: `Stated in ${vendor}'s architecture whitepaper or technical documentation.`,
    derived: "Computed from published numbers.",
    measured: "Measured by independent microbenchmarks.",
    unpublished: `${vendor} has not published this value.`,
  })[p];

const STYLE: Record<Metric["provenance"], string> = {
  datasheet: "text-[var(--badge-datasheet-fg)] bg-[var(--badge-datasheet-bg)]",
  whitepaper: "text-[var(--badge-whitepaper-fg)] bg-[var(--badge-whitepaper-bg)]",
  derived: "text-[var(--badge-derived-fg)] bg-[var(--badge-derived-bg)]",
  measured: "text-[var(--badge-measured-fg)] bg-[var(--badge-measured-bg)]",
  unpublished: "text-[var(--badge-unpublished-fg)] bg-[var(--badge-unpublished-bg)]",
};

/** `Datasheet` · `Whitepaper` · `Derived` · `Measured` · `Not published`, with formula / sources on hover. */
export function ProvenanceBadge({ metric, vendor = "NVIDIA", className }: { metric: Pick<Metric, "provenance" | "formula" | "sources">; vendor?: string; className?: string }) {
  const sources = metric.sources.map((s) => ({ ...s, source: getSource(s.id) })).filter((s) => s.source);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn(
            "label-mono inline-flex h-5 shrink-0 cursor-help items-center rounded-sm px-1.5 text-[10px] leading-none",
            STYLE[metric.provenance],
            className,
          )}
        >
          {LABEL[metric.provenance]}
        </button>
      </TooltipTrigger>
      <TooltipContent side="left" className="max-w-72 space-y-1 text-left">
        <p>{explain(metric.provenance, vendor)}</p>
        {metric.formula && <p className="font-mono text-[11px]">{metric.formula}</p>}
        {sources.map((s) => (
          <p key={`${s.id}-${s.locator ?? ""}`} className="opacity-80">
            {s.source?.title}
            {s.locator ? `, ${s.locator}` : ""}
          </p>
        ))}
      </TooltipContent>
    </Tooltip>
  );
}
