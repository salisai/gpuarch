"use client";

import { ChevronDown } from "lucide-react";

import { disabledStyle, legendItems, styleFor } from "@/lib/unit-style";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/store/preferences";

function Swatch({ kind, disabled }: { kind?: Parameters<typeof styleFor>[0]; disabled?: boolean }) {
  const s = kind ? styleFor(kind) : null;
  return (
    <svg width={14} height={14} aria-hidden className="shrink-0">
      {disabled ? (
        <>
          <rect x={0.5} y={0.5} width={13} height={13} fill={disabledStyle.fill} stroke={disabledStyle.stroke} />
          {[3, 7, 11].map((o) => (
            <line key={o} x1={o - 3} y1={13.5} x2={o + 7} y2={0.5} stroke={disabledStyle.hatch} />
          ))}
        </>
      ) : (
        <rect x={0.5} y={0.5} width={13} height={13} fill={s?.fill} stroke={s?.stroke} />
      )}
    </svg>
  );
}

/** Collapsible legend in the canvas corner (DESIGN_SYSTEM §2.2). */
export function Legend({ className }: { className?: string }) {
  const open = usePreferences((s) => s.legendOpen);
  const setOpen = usePreferences((s) => s.setLegendOpen);
  return (
    <div className={cn("pointer-events-auto rounded-sm border border-border bg-surface-1/95 shadow-float", className)}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="canvas-legend"
        className="flex h-8 w-full cursor-pointer items-center justify-between gap-3 px-2.5 text-fg-muted hover:text-fg"
      >
        <span className="label-mono text-[11px]">Legend</span>
        <ChevronDown aria-hidden strokeWidth={1.5} className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id="canvas-legend" className="space-y-2.5 border-t border-border px-2.5 py-2.5">
          {legendItems.map((g) => (
            <div key={g.group}>
              <p className="label-mono mb-1.5 text-[10px] text-fg-subtle">{g.group}</p>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
                {g.items.map((it) => (
                  <li key={it.label} className="flex items-center gap-1.5 text-xs text-fg-muted">
                    <Swatch kind={it.kind} disabled={it.disabled} />
                    {it.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
