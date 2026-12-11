"use client";

import { memo } from "react";

import type { ResolvedNode } from "@/lib/build-tree";
import type { Rect } from "@/lib/layout";
import { isGroup } from "@/lib/roles";
import { disabledStyle, styleFor } from "@/lib/unit-style";

interface CanvasDefsProps {
  /** Quantized camera scale: hatch spacing stays ~7 px on screen at any zoom. */
  scale: number;
  gpu: ResolvedNode;
  dieRects: Map<string, Rect>;
  dieSize: { w: number; h: number };
}

/** Simplified die drawing reused (via <use>) inside every GPU slot of the node view. */
function DieThumb({ gpu, dieRects, dieSize }: Omit<CanvasDefsProps, "scale">) {
  const blocks: ResolvedNode[] = [];
  for (const c of gpu.children) {
    blocks.push(c);
    if (isGroup(c.kind)) blocks.push(...c.children);
  }
  return (
    <symbol id="die-thumb" viewBox={`0 0 ${dieSize.w} ${dieSize.h}`} preserveAspectRatio="none">
      {blocks.map((n) => {
        const r = dieRects.get(n.path);
        if (!r) return null;
        const s = styleFor(n.kind);
        return (
          <rect
            key={n.path}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill={n.enabled ? s.fill : disabledStyle.fill}
            stroke={n.enabled ? s.stroke : disabledStyle.stroke}
            strokeOpacity={0.8}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </symbol>
  );
}

function CanvasDefsImpl({ scale, gpu, dieRects, dieSize }: CanvasDefsProps) {
  const spacing = 7 / scale;
  return (
    <defs>
      <pattern id="hatch" patternUnits="userSpaceOnUse" width={spacing} height={spacing} patternTransform="rotate(45)">
        <line x1={0} y1={0} x2={0} y2={spacing} stroke={disabledStyle.hatch} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </pattern>
      <DieThumb gpu={gpu} dieRects={dieRects} dieSize={dieSize} />
    </defs>
  );
}

export const CanvasDefs = memo(CanvasDefsImpl);
