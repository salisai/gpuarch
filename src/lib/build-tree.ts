import type { Architecture, Die, DieNode, Layout, Metric, NodeLink, NodeTemplate, UnitKind, Variant } from "@/data/schema";
import { resolveVariant } from "@/data/registry";
import { NODE_PATH, joinPath, parentPath } from "@/lib/paths";
import { isBlock, isGroup } from "@/lib/roles";

export interface ResolvedNode {
  id: string;
  /** Tree path (see lib/paths.ts). */
  path: string;
  kind: UnitKind;
  label: string;
  shortLabel?: string;
  zoomable: boolean;
  /** False when fused off / inactive in this variant. */
  enabled: boolean;
  repeat?: number;
  repeatCols?: number;
  layout?: Layout;
  weight: number;
  unitDoc?: string;
  /** Static, variant-independent facts from the die data. */
  metrics: Metric[];
  children: ResolvedNode[];
  parent: string | null;
  depth: number;
  /** Compute blocks (SMs, CUs) inside this subtree. */
  sms: { enabled: number; total: number };
  /** For GPU slots in the node view: the path a click navigates to. */
  target?: string;
}

export interface ResolvedTree {
  variant: Variant;
  die: Die;
  architecture: Architecture;
  template: NodeTemplate;
  node: ResolvedNode;
  gpu: ResolvedNode;
  links: NodeLink[];
  index: Map<string, ResolvedNode>;
  enabledSms: number;
  totalSms: number;
}

/** "gpu/gpc-0/tpc-1/sm-0" → "gpc-0/tpc-1/sm-0" (the form used in variant.enabled.sms, which lists compute blocks: SMs or CUs). */
export function dieRelative(path: string): string {
  return path.startsWith("gpu/") ? path.slice(4) : path;
}

interface Ctx {
  smSet: Set<string>;
  hbm: Set<string>;
  mc: Set<string>;
  index: Map<string, ResolvedNode>;
}

function disableSubtree(n: ResolvedNode): void {
  n.enabled = false;
  for (const c of n.children) disableSubtree(c);
}

function resolve(node: DieNode, path: string, depth: number, parentEnabled: boolean, ctx: Ctx): ResolvedNode {
  let enabled = parentEnabled;
  if (isBlock(node.kind)) enabled = parentEnabled && ctx.smSet.has(dieRelative(path));
  if (node.kind === "hbm") enabled = ctx.hbm.has(node.id);
  if (node.kind === "memory-controller") enabled = ctx.mc.has(node.id);

  const children = (node.children ?? []).map((c) => resolve(c, joinPath(path, c.id), depth + 1, enabled, ctx));

  let sms = { enabled: 0, total: 0 };
  if (isBlock(node.kind)) sms = { enabled: enabled ? 1 : 0, total: 1 };
  else for (const c of children) sms = { enabled: sms.enabled + c.sms.enabled, total: sms.total + c.sms.total };

  // Containers of compute blocks are enabled when any block inside them is.
  if (isGroup(node.kind) && sms.total > 0) enabled = sms.enabled > 0;
  // A fused-off group takes its fixed-function units (raster engine, ROPs, PolyMorph …) with it.
  if (!enabled) for (const c of children) disableSubtree(c);

  const resolved: ResolvedNode = {
    id: node.id,
    path,
    kind: node.kind,
    label: node.label,
    shortLabel: node.shortLabel,
    zoomable: node.zoomable,
    enabled,
    repeat: node.repeat,
    repeatCols: node.repeatCols,
    layout: node.layout,
    weight: node.weight,
    unitDoc: node.unitDoc,
    metrics: node.metrics,
    children,
    parent: parentPath(path),
    depth,
    sms,
  };
  ctx.index.set(path, resolved);
  return resolved;
}

const cache = new Map<string, ResolvedTree>();

/** Merge die + variant (+ node template) into an enabled-aware tree. Memoized per variant. */
export function buildTree(variantId: string): ResolvedTree {
  const hit = cache.get(variantId);
  if (hit) return hit;

  const { variant, die, architecture, template } = resolveVariant(variantId);
  const ctx: Ctx = {
    smSet: new Set(variant.enabled.sms),
    hbm: new Set(variant.enabled.hbmSites),
    mc: new Set(variant.enabled.memoryControllers),
    index: new Map(),
  };

  const gpu = resolve(die.root, "gpu", 1, true, ctx);

  // Node view: template root with GPU slots that all point at the one die tree.
  const tplRoot = template.root;
  const nodeChildren = (tplRoot.children ?? []).map((c) => {
    const isGpu = c.kind === "gpu";
    const child = resolve({ ...c, children: undefined }, joinPath(NODE_PATH, c.id), 1, true, ctx);
    if (isGpu) {
      child.path = `@${c.id}`;
      child.target = "gpu";
      child.sms = gpu.sms;
      ctx.index.set(child.path, child);
    }
    return child;
  });
  // `resolve` registered GPU slots under "gpu" via joinPath; restore the die root.
  ctx.index.set("gpu", gpu);

  const node: ResolvedNode = {
    id: tplRoot.id,
    path: NODE_PATH,
    kind: "node",
    label: tplRoot.label,
    shortLabel: tplRoot.shortLabel,
    zoomable: true,
    enabled: true,
    layout: tplRoot.layout,
    weight: 1,
    unitDoc: tplRoot.unitDoc,
    metrics: [...tplRoot.metrics, ...template.metrics],
    children: nodeChildren,
    parent: null,
    depth: 0,
    sms: { enabled: gpu.sms.enabled * variant.node.gpus, total: gpu.sms.total * variant.node.gpus },
  };
  ctx.index.set(NODE_PATH, node);

  const tree: ResolvedTree = {
    variant,
    die,
    architecture,
    template,
    node,
    gpu,
    links: template.links,
    index: ctx.index,
    enabledSms: gpu.sms.enabled,
    totalSms: gpu.sms.total,
  };
  cache.set(variantId, tree);
  return tree;
}

export function findNode(tree: ResolvedTree, path: string): ResolvedNode | undefined {
  return tree.index.get(path);
}

/** Nearest enabled, zoomable ancestor-or-self (used when switching variants). */
export function nearestEnabled(tree: ResolvedTree, path: string): string {
  let p: string | null = path;
  while (p !== null) {
    const n = tree.index.get(p);
    if (n && n.enabled && n.zoomable) return p;
    p = parentPath(p);
  }
  return NODE_PATH;
}

/** Every zoomable path (for static generation). GPU slots are aliases of "gpu" and excluded. */
export function zoomablePaths(tree: ResolvedTree): string[] {
  const out: string[] = [NODE_PATH];
  const walk = (n: ResolvedNode) => {
    if (n.zoomable) out.push(n.path);
    n.children.forEach(walk);
  };
  walk(tree.gpu);
  return out;
}

/** Ancestors (root → parent) of a path. */
export function ancestorsOf(tree: ResolvedTree, path: string): ResolvedNode[] {
  const out: ResolvedNode[] = [];
  let p = parentPath(path);
  while (p !== null) {
    const n = tree.index.get(p);
    if (n) out.unshift(n);
    p = parentPath(p);
  }
  return out;
}
