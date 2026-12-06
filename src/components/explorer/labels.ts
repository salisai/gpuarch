/**
 * Canvas label rule (DESIGN_SYSTEM §3): on-screen size = base × camera scale.
 * Below 11 px the label hides (shown on hover/focus as a tooltip instead); above 18 px it is
 * clamped by counter-scaling. Labels are inset 6 px from their unit's stroke.
 */
import type { ResolvedNode } from "@/lib/build-tree";
import { headerHeight, type Rect } from "@/lib/layout";
import { isContainerKind } from "@/lib/unit-style";

export const LABEL_MIN_PX = 11;
export const LABEL_MAX_PX = 18;
export const LABEL_INSET_PX = 6;
/** Units drawn as a grid of cells keep this fraction of their height for the label. */
export const REPEAT_BAND = 0.2;
/** Approximate advance of Geist Mono uppercase glyphs, in em. */
const MONO_ADVANCE = 0.62;
const TRACKING = 0.06;

export interface LabelLayout {
  text: string;
  /** Font size in world units. */
  size: number;
  x: number;
  y: number;
  anchor: "start" | "middle";
}

function textWidth(text: string, size: number): number {
  return text.length * size * (MONO_ADVANCE + TRACKING);
}

/** Pick the label text and position for a unit at camera `scale`, or null when unreadable. */
export function labelFor(node: ResolvedNode, rect: Rect, scale: number, displayLabel: string, shortLabel?: string): LabelLayout | null {
  const container = isContainerKind(node.kind);
  const inset = LABEL_INSET_PX / scale;
  const banded = !container && (node.repeat ?? 0) > 1;
  const base = container ? headerHeight(rect) * 0.78 : banded ? rect.h * REPEAT_BAND * 0.7 : Math.min(rect.h * 0.36, rect.w * 0.2);
  let size = Math.min(base, LABEL_MAX_PX / scale);
  if (size * scale < LABEL_MIN_PX) return null;

  const room = rect.w - 2 * inset;
  const candidates = [displayLabel, shortLabel].filter((t): t is string => !!t);
  for (const text of candidates) {
    let s = size;
    // Shrink towards the minimum before giving up on this candidate.
    while (textWidth(text, s) > room && s * scale > LABEL_MIN_PX) s *= 0.92;
    if (textWidth(text, s) <= room && s * scale >= LABEL_MIN_PX - 0.01) {
      size = s;
      if (container) return { text, size, x: rect.x + inset, y: rect.y + inset + size * 0.8, anchor: "start" };
      if (banded) return { text, size, x: rect.x + rect.w / 2, y: rect.y + (rect.h * REPEAT_BAND) / 2 + size * 0.35, anchor: "middle" };
      if (size + 2 * inset > rect.h) continue;
      return { text, size, x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 + size * 0.35, anchor: "middle" };
    }
  }
  return null;
}

/** Quantize the camera scale so labels re-layout only when crossing ~9 % steps. */
export function zoomBucket(scale: number): number {
  const step = Math.log2(1.09);
  return Math.pow(2, Math.round(Math.log2(Math.max(scale, 1e-6)) / step) * step);
}
