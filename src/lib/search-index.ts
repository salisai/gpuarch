/**
 * Command-palette index: every zoomable unit, every leaf unit at the GPU and node level,
 * and one representative of each unit kind inside the SM (Tensor Core, register file, …).
 */
import { crumbLabel, describeUnit, kindName } from "@/lib/describe";
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import { isGroup } from "@/lib/roles";
import { NODE_PATH, explorerHref } from "@/lib/paths";

export interface SearchItem {
  id: string;
  label: string;
  hint: string;
  keywords: string[];
  href: string;
  group: "Levels" | "Units" | "Pages";
  /** Shown when the query is empty. */
  suggested?: boolean;
}

const unitId = (n: ResolvedNode) => (n.path.startsWith("@") ? n.path.slice(1) : n.id);

export function buildSearchIndex(tree: ResolvedTree): SearchItem[] {
  const v = tree.variant.id;
  const out: SearchItem[] = [];
  const seenKinds = new Set<string>();

  const visit = (n: ResolvedNode, depthFromGpu: number) => {
    const parent = n.parent ?? NODE_PATH;
    if (n.zoomable) {
      const target = n.target ?? n.path;
      if (n.target && out.some((i) => i.id === `level:${target}`)) {
        /* every GPU slot leads to the same die */
      } else {
        out.push({
          id: `level:${target}`,
          label: n.target ? "GPU" : crumbLabel(tree, n),
          hint: n.enabled ? kindName(n.kind, tree.architecture.terms) : `${kindName(n.kind, tree.architecture.terms)} · fused off`,
          keywords: [kindName(n.kind, tree.architecture.terms), n.kind, describeUnit(n, tree.architecture.terms)],
          href: explorerHref(v, target),
          group: "Levels",
          suggested: n.kind === "gpu" || (n.parent === "gpu" && isGroup(n.kind) && n.id.endsWith("-0")) || n.path === NODE_PATH,
        });
      }
    } else {
      // Leaves near the top are listed individually; repeated SM/SMSP internals once per kind.
      const deep = depthFromGpu >= 4;
      const key = deep ? n.kind : n.path;
      if (!seenKinds.has(key) && n.enabled) {
        seenKinds.add(key);
        out.push({
          id: `unit:${n.path}`,
          label: deep ? kindName(n.kind, tree.architecture.terms) : n.label,
          hint: deep ? `in ${crumbLabel(tree, tree.index.get(parent) ?? tree.node)}` : kindName(n.kind, tree.architecture.terms),
          keywords: [kindName(n.kind, tree.architecture.terms), n.kind, n.label],
          href: explorerHref(v, parent, { unit: unitId(n) }),
          group: "Units",
          suggested: ["tensor-core", "matrix-core", "l2", "infinity-cache", "hbm", "l1-smem", "lds", "tma", "register-file"].includes(n.kind) && (deep || n.id.endsWith("-0")),
        });
      }
    }
    for (const c of n.children) visit(c, n.path === NODE_PATH ? 0 : depthFromGpu + 1);
  };
  visit(tree.node, 0);
  visit(tree.gpu, 0);
  return out;
}
