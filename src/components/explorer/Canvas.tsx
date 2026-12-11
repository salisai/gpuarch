"use client";

import { AnimatePresence, motion, useMotionValueEvent } from "motion/react";
import { forwardRef, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { CanvasDefs } from "@/components/explorer/CanvasDefs";
import { zoomBucket } from "@/components/explorer/labels";
import { Links } from "@/components/explorer/Links";
import { UnitNode } from "@/components/explorer/UnitNode";
import type { CameraApi, CameraState } from "@/components/explorer/useCamera";
import { viewBoxOf } from "@/components/explorer/useCamera";
import { cameraTiming, motionConfig, motionTokens } from "@/config/motion";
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
  // React sets the viewBox once (first paint / no-JS). After that only the camera writes it: a
  // React-owned viewBox would jump to the new focus on commit, a frame before the flight starts.
  const [staticViewBox] = useState(() => `${initialView.x} ${initialView.y} ${initialView.w} ${initialView.h}`);
  // Start from the camera the server assumed so labels are in the static HTML too.
  const [scale, setScale] = useState<number | null>(() => zoomBucket(1 / camera.z.get()));
  const { viewport } = camera;

  /**
   * Apply the camera without a React render. Still or gesture-driven: write the viewBox.
   * During a flight: draw once at the flight's reference camera and move the whole SVG with a
   * composited transform (ARCHITECTURE §5: animate one transform, never the layout).
   */
  const flying = useRef<CameraState | null>(null);
  const apply = () => {
    const svg = svgRef.current;
    if (!svg || viewport.w === 0) return;
    const c = camera.get();
    const f = camera.flight.get();
    if (f) {
      if (flying.current !== f) {
        flying.current = f;
        svg.setAttribute("viewBox", viewBoxOf(f, viewport));
        svg.style.overflow = "visible";
        svg.style.transformOrigin = "0 0";
        svg.style.willChange = "transform";
      }
      // A world point at screen s_f under the flight camera must appear at s_c under the current one.
      const k = f.z / c.z;
      const tx = (f.cx - (viewport.w * f.z) / 2 - (c.cx - (viewport.w * c.z) / 2)) / c.z;
      const ty = (f.cy - (viewport.h * f.z) / 2 - (c.cy - (viewport.h * c.z) / 2)) / c.z;
      svg.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
      return;
    }
    if (flying.current) {
      flying.current = null;
      svg.style.transform = "";
      svg.style.overflow = "";
      svg.style.willChange = "";
    }
    svg.setAttribute("viewBox", viewBoxOf(c, viewport));
  };
  // Labels lay out for the flight's reference camera while flying (no re-render per frame),
  // and for the live camera, in ~9 % steps, otherwise. The re-layout touches every unit, so the
  // units read a deferred copy: React time-slices it and the camera keeps its frames.
  const updateScale = () => {
    const next = zoomBucket(1 / (camera.flight.get() ?? camera.get()).z);
    setScale((s) => (s === next ? s : next));
  };
  useMotionValueEvent(camera.cx, "change", apply);
  useMotionValueEvent(camera.cy, "change", apply);
  useMotionValueEvent(camera.z, "change", () => {
    apply();
    if (!camera.flight.get()) updateScale();
  });
  useMotionValueEvent(camera.flight, "change", () => {
    apply();
    updateScale();
  });
  useEffect(() => {
    apply();
    if (viewport.w > 0) updateScale();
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
  const deferredScale = useDeferredValue(scale);
  const labelScale = deferredScale ?? 0;
  const enterOffset = motionConfig.childrenEnterOffsetPx / (deferredScale ?? 1);
  // Children enter at a fixed fraction of the flight, so short hops and long jumps both feel in sync.
  const flight = camera.flightDuration();
  const enterDelay = flight > 0 ? flight * cameraTiming.childrenEnterAt : motionTokens.childrenEnterDelay;
  const maxOrder = Math.max(1, ...items.map((i) => i.order));
  const stagger = Math.min(motionTokens.childrenStagger, cameraTiming.childrenStaggerMax / maxOrder);
  const showLinks = focusPath === NODE_PATH;
  const dieLayout = tree.gpu.layout;
  const dieSize = dieLayout?.type === "absolute" ? dieLayout.size : { w: 1600, h: 1000 };
  const linksBehind = tree.template.linksBehind === true;
  const links = <Links links={tree.links} rects={geo.rects} pathOf={(id) => `@${id}`} scale={labelScale || 1} dimmed={false} />;
  // Links drawn "behind" still sit above the focused container's own fill, just under its children.
  const linksAt = showLinks && linksBehind ? sorted.findIndex((i) => LAYER[i.role] > LAYER.focus) : -1;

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
      viewBox={staticViewBox}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 block size-full touch-none select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onBackgroundClick?.();
      }}
    >
      <CanvasDefs scale={labelScale || 1} gpu={tree.gpu} dieRects={dieRects} dieSize={dieSize} />
      <AnimatePresence initial={false}>
        {sorted.flatMap((item, idx) => {
          const isNew = !firstPaint.current && !prev.has(item.key);
          const entering = isNew && (item.role === "child" || item.role === "grandchild");
          const delay = entering && !reducedMotion ? enterDelay + item.order * stagger : 0;
          const opacity = DIM[item.role] ?? 1;
          // New context (the parent's siblings when zooming out) fades in instead of popping.
          const initial = reducedMotion || !isNew ? false : entering ? { opacity: 0, y: enterOffset } : { opacity: 0 };
          const el = (
            <motion.g
              key={item.key}
              initial={initial}
              animate={{ opacity, y: 0, transition: { ...(entering ? motionTokens.childrenEnter : motionTokens.fade), delay } }}
              exit={{ opacity: 0, transition: reducedMotion ? motionTokens.cameraReduced : motionTokens.childrenExit }}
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
          return idx === linksAt ? [<g key="links-behind">{links}</g>, el] : [el];
        })}
      </AnimatePresence>
      {showLinks && !linksBehind && links}
    </svg>
  );
});
