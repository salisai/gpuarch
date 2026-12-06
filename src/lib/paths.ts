/**
 * Node ↔ URL path helpers.
 *
 * Tree paths:
 *   ""                          node (8-GPU server)            → /h100-sxm
 *   "@gpu-3", "@nvswitch-1"     units of the node view         → selected via ?unit=
 *   "gpu"                       GPU die                        → /h100-sxm/gpu
 *   "gpu/gpc-3/tpc-4/sm-1"      die units                      → /h100-sxm/gpu/gpc-3/tpc-4/sm-1
 */

export const NODE_PATH = "";
export const NODE_CHILD_PREFIX = "@";

export function joinPath(parent: string, id: string): string {
  if (parent === NODE_PATH) return id === "gpu" ? "gpu" : `${NODE_CHILD_PREFIX}${id}`;
  return `${parent}/${id}`;
}

export function parentPath(path: string): string | null {
  if (path === NODE_PATH) return null;
  if (path.startsWith(NODE_CHILD_PREFIX) || path === "gpu") return NODE_PATH;
  const i = path.lastIndexOf("/");
  return i === -1 ? NODE_PATH : path.slice(0, i);
}

/** All ancestors from the root to the path itself, inclusive. */
export function pathChain(path: string): string[] {
  const chain: string[] = [];
  let p: string | null = path;
  while (p !== null) {
    chain.unshift(p);
    p = parentPath(p);
  }
  return chain;
}

export function lastSegment(path: string): string {
  if (path.startsWith(NODE_CHILD_PREFIX)) return path.slice(1);
  const i = path.lastIndexOf("/");
  return i === -1 ? path : path.slice(i + 1);
}

/** URL segments (from `[[...path]]`) → tree path. */
export function segmentsToPath(segments: readonly string[] | undefined): string {
  return (segments ?? []).join("/");
}

export function pathToSegments(path: string): string[] {
  return path === NODE_PATH ? [] : path.split("/");
}

export interface HrefOptions {
  unit?: string | null;
  precision?: string | null;
  sparsity?: string | null;
}

export function explorerHref(variantId: string, path: string, opts: HrefOptions = {}): string {
  const base = path === NODE_PATH ? `/${variantId}` : `/${variantId}/${path}`;
  const q = new URLSearchParams();
  if (opts.unit) q.set("unit", opts.unit);
  if (opts.precision) q.set("p", opts.precision);
  if (opts.sparsity) q.set("s", opts.sparsity);
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Depth in the hierarchy: node 0, gpu 1, gpc 2, tpc 3, sm 4, smsp 5. */
export function pathDepth(path: string): number {
  if (path === NODE_PATH) return 0;
  if (path.startsWith(NODE_CHILD_PREFIX)) return 1;
  return path.split("/").length;
}
