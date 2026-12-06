"use client";

import { ChevronDown } from "lucide-react";

import { Segmented } from "@/components/ui/segmented";
import type { Variant } from "@/data/schema";
import { availablePrecisions } from "@/lib/precision";

/** FP64 · FP64 TC · FP32 · TF32 · BF16 · FP16 · FP8 · INT8: segmented on wide screens, a select below xl. */
export function PrecisionSelect({ variant, value, onChange }: { variant: Variant; value: string; onChange: (p: string) => void }) {
  const options = availablePrecisions(variant).map((p) => ({ value: p.id, label: p.label, title: `${p.label} (${p.engine === "tensor" ? "Tensor Core" : "CUDA cores"})` }));
  return (
    <>
      <Segmented label="Precision" value={value} onChange={onChange} options={options} className="hidden 2xl:inline-flex" />
      <label className="relative inline-flex 2xl:hidden">
        <span className="sr-only">Precision</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 cursor-pointer appearance-none rounded-sm border border-border bg-surface-1 pr-7 pl-2.5 font-mono text-[11px] text-fg hover:bg-surface-3 pointer-coarse:h-9"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.title}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-fg-muted" strokeWidth={1.5} />
      </label>
    </>
  );
}
