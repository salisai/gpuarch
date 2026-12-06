"use client";

import { ArrowUpLeft, Crosshair, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onBack: (() => void) | null;
  className?: string;
}

function Ctl({ label, kbd, onClick, disabled, children }: { label: string; kbd?: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          className="inline-flex size-8 cursor-pointer items-center justify-center text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg disabled:cursor-default disabled:opacity-40 pointer-coarse:size-10"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">
        {label}
        {kbd && <kbd className="ml-2 font-mono text-[11px] opacity-70">{kbd}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

/** +, −, fit and back (DESIGN_SYSTEM: square, 1 px border, no shadow on buttons). */
export function ZoomControls({ onZoomIn, onZoomOut, onFit, onBack, className }: ZoomControlsProps) {
  return (
    <div className={cn("pointer-events-auto flex flex-col divide-y divide-border rounded-sm border border-border bg-surface-1 shadow-float", className)}>
      <Ctl label="Zoom out one level" kbd="Esc" onClick={() => onBack?.()} disabled={!onBack}>
        <ArrowUpLeft className="size-4" strokeWidth={1.5} />
      </Ctl>
      <Ctl label="Zoom in" kbd="+" onClick={onZoomIn}>
        <Plus className="size-4" strokeWidth={1.5} />
      </Ctl>
      <Ctl label="Zoom out" kbd="−" onClick={onZoomOut}>
        <Minus className="size-4" strokeWidth={1.5} />
      </Ctl>
      <Ctl label="Fit to view" kbd="0" onClick={onFit}>
        <Crosshair className="size-4" strokeWidth={1.5} />
      </Ctl>
    </div>
  );
}
