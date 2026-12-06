"use client";

import { useDrag } from "@use-gesture/react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { motionTokens } from "@/config/motion";

/** Visible height of the sheet at each snap point, as a fraction of the viewport (DESIGN_SYSTEM §5.3). */
export const SHEET_SNAPS = [0.25, 0.55, 0.9] as const;
const TOP = SHEET_SNAPS[SHEET_SNAPS.length - 1] ?? 0.9;

/**
 * Mobile bottom sheet. A plain, non-modal region (the canvas behind it stays usable and visible
 * to assistive technology). Drag the handle or header to snap between 25 %, 55 % and 90 %;
 * the handle is also a button that cycles the snap points from the keyboard.
 */
export function DetailSheet({ title, children }: { title: string; children: ReactNode }) {
  const reduced = useReducedMotion() ?? false;
  const [vh, setVh] = useState(0);
  const [snap, setSnap] = useState(0);
  // y = distance the sheet is pushed down from its fully open (90 %) position, in px.
  const y = useMotionValue(0);
  const dragging = useRef(false);

  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const offsetFor = (i: number) => (TOP - (SHEET_SNAPS[i] ?? SHEET_SNAPS[0])) * vh;

  useEffect(() => {
    if (vh === 0 || dragging.current) return;
    const target = offsetFor(snap);
    if (reduced) y.set(target);
    else void animate(y, target, motionTokens.sheet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, vh, reduced]);

  const bind = useDrag(
    ({ first, last, movement: [, my], velocity: [, vy], direction: [, dy], memo }) => {
      const start = first ? y.get() : ((memo as number | undefined) ?? y.get());
      dragging.current = !last;
      const max = offsetFor(0);
      y.set(Math.min(max + 40, Math.max(-20, start + my)));
      if (last) {
        // Project with velocity, then pick the nearest snap point.
        const projected = y.get() + dy * Math.min(vy, 3) * 120;
        let best = 0;
        SHEET_SNAPS.forEach((_, i) => {
          if (Math.abs(offsetFor(i) - projected) < Math.abs(offsetFor(best) - projected)) best = i;
        });
        if (best === snap) void animate(y, offsetFor(best), reduced ? motionTokens.cameraReduced : motionTokens.sheet);
        setSnap(best);
      }
      return start;
    },
    { axis: "y", filterTaps: true, pointer: { touch: true } },
  );

  const visible = (SHEET_SNAPS[snap] ?? SHEET_SNAPS[0]) * vh;

  return (
    <motion.section
      aria-label={`Details: ${title}`}
      className="fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-sm border-t border-border bg-surface-1 shadow-float"
      style={{ height: vh ? TOP * vh : `${TOP * 100}dvh`, y: vh ? y : `${(TOP - SHEET_SNAPS[0]) * 100}dvh` }}
    >
      <div {...bind()} className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing">
        <button
          type="button"
          onClick={() => setSnap((s) => (s + 1) % SHEET_SNAPS.length)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSnap((s) => Math.min(SHEET_SNAPS.length - 1, s + 1));
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSnap((s) => Math.max(0, s - 1));
            }
          }}
          aria-label={snap === SHEET_SNAPS.length - 1 ? "Collapse details" : "Expand details"}
          aria-expanded={snap > 0}
          className="flex h-6 w-full cursor-pointer items-center justify-center"
        >
          <span aria-hidden className="h-1 w-10 rounded-sm bg-border-strong" />
        </button>
      </div>
      {/* Only the visible part scrolls, so the end of the content is always reachable. */}
      <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-8" style={{ maxHeight: vh ? Math.max(0, visible - 24) : undefined }}>
        {children}
      </div>
    </motion.section>
  );
}
