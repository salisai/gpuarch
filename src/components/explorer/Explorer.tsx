"use client";

import dynamic from "next/dynamic";
import { useGesture } from "@use-gesture/react";
import { useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { PrecisionSelect } from "@/components/controls/PrecisionSelect";
import { SparsityToggle } from "@/components/controls/SparsityToggle";
import { VariantSwitcher } from "@/components/controls/VariantSwitcher";
import { Breadcrumb } from "@/components/explorer/Breadcrumb";
import { Canvas } from "@/components/explorer/Canvas";
import { describeUnit } from "@/lib/describe";
import { Legend } from "@/components/explorer/Legend";
import { Minimap } from "@/components/explorer/Minimap";
import { QuerySync } from "@/components/explorer/QuerySync";
import { ScreenReaderTree } from "@/components/explorer/ScreenReaderTree";
import { fitCamera, useCamera, type Insets, ZERO_INSETS } from "@/components/explorer/useCamera";
import { ZoomControls } from "@/components/explorer/ZoomControls";
import { motionConfig } from "@/config/motion";
import { buildTree, nearestEnabled, type ResolvedNode } from "@/lib/build-tree";
import { dieLocalRects, worldGeometry, type Rect } from "@/lib/layout";
import { NODE_PATH, explorerHref, parentPath } from "@/lib/paths";
import { DEFAULT_PRECISION, DEFAULT_SPARSITY, hasSparse, getPrecision, type Sparsity } from "@/lib/precision";
import { renderWindow } from "@/lib/render-window";
import { useExplorer } from "@/store/explorer";
import { usePreferences } from "@/store/preferences";

const ShortcutsDialog = dynamic(() => import("@/components/explorer/ShortcutsDialog"), { ssr: false });

export interface ExplorerProps {
  variantId: string;
  /** Tree path from the URL (segments after the variant). */
  routePath: string;
  /** The detail panel (desktop) / sheet (mobile), given the explorer's state. */
  renderPanel: (api: ExplorerPanelApi) => ReactNode;
  /** Bottom inset (px) reserved by the mobile sheet's lowest snap point. */
  bottomInset?: number;
}

export interface ExplorerPanelApi {
  tree: ReturnType<typeof buildTree>;
  focusPath: string;
  unit: string | null;
  precision: string;
  sparsity: Sparsity;
  zoomTo: (path: string) => void;
  zoomOut: (() => void) | null;
  /** Select a child of the focus (?unit=), or clear the selection with null. */
  select: (unitId: string | null) => void;
}

function padded(r: Rect, pad = motionConfig.cameraPadding): Rect {
  return { x: r.x - r.w * pad, y: r.y - r.h * pad, w: r.w * (1 + 2 * pad), h: r.h * (1 + 2 * pad) };
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/** Direction-aware nearest neighbour among rects (arrow-key navigation). */
function nearestInDirection(from: Rect, candidates: { path: string; rect: Rect }[], key: string): string | null {
  const c = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  let best: { path: string; score: number } | null = null;
  for (const cand of candidates) {
    const d = { x: cand.rect.x + cand.rect.w / 2 - c.x, y: cand.rect.y + cand.rect.h / 2 - c.y };
    const along = key === "ArrowRight" ? d.x : key === "ArrowLeft" ? -d.x : key === "ArrowDown" ? d.y : -d.y;
    const across = key === "ArrowRight" || key === "ArrowLeft" ? Math.abs(d.y) : Math.abs(d.x);
    if (along <= 1e-6) continue;
    const score = along + across * 2;
    if (!best || score < best.score) best = { path: cand.path, score };
  }
  return best?.path ?? null;
}

export function Explorer({ variantId, routePath, renderPanel, bottomInset = 0 }: ExplorerProps) {
  const router = useRouter();
  const tree = useMemo(() => buildTree(variantId), [variantId]);
  const focusPath = tree.index.has(routePath) ? routePath : NODE_PATH;

  const activeGpu = usePreferences((s) => s.activeGpu);
  const setActiveGpu = usePreferences((s) => s.setActiveGpu);
  const precision = usePreferences((s) => s.precision);
  const sparsity = usePreferences((s) => s.sparsity);
  const unit = useExplorer((s) => s.unit);
  const reducedMotion = useReducedMotion() ?? false;

  const geo = useMemo(() => worldGeometry(tree, activeGpu), [tree, activeGpu]);
  const dieRects = useMemo(() => dieLocalRects(tree), [tree]);
  const items = useMemo(() => renderWindow(tree, geo, focusPath), [tree, geo, focusPath]);
  const focusRect = focusPath === NODE_PATH ? geo.world : (geo.rects.get(focusPath) ?? geo.world);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  // The top overlay (breadcrumb + controls) wraps on narrow screens; keep the focus below it.
  const overlayRef = useRef<HTMLDivElement>(null);
  const [topInset, setTopInset] = useState(0);
  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTopInset(Math.round(el.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const insets: Insets = useMemo(() => ({ ...ZERO_INSETS, top: topInset, bottom: bottomInset }), [topInset, bottomInset]);
  const initialView = useMemo(() => padded(focusRect), [focusRect]);
  // The server has no viewport; start from a neutral camera centred on the focus.
  const camera = useCamera(containerRef, fitCamera(focusRect, { w: 1440, h: 900 }), reducedMotion);

  const query = useMemo(
    () => ({
      precision: precision !== DEFAULT_PRECISION ? precision : null,
      sparsity: sparsity !== DEFAULT_SPARSITY ? sparsity : null,
    }),
    [precision, sparsity],
  );
  const href = useCallback((path: string, unitId?: string | null) => explorerHref(variantId, path, { ...query, unit: unitId }), [variantId, query]);

  /* ----------------------------- camera follow ----------------------------- */
  const lastInputKeyboard = useRef(false);
  const lastPointerType = useRef<string>("mouse");
  const firstFit = useRef(true);
  const fitFocus = useCallback(
    (instant = false) => {
      camera.fitTo(focusRect, {
        instant,
        insets,
        onComplete: () => {
          if (!lastInputKeyboard.current) return;
          lastInputKeyboard.current = false;
          // Move keyboard focus into the new level (DESIGN_SYSTEM §5.1 step 5).
          const first = items.filter((i) => i.role === "child").sort((a, b) => a.order - b.order)[0];
          if (first) svgRef.current?.querySelector<SVGGElement>(`[data-path="${CSS.escape(first.key)}"][tabindex]`)?.focus();
        },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [camera.fitTo, focusRect, insets, items],
  );

  // Animate only when the user navigates (new focus or variant); layout changes (resize,
  // panel/sheet, wrapping toolbar) re-frame instantly so the camera never flies in from a stale fit.
  const lastFit = useRef<{ focusPath: string; geo: typeof geo } | null>(null);
  useEffect(() => {
    if (camera.viewport.w === 0) return;
    const prev = lastFit.current;
    const navigated = prev !== null && (prev.focusPath !== focusPath || prev.geo !== geo);
    fitFocus(firstFit.current || !navigated);
    firstFit.current = false;
    lastFit.current = { focusPath, geo };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusPath, camera.viewport.w, camera.viewport.h, geo, insets.top, insets.bottom]);

  /* ------------------------------ navigation ------------------------------- */
  const zoomTo = useCallback((path: string) => router.push(href(path), { scroll: false }), [router, href]);
  const zoomOut = useMemo(() => {
    const p = parentPath(focusPath);
    if (p === null) return null;
    // From the die, go back to the node view (all GPU slots are the same die).
    return () => router.push(href(p), { scroll: false });
  }, [focusPath, router, href]);

  const select = useCallback(
    (node: ResolvedNode, toggle = true) => {
      const parent = node.parent ?? NODE_PATH;
      const id = node.path.startsWith("@") ? node.path.slice(1) : node.id;
      const same = unit === id && parent === focusPath;
      const url = href(parent, same && toggle ? null : id);
      if (parent === focusPath) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [unit, focusPath, href, router],
  );

  const onActivate = useCallback(
    (node: ResolvedNode) => {
      const touch = lastPointerType.current === "touch";
      const isChild = node.parent === focusPath;
      const childId = node.path.startsWith("@") ? node.path.slice(1) : node.id;
      // Touch: the first tap on a zoomable child selects it, a second tap zooms (PRODUCT §3.4).
      if (touch && isChild && node.zoomable && node.enabled && unit !== childId) {
        select(node, false);
        return;
      }
      // GPU slots in the node view: remember which one, then zoom into the die.
      if (node.target) {
        const idx = Number(node.id.replace(/^\D+/, ""));
        if (Number.isFinite(idx)) setActiveGpu(idx);
        router.push(href(node.target), { scroll: false });
        return;
      }
      if (node.zoomable && node.enabled) {
        router.push(href(node.path), { scroll: false });
        return;
      }
      select(node);
    },
    [focusPath, unit, href, router, select, setActiveGpu],
  );

  /* ------------------------------- zoom helpers----------------------------- */
  const zMin = useMemo(() => Math.min(...[...geo.rects.values()].map((r) => Math.min(r.w, r.h))) / 400, [geo]);
  const clampZ = useCallback(
    (z: number) => {
      const vp = camera.viewport;
      const zMax = vp.w ? Math.max(geo.world.w / vp.w, geo.world.h / vp.h) * 2 : z;
      return Math.min(zMax, Math.max(zMin, z));
    },
    [camera.viewport, geo, zMin],
  );

  const zoomAround = useCallback(
    (factor: number, px: number, py: number) => {
      const c = camera.get();
      const vp = camera.viewport;
      const z = clampZ(c.z * factor);
      const wx = c.cx + (px - vp.w / 2) * c.z;
      const wy = c.cy + (py - vp.h / 2) * c.z;
      camera.setCamera({ cx: wx - (px - vp.w / 2) * z, cy: wy - (py - vp.h / 2) * z, z });
    },
    [camera, clampZ],
  );
  const zoomBy = (factor: number) => zoomAround(factor, camera.viewport.w / 2, (camera.viewport.h + insets.top - insets.bottom) / 2);

  /* ------------------------------- keyboard -------------------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (useExplorer.getState().paletteOpen || useExplorer.getState().shortcutsOpen) return;
      if (e.key === "?") {
        e.preventDefault();
        useExplorer.getState().setShortcutsOpen(true);
        return;
      }
      if (e.key === "Escape" || e.key === "Backspace") {
        if (e.key === "Escape" && useExplorer.getState().unit) {
          e.preventDefault();
          router.replace(href(focusPath), { scroll: false });
          return;
        }
        if (zoomOut) {
          e.preventDefault();
          lastInputKeyboard.current = true;
          zoomOut();
        }
        return;
      }
      if (e.key === "+" || e.key === "=") zoomBy(1 / 1.4);
      if (e.key === "-" || e.key === "_") zoomBy(1.4);
      if (e.key === "0") fitFocus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onSvgKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Enter" || e.key === " ") lastInputKeyboard.current = true;
    if (!e.key.startsWith("Arrow")) return;
    const el = document.activeElement;
    const path = el instanceof SVGGElement ? el.dataset.path : undefined;
    const current = items.find((i) => i.key === path);
    const pool = items.filter((i) => i.role === (current?.role ?? "child") && i.key !== path);
    if (!current) {
      const first = items.filter((i) => i.role === "child").sort((a, b) => a.order - b.order)[0];
      if (first) svgRef.current?.querySelector<SVGGElement>(`[data-path="${CSS.escape(first.key)}"][tabindex]`)?.focus();
      e.preventDefault();
      return;
    }
    const next = nearestInDirection(current.rect, pool.map((i) => ({ path: i.key, rect: i.rect })), e.key);
    if (next) {
      e.preventDefault();
      svgRef.current?.querySelector<SVGGElement>(`[data-path="${CSS.escape(next)}"][tabindex]`)?.focus();
    }
  };

  useGesture(
    {
      onWheel: ({ event, delta: [, dy], first }) => {
        event.preventDefault();
        if (first) lastInputKeyboard.current = false;
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const e = event as WheelEvent;
        const scale = e.ctrlKey ? 8 : 1; // trackpad pinch arrives as ctrl+wheel
        zoomAround(Math.exp(dy * motionConfig.wheelZoomFactor * scale), e.clientX - rect.left, e.clientY - rect.top);
      },
      onDrag: ({ delta: [dx, dy], pinching, tap, event }) => {
        if (tap || pinching) return;
        if ((event as PointerEvent).pointerType === "touch" && (event as TouchEvent).touches?.length > 1) return;
        const c = camera.get();
        camera.setCamera({ cx: c.cx - dx * c.z, cy: c.cy - dy * c.z, z: c.z });
      },
      onPinch: ({ origin: [ox, oy], movement: [ms], memo, first }) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return memo;
        const prev = first ? 1 : ((memo as number | undefined) ?? 1);
        zoomAround(prev / ms, ox - rect.left, oy - rect.top);
        return ms;
      },
    },
    {
      target: svgRef,
      eventOptions: { passive: false },
      drag: { filterTaps: true, threshold: 4, pointer: { buttons: [1] } },
      pinch: { scaleBounds: { min: 0.05, max: 40 } },
    },
  );

  const panTo = (wx: number, wy: number) => camera.setCamera({ ...camera.get(), cx: wx, cy: wy });

  /* ------------------------------- controls -------------------------------- */
  const setPrecision = usePreferences((s) => s.setPrecision);
  const setSparsity = usePreferences((s) => s.setSparsity);
  const replaceQuery = (next: { precision: string; sparsity: Sparsity }) =>
    router.replace(
      explorerHref(variantId, focusPath, {
        unit,
        precision: next.precision !== DEFAULT_PRECISION ? next.precision : null,
        sparsity: next.sparsity !== DEFAULT_SPARSITY ? next.sparsity : null,
      }),
      { scroll: false },
    );
  const onVariant = (id: string) => {
    if (id === variantId) return;
    // Keep the path; if that unit is fused off in the new variant, zoom out to its nearest enabled ancestor.
    const target = nearestEnabled(buildTree(id), focusPath);
    router.push(explorerHref(id, target, { ...query, unit: target === focusPath ? unit : null }), { scroll: false });
  };
  const sparseAvailable = hasSparse(tree.variant, precision) && getPrecision(precision)?.engine === "tensor";

  const selectUnit = useCallback(
    (unitId: string | null) => router.replace(href(focusPath, unitId), { scroll: false }),
    [router, href, focusPath],
  );
  // Marks the explorer as interactive (hydrated and measured); used by e2e tests.
  const ready = camera.viewport.w > 0;

  // The shortcuts dialog is code-split: mount it the first time it opens, then keep it (exit animation).
  const shortcutsOpen = useExplorer((s) => s.shortcutsOpen);
  const [shortcutsUsed, setShortcutsUsed] = useState(false);
  if (shortcutsOpen && !shortcutsUsed) setShortcutsUsed(true);

  // The panel follows a deferred copy of the state: the click commits the camera move first,
  // and the panel content re-renders in a low-priority pass (it cross-fades anyway).
  const panelApi = useMemo(
    () => ({ tree, focusPath, unit, precision, sparsity, zoomTo, zoomOut, select: selectUnit }),
    [tree, focusPath, unit, precision, sparsity, zoomTo, zoomOut, selectUnit],
  );
  const panel = renderPanel(useDeferredValue(panelApi));
  const dieWorld = geo.rects.get("gpu") ?? geo.world;

  return (
    <div className="flex min-h-0 flex-1" data-explorer-ready={ready}>
      <Suspense fallback={null}>
        <QuerySync />
      </Suspense>
      <div
        ref={containerRef}
        className="bg-dot-grid relative min-w-0 flex-1 overflow-hidden"
        onPointerDownCapture={(e) => {
          lastPointerType.current = e.pointerType;
          lastInputKeyboard.current = false;
        }}
      >
        <Canvas
          ref={svgRef}
          tree={tree}
          geo={geo}
          dieRects={dieRects}
          items={items}
          focusPath={focusPath}
          selectedId={unit}
          camera={camera}
          initialView={initialView}
          reducedMotion={reducedMotion}
          ariaLabelFor={describeUnit}
          onActivate={onActivate}
          onBackgroundClick={() => unit && router.replace(href(focusPath), { scroll: false })}
        />
        {/* Keyboard handling for the canvas lives on a wrapper so arrow keys reach it. */}
        <div className="sr-only" aria-live="polite">
          {describeUnit(tree.index.get(focusPath) ?? tree.node)}
        </div>
        <ScreenReaderTree tree={tree} focusPath={focusPath} href={href} />

        <div ref={overlayRef} className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-2 p-2 sm:p-3">
          <Breadcrumb tree={tree} focusPath={focusPath} query={query} className="rounded-sm border border-border bg-surface-1/95 px-1 shadow-float" />
          <div className="pointer-events-auto ml-auto flex flex-wrap items-center justify-end gap-2">
            <VariantSwitcher variantId={variantId} architecture={tree.architecture.id} onChange={onVariant} />
            <PrecisionSelect
              variant={tree.variant}
              value={precision}
              onChange={(p) => {
                setPrecision(p);
                replaceQuery({ precision: p, sparsity });
              }}
            />
            <SparsityToggle
              value={sparsity}
              available={sparseAvailable}
              onChange={(sp) => {
                setSparsity(sp);
                replaceQuery({ precision, sparsity: sp });
              }}
            />
          </div>
        </div>

        <div
          className="pointer-events-none absolute right-2 flex flex-col items-end gap-2 sm:right-3"
          style={{ bottom: bottomInset + 12 }}
        >
          {camera.manual && (
            <button
              type="button"
              onClick={() => fitFocus()}
              className="pointer-events-auto h-8 cursor-pointer rounded-sm border border-border bg-surface-1 px-3 text-xs text-fg shadow-float hover:bg-surface-3"
            >
              Recenter
            </button>
          )}
          <ZoomControls onZoomIn={() => zoomBy(1 / 1.4)} onZoomOut={() => zoomBy(1.4)} onFit={() => fitFocus()} onBack={zoomOut} />
        </div>

        <div className="pointer-events-none absolute left-2 flex flex-col items-start gap-2 sm:left-3" style={{ bottom: bottomInset + 12 }}>
          <Legend className="w-52" />
          {focusPath !== NODE_PATH && <Minimap camera={camera} die={dieWorld} onJump={panTo} className="hidden lg:block" />}

        </div>

        {/* Arrow keys / Enter bubble here from focused units. */}
        <KeyBridge svgRef={svgRef} onKeyDown={onSvgKeyDown} />
      </div>
      {panel}
      {shortcutsUsed && <ShortcutsDialog />}
    </div>
  );
}

/** Attaches the React-style key handler to the SVG element (SVG roots don't get React key props via forwardRef). */
function KeyBridge({ svgRef, onKeyDown }: { svgRef: React.RefObject<SVGSVGElement | null>; onKeyDown: (e: React.KeyboardEvent<SVGSVGElement>) => void }) {
  const handler = useRef(onKeyDown);
  useEffect(() => {
    handler.current = onKeyDown;
  });
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const listener = (e: KeyboardEvent) => handler.current(e as unknown as React.KeyboardEvent<SVGSVGElement>);
    svg.addEventListener("keydown", listener);
    return () => svg.removeEventListener("keydown", listener);
  }, [svgRef]);
  return null;
}
