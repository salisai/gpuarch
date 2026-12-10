"use client";

import { animate, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cameraTiming, motionConfig, motionTokens } from "@/config/motion";
import type { Rect } from "@/lib/layout";

/**
 * The camera is a world-space view rect (cx, cy = centre; z = world units per screen px).
 * The SVG maps it to the screen through `viewBox`, so the first paint needs no JS and
 * deep links render already framed.
 *
 * Animated moves are "flights": the canvas renders once at the flight's reference camera
 * (`flight`) and the move itself is a composited CSS transform, so no SVG layout or React
 * render happens per frame. Gestures write the camera directly (viewBox path).
 */
export interface CameraState {
  cx: number;
  cy: number;
  /** World units per CSS pixel (inverse of scale). */
  z: number;
}

export interface Viewport {
  w: number;
  h: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Animation progress at which the camera counts as arrived (focus moves, URL settles). */
const ARRIVED_AT = 0.995;

export const ZERO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Camera that fits `rect` with padding into the visible part of the viewport. */
export function fitCamera(rect: Rect, vp: Viewport, insets: Insets = ZERO_INSETS, padding: number = motionConfig.cameraPadding): CameraState {
  const availW = Math.max(1, vp.w - insets.left - insets.right);
  const availH = Math.max(1, vp.h - insets.top - insets.bottom);
  const w = rect.w * (1 + 2 * padding);
  const h = rect.h * (1 + 2 * padding);
  const z = Math.max(w / availW, h / availH);
  // Shift the centre so the rect sits in the middle of the *visible* area.
  const dx = ((insets.right - insets.left) / 2) * z;
  const dy = ((insets.bottom - insets.top) / 2) * z;
  return { cx: rect.x + rect.w / 2 + dx, cy: rect.y + rect.h / 2 + dy, z };
}

export function viewBoxOf(c: CameraState, vp: Viewport): string {
  const w = vp.w * c.z;
  const h = vp.h * c.z;
  return `${c.cx - w / 2} ${c.cy - h / 2} ${w} ${h}`;
}

/** Interpolate in log-zoom space so the target moves at a steady pace on screen. */
export function interpolateCamera(a: CameraState, b: CameraState, t: number): CameraState {
  const z = a.z * Math.pow(b.z / a.z, t);
  const ratio = Math.abs(1 - a.z / b.z) < 1e-6 ? t : (1 - a.z / z) / (1 - a.z / b.z);
  const u = Number.isFinite(ratio) ? ratio : t;
  return { cx: a.cx + (b.cx - a.cx) * u, cy: a.cy + (b.cy - a.cy) * u, z };
}

/**
 * Flight length in seconds: longer for bigger zoom ratios and longer pans, so a one-level hop is
 * snappy and a five-level palette jump still reads as one continuous move.
 */
export function flightSeconds(a: CameraState, b: CameraState): number {
  const decades = Math.abs(Math.log10(b.z / a.z));
  // Pan measured in screen px at the more zoomed-out end (what the eye tracks).
  const panPx = Math.hypot(b.cx - a.cx, b.cy - a.cy) / Math.max(a.z, b.z);
  const base = motionTokens.camera.visualDuration;
  const t = base + cameraTiming.perDecade * decades + cameraTiming.perKPx * (panPx / 1000);
  return Math.min(cameraTiming.max, Math.max(base, t));
}

export interface CameraApi {
  /** Current camera; `scale` (px per world unit) = 1 / z. */
  cx: MotionValue<number>;
  cy: MotionValue<number>;
  z: MotionValue<number>;
  viewport: Viewport;
  /** Fit a rect; `instant` skips the animation (first paint, reduced motion). */
  fitTo: (rect: Rect, opts?: { instant?: boolean; insets?: Insets; onComplete?: () => void }) => void;
  /** Set the camera directly (gestures). Marks the view as manually moved. */
  setCamera: (c: CameraState) => void;
  get: () => CameraState;
  manual: boolean;
  clearManual: () => void;
  animating: boolean;
  /**
   * Reference camera of the running flight (the more zoomed-in end of it), or null when the
   * camera is still or moved by gestures. The canvas draws at this camera and animates a
   * CSS transform; rendering at the zoomed-in end means the transform only ever scales down.
   */
  flight: MotionValue<CameraState | null>;
  /** Length (s) of the current or most recent flight; 0 after an instant fit. */
  flightDuration: () => number;
}

export function useCamera(containerRef: React.RefObject<HTMLElement | null>, initial: CameraState, reducedMotion: boolean): CameraApi {
  const cx = useMotionValue(initial.cx);
  const cy = useMotionValue(initial.cy);
  const z = useMotionValue(initial.z);
  const [viewport, setViewport] = useState<Viewport>({ w: 0, h: 0 });
  const [manual, setManual] = useState(false);
  const [animating, setAnimating] = useState(false);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const flight = useMotionValue<CameraState | null>(null);
  const duration = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setViewport((v) => (v.w === r.width && v.h === r.height ? v : { w: r.width, h: r.height }));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef]);

  const get = useCallback((): CameraState => ({ cx: cx.get(), cy: cy.get(), z: z.get() }), [cx, cy, z]);

  const set = useCallback(
    (c: CameraState) => {
      cx.set(c.cx);
      cy.set(c.cy);
      z.set(c.z);
    },
    [cx, cy, z],
  );

  const fitTo = useCallback<CameraApi["fitTo"]>(
    (rect, opts = {}) => {
      if (viewport.w === 0) return;
      const target = fitCamera(rect, viewport, opts.insets);
      controls.current?.stop();
      setManual(false);
      if (opts.instant || reducedMotion) {
        duration.current = 0;
        flight.set(null);
        set(target);
        setAnimating(false);
        opts.onComplete?.();
        return;
      }
      const from = get();
      let arrived = false;
      // The spring's tail is invisible; treat the camera as arrived once it is visually there.
      const arrive = () => {
        if (arrived) return;
        arrived = true;
        setAnimating(false);
        opts.onComplete?.();
      };
      setAnimating(true);
      duration.current = flightSeconds(from, target);
      flight.set(target.z <= from.z ? target : from);
      controls.current = animate(0, 1, {
        ...motionTokens.camera,
        visualDuration: duration.current,
        onUpdate: (t) => {
          set(interpolateCamera(from, target, t));
          if (t >= ARRIVED_AT) arrive();
        },
        onComplete: () => {
          set(target);
          flight.set(null);
          arrive();
        },
      });
    },
    [viewport, reducedMotion, get, set, flight],
  );

  const setCamera = useCallback(
    (c: CameraState) => {
      controls.current?.stop();
      setAnimating(false);
      flight.set(null);
      set(c);
      setManual(true);
    },
    [set, flight],
  );

  const flightDuration = useCallback(() => duration.current, []);

  return useMemo(
    () => ({ cx, cy, z, viewport, fitTo, setCamera, get, manual, clearManual: () => setManual(false), animating, flight, flightDuration }),
    [cx, cy, z, viewport, fitTo, setCamera, get, manual, animating, flight, flightDuration],
  );
}
