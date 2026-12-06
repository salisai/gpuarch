"use client";

import { useMotionValueEvent } from "motion/react";
import { useRef } from "react";

import type { CameraApi } from "@/components/explorer/useCamera";
import type { Rect } from "@/lib/layout";
import { cn } from "@/lib/utils";

interface MinimapProps {
  camera: CameraApi;
  /** World rect of the die shown in the minimap. */
  die: Rect;
  onJump: (worldX: number, worldY: number) => void;
  className?: string;
}

const W = 168;

/** Desktop minimap: the whole GPU with the current viewport highlighted. */
export function Minimap({ camera, die, onJump, className }: MinimapProps) {
  const H = (W * die.h) / die.w;
  const viewRef = useRef<SVGRectElement>(null);

  const update = () => {
    const el = viewRef.current;
    const { viewport } = camera;
    if (!el || viewport.w === 0) return;
    const { cx, cy, z } = camera.get();
    const vw = viewport.w * z;
    const vh = viewport.h * z;
    const k = W / die.w;
    const x = (cx - vw / 2 - die.x) * k;
    const y = (cy - vh / 2 - die.y) * k;
    el.setAttribute("x", String(Math.max(-2, x)));
    el.setAttribute("y", String(Math.max(-2, y)));
    el.setAttribute("width", String(Math.min(W + 4, vw * k + Math.min(0, x))));
    el.setAttribute("height", String(Math.min(H + 4, vh * k + Math.min(0, y))));
  };
  useMotionValueEvent(camera.cx, "change", update);
  useMotionValueEvent(camera.cy, "change", update);
  useMotionValueEvent(camera.z, "change", update);

  return (
    <div className={cn("pointer-events-auto rounded-sm border border-border bg-surface-1 p-1.5 shadow-float", className)}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Minimap of the GPU die. Click to move the view."
        className="block cursor-pointer overflow-visible"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onJump(die.x + ((e.clientX - r.left) / W) * die.w, die.y + ((e.clientY - r.top) / H) * die.h);
        }}
        ref={() => update()}
      >
        <use href="#die-thumb" x={0} y={0} width={W} height={H} />
        <rect
          ref={viewRef}
          fill="var(--selection-bg)"
          stroke="var(--hue-accent)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
