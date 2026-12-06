/**
 * Deterministic geometry for every unit (ARCHITECTURE §4).
 * Pure: no DOM measurement, so server and client produce identical rects.
 */
import type { Layout } from "@/data/schema";
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import { NODE_PATH } from "@/lib/paths";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Inner padding of a container: 4 % of its shorter side. */
export const PADDING_RATIO = 0.04;
/** Label band at the top of a container, as a fraction of its shorter side. */
export const HEADER_RATIO = 0.1;

export function headerHeight(r: Rect): number {
  return Math.min(r.w, r.h) * HEADER_RATIO;
}

/** The area a container's children are placed in. Roots use their full rect. */
export function contentRect(r: Rect, isRoot: boolean): Rect {
  if (isRoot) return r;
  const pad = Math.min(r.w, r.h) * PADDING_RATIO;
  const head = headerHeight(r);
  return { x: r.x + pad, y: r.y + pad + head, w: Math.max(0, r.w - 2 * pad), h: Math.max(0, r.h - 2 * pad - head) };
}

function gapFor(layoutGap: number, c: Rect): number {
  return (layoutGap / 400) * Math.min(c.w, c.h);
}

/** Place `children` inside `c` according to `layout`. Returns child id → rect. */
export function placeChildren(layout: Layout, children: readonly Pick<ResolvedNode, "id" | "weight">[], c: Rect): Map<string, Rect> {
  const out = new Map<string, Rect>();
  switch (layout.type) {
    case "grid": {
      const cols = Math.max(1, Math.min(layout.cols, children.length));
      const rows = Math.max(1, Math.ceil(children.length / layout.cols));
      const gap = gapFor(layout.gap, c);
      const cw = (c.w - gap * (cols - 1)) / cols;
      const ch = (c.h - gap * (rows - 1)) / rows;
      children.forEach((child, i) => {
        const col = i % layout.cols;
        const row = Math.floor(i / layout.cols);
        out.set(child.id, { x: c.x + col * (cw + gap), y: c.y + row * (ch + gap), w: cw, h: ch });
      });
      return out;
    }
    case "rows": {
      const gap = gapFor(layout.gap, c);
      const n = layout.rows.length;
      const rh = (c.h - gap * (n - 1)) / n;
      const weightOf = new Map(children.map((ch) => [ch.id, ch.weight] as const));
      layout.rows.forEach((ids, r) => {
        const total = ids.reduce((s, id) => s + (weightOf.get(id) ?? 1), 0);
        const free = c.w - gap * (ids.length - 1);
        let x = c.x;
        for (const id of ids) {
          const w = (free * (weightOf.get(id) ?? 1)) / total;
          out.set(id, { x, y: c.y + r * (rh + gap), w, h: rh });
          x += w + gap;
        }
      });
      return out;
    }
    case "absolute": {
      const sx = c.w / layout.size.w;
      const sy = c.h / layout.size.h;
      for (const child of children) {
        const b = layout.boxes[child.id];
        if (b) out.set(child.id, { x: c.x + b.x * sx, y: c.y + b.y * sy, w: b.w * sx, h: b.h * sy });
      }
      return out;
    }
  }
}

/** Lay out a whole subtree: path → rect. The root is placed at `rect`. */
export function layoutTree(root: ResolvedNode, rect: Rect): Map<string, Rect> {
  const out = new Map<string, Rect>();
  const visit = (n: ResolvedNode, r: Rect, isRoot: boolean) => {
    out.set(n.path, r);
    if (!n.layout || n.children.length === 0) return;
    const placed = placeChildren(n.layout, n.children, contentRect(r, isRoot));
    for (const c of n.children) {
      const cr = placed.get(c.id);
      if (cr) visit(c, cr, false);
    }
  };
  visit(root, rect, true);
  return out;
}

export interface WorldGeometry {
  /** Rects of every unit in world coordinates, keyed by tree path. */
  rects: Map<string, Rect>;
  /** Size of the whole node (level 0) in world units. */
  world: Rect;
  /** Path of the node-view GPU slot that holds the detailed die. */
  activeSlot: string;
}

const geometryCache = new WeakMap<ResolvedTree, Map<number, WorldGeometry>>();

/**
 * World geometry: the node template at the origin, and the die laid out inside the
 * GPU slot the user last clicked (`activeGpu`). Memoized per tree and slot.
 */
export function worldGeometry(tree: ResolvedTree, activeGpu = 0): WorldGeometry {
  let perTree = geometryCache.get(tree);
  if (!perTree) {
    perTree = new Map();
    geometryCache.set(tree, perTree);
  }
  const hit = perTree.get(activeGpu);
  if (hit) return hit;

  const layout = tree.node.layout;
  const world: Rect =
    layout?.type === "absolute" ? { x: 0, y: 0, w: layout.size.w, h: layout.size.h } : { x: 0, y: 0, w: 1000, h: 1000 };
  const rects = layoutTree(tree.node, world);

  const slots = tree.node.children.filter((c) => c.kind === "gpu");
  const slot = slots[Math.min(activeGpu, slots.length - 1)] ?? slots[0];
  const slotRect = slot ? rects.get(slot.path) : undefined;
  const dieRect: Rect = slotRect ?? { x: 0, y: 0, w: 1600, h: 1000 };
  for (const [path, r] of layoutTree(tree.gpu, dieRect)) rects.set(path, r);

  const geo: WorldGeometry = { rects, world, activeSlot: slot?.path ?? NODE_PATH };
  perTree.set(activeGpu, geo);
  return geo;
}

/** Rect of a die subtree relative to the die's own origin (used for slot thumbnails). */
export function dieLocalRects(tree: ResolvedTree): Map<string, Rect> {
  const layout = tree.gpu.layout;
  const size = layout?.type === "absolute" ? layout.size : { w: 1600, h: 1000 };
  return layoutTree(tree.gpu, { x: 0, y: 0, w: size.w, h: size.h });
}

export function contains(outer: Rect, inner: Rect, eps = 1e-6): boolean {
  return (
    inner.x >= outer.x - eps &&
    inner.y >= outer.y - eps &&
    inner.x + inner.w <= outer.x + outer.w + eps &&
    inner.y + inner.h <= outer.y + outer.h + eps
  );
}

export function overlaps(a: Rect, b: Rect, eps = 1e-6): boolean {
  return a.x < b.x + b.w - eps && b.x < a.x + a.w - eps && a.y < b.y + b.h - eps && b.y < a.y + a.h - eps;
}
