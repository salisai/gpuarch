/**
 * The render window (ARCHITECTURE §5): never mount all ~100 k leaf cells. For a focused
 * path we render (a) ancestors as context outlines, (b) the focused node's siblings
 * (dimmed), (c) its children, and (d) grandchildren as simplified blocks.
 */
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import type { Rect, WorldGeometry } from "@/lib/layout";
import { NODE_PATH, pathChain } from "@/lib/paths";

export type Role =
  /** An ancestor of the focus: outline only. */
  | "frame"
  /** Children of distant ancestors (aunts): dimmed outlines. */
  | "context"
  /** The focus' siblings: dimmed, still clickable. */
  | "sibling"
  /** Simplified insides of a sibling. */
  | "sibling-child"
  | "focus"
  | "child"
  /** Simplified insides of a child. */
  | "grandchild";

export interface RenderItem {
  key: string;
  node: ResolvedNode;
  rect: Rect;
  role: Role;
  /** Position among its siblings in reading order (for stagger). */
  order: number;
  /** Draw the die thumbnail inside (GPU slots in the node view). */
  thumbnail: boolean;
}

export const INTERACTIVE_ROLES: ReadonlySet<Role> = new Set(["context", "sibling", "child", "focus"]);

/** Reading order: top→bottom, then left→right (rows are bucketed to tolerate tiny offsets). */
function readingOrder(items: { rect: Rect }[]): number[] {
  const idx = items.map((_, i) => i);
  const unit = Math.max(1, ...items.map((i) => i.rect.h)) / 4;
  idx.sort((a, b) => {
    const ra = items[a]?.rect as Rect;
    const rb = items[b]?.rect as Rect;
    const rowA = Math.round(ra.y / unit);
    const rowB = Math.round(rb.y / unit);
    return rowA !== rowB ? rowA - rowB : ra.x - rb.x;
  });
  const order = new Array<number>(items.length);
  idx.forEach((itemIndex, rank) => (order[itemIndex] = rank));
  return order;
}

function childrenOf(tree: ResolvedTree, n: ResolvedNode, geo: WorldGeometry, focusIsNode: boolean): ResolvedNode[] {
  if (n.path !== NODE_PATH) return n.children;
  // In the node view the active slot *is* the die, unless we are looking at the node itself.
  return n.children.map((c) => (!focusIsNode && c.path === geo.activeSlot ? tree.gpu : c));
}

export function renderWindow(tree: ResolvedTree, geo: WorldGeometry, focusPath: string): RenderItem[] {
  const chain = pathChain(focusPath);
  const focusIsNode = focusPath === NODE_PATH;
  const out: RenderItem[] = [];
  const rectOf = (n: ResolvedNode) => geo.rects.get(n.path);

  const pushGroup = (nodes: ResolvedNode[], role: Role, exclude?: string) => {
    const list = nodes
      .filter((n) => n.path !== exclude)
      .map((n) => ({ n, rect: rectOf(n) }))
      .filter((x): x is { n: ResolvedNode; rect: Rect } => !!x.rect);
    const order = readingOrder(list);
    list.forEach(({ n, rect }, i) => {
      out.push({ key: n.path, node: n, rect, role, order: order[i] ?? i, thumbnail: n.kind === "gpu" && n.path !== "gpu" });
    });
    return list.map((x) => x.n);
  };

  chain.forEach((path, i) => {
    const n = tree.index.get(path);
    const rect = n && rectOf(n);
    if (!n || !rect) return;
    const isFocus = i === chain.length - 1;
    out.push({ key: n.path, node: n, rect, role: isFocus ? "focus" : "frame", order: 0, thumbnail: false });

    const kids = childrenOf(tree, n, geo, focusIsNode);
    if (isFocus) {
      const shown = pushGroup(kids, "child");
      for (const c of shown) pushGroup(c.children, "grandchild");
      return;
    }
    const next = chain[i + 1];
    const isParentOfFocus = i === chain.length - 2;
    const shown = pushGroup(kids, isParentOfFocus ? "sibling" : "context", next);
    if (isParentOfFocus) for (const s of shown) pushGroup(s.children, "sibling-child");
  });

  return out;
}
