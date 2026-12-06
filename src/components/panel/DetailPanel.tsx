"use client";

import { useRef, type ReactNode } from "react";

import { PANEL_WIDTH, usePreferences } from "@/store/preferences";

/** Desktop side panel, resizable 320–520 px by dragging or with the arrow keys on its edge. */
export function DetailPanel({ children }: { children: ReactNode }) {
  const width = usePreferences((s) => s.panelWidth);
  const setWidth = usePreferences((s) => s.setPanelWidth);
  const drag = useRef<{ x: number; w: number } | null>(null);

  return (
    <aside aria-label="Unit details" className="relative hidden shrink-0 flex-col border-l lg:flex border-border bg-surface-1" style={{ width }}>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panel"
        aria-valuemin={PANEL_WIDTH.min}
        aria-valuemax={PANEL_WIDTH.max}
        aria-valuenow={width}
        tabIndex={0}
        className="absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize outline-none after:absolute after:inset-y-0 after:left-1 after:w-px after:bg-transparent after:transition-colors hover:after:bg-accent focus-visible:after:bg-accent"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, w: width };
        }}
        onPointerMove={(e) => {
          if (drag.current) setWidth(drag.current.w + (drag.current.x - e.clientX));
        }}
        onPointerUp={() => (drag.current = null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setWidth(width + 16);
          if (e.key === "ArrowRight") setWidth(width - 16);
        }}
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>
    </aside>
  );
}
