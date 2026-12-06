"use client";

import { AnimatePresence, motion, useMotionValueEvent } from "motion/react";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";

import { CanvasDefs } from "@/components/explorer/CanvasDefs";
import { zoomBucket } from "@/components/explorer/labels";
import { Links } from "@/components/explorer/Links";
import { UnitNode } from "@/components/explorer/UnitNode";
import type { CameraApi } from "@/components/explorer/useCamera";
import { viewBoxOf } from "@/components/explorer/useCamera";
import { motionConfig, motionTokens } from "@/config/motion";
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import type { Rect, WorldGeometry } from "@/lib/layout";
import { NODE_PATH } from "@/lib/paths";
import { INTERACTIVE_ROLES, type RenderItem, type Role } from "@/lib/render-window";

const DIM: Partial<Record<Role, number>> = {
  sibling: motionConfig.siblingDimOpacity,
  "sibling-child": motionConfig.siblingDimOpacity,
  context: motionConfig.siblingDimOpacity * 0.7,
};

/** Draw order: frames under everything, then context, siblings, focus, children. */
const LAYER: Record<Role, number> = { frame: 0, context: 1, sibling: 2, "sibling-child": 3, focus: 4, child: 5, grandchild: 6 };

export interface CanvasProps {
  tree: ResolvedTree;
  geo: WorldGeometry;
  dieRects: Map<string, Rect>;
  items: RenderItem[];
  focusPath: string;
  selectedId: string | null;
  camera: CameraApi;
  /** Static (server) view rect used until the viewport is measured. */
  initialView: Rect;
  reducedMotion: boolean;
  ariaLabelFor: (node: ResolvedNode) => string;
  onActivate: (node: ResolvedNode) => void;
  onFocusUnit?: (node: ResolvedNode) => void;
  onBackgroundClick?: () => void;
}

export const Canvas = forwardRef<SVGSVGElement, CanvasProps>(function Canvas(
  { tree, geo, dieRects, items, focusPath, selectedId, camera, initialView, reducedMotion, ariaLabelFor, onActivate, onFocusUnit, onBackgroundClick },
  ref,
) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  // Start from the camera the server assumed so labels are in the static HTML too.
  const [scale, setScale] = useState<number | null>(() => zoomBucket(1 / camera.z.get()));
  const { viewport } = camera;

  // Apply the camera to the viewBox directly (no React render per frame).
  const applyViewBox = () => {
    const svg = svgRef.current;
    if (!svg || viewport.w === 0) return;
    svg.setAttribute("viewBox", viewBoxOf(camera.get(), viewport));
  };
  const updateScale = (z: number) => {
    const next = zoomBucket(1 / z);
    setScale((s) => (s === next ? s : next));
  };
  useMotionValueEvent(camera.cx, "change", applyViewBox);
  useMotionValueEvent(camera.cy, "change", applyViewBox);
  useMotionValueEvent(camera.z, "change", (z) => {
    applyViewBox();
    updateScale(z);
  });
  useEffect(() => {
    applyViewBox();
    if (viewport.w > 0) updateScale(camera.z.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewport.w, viewport.h]);

  // Keys present in the previous render: only new keys play the staggered entrance.
  const prevKeys = useRef<Set<string>>(new Set());
  const firstPaint = useRef(true);
  const prev = prevKeys.current;
  useEffect(() => {
    prevKeys.current = new Set(items.map((i) => i.key));
    firstPaint.current = false;
  }, [items]);

  const sorted = useMemo(() => [...items].sort((a, b) => LAYER[a.role] - LAYER[b.role]), [items]);
  const labelScale = scale ?? 0;
  const enterOffset = motionConfig.childrenEnterOffsetPx / (scale ?? 1);
  const showLinks = focusPath === NODE_PATH;
  const dieLayout = tree.gpu.layout;
  const dieSize = dieLayout?.type === "absolute" ? dieLayout.size : { w: 1600, h: 1000 };

  return (
    <svg
      ref={(el) => {
        svgRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      role="application"
      aria-label={`${tree.variant.name} explorer. Use Tab and the arrow keys to move between units, Enter to zoom in, Escape to zoom out, and ? for all shortcuts.`}
      aria-roledescription="zoomable schematic"
      viewBox={`${initialView.x} ${initialView.y} ${initialView.w} ${initialView.h}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 block size-full touch-none select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onBackgroundClick?.();
      }}
    >
      <CanvasDefs scale={labelScale || 1} gpu={tree.gpu} dieRects={dieRects} dieSize={dieSize} />
      <AnimatePresence initial={false}>
        {sorted.map((item) => {
          const isNew = !firstPaint.current && !prev.has(item.key);
          const entering = isNew && (item.role === "child" || item.role === "grandchild");
          const delay = entering && !reducedMotion ? motionTokens.childrenEnterDelay + item.order * motionTokens.childrenStagger : 0;
          const opacity = DIM[item.role] ?? 1;
          return (
            <motion.g
              key={item.key}
              initial={entering && !reducedMotion ? { opacity: 0, y: enterOffset } : false}
              animate={{ opacity, y: 0, transition: { ...(entering ? motionTokens.childrenEnter : motionTokens.fade), delay } }}
              exit={{ opacity: 0, transition: reducedMotion ? { duration: 0 } : motionTokens.childrenExit }}
            >
              <UnitNode
                node={item.node}
                rect={item.rect}
                role={item.role}
                scale={labelScale}
                selected={selectedId !== null && item.node.id === selectedId && (item.role === "child" || item.role === "sibling")}
                interactive={INTERACTIVE_ROLES.has(item.role) && item.role !== "focus"}
                thumbnail={item.thumbnail}
                ariaLabel={ariaLabelFor(item.node)}
                onActivate={onActivate}
                onFocusUnit={onFocusUnit}
              />
            </motion.g>
          );
        })}
      </AnimatePresence>
      {showLinks && (
        <Links
          links={tree.links}
          rects={geo.rects}
          pathOf={(id) => `@${id}`}
          scale={labelScale || 1}
          dimmed={false}
        />
      )}
    </svg>
  );
});
