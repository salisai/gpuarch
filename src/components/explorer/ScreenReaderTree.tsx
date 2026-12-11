"use client";

import Link from "next/link";

import { crumbLabel, describeUnit } from "@/lib/describe";
import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import { pathChain } from "@/lib/paths";

interface ScreenReaderTreeProps {
  tree: ResolvedTree;
  focusPath: string;
  href: (path: string, unit?: string | null) => string;
}

/** Visually hidden mirror of the hierarchy around the focus, for screen readers (ARCHITECTURE §5). */
export function ScreenReaderTree({ tree, focusPath, href }: ScreenReaderTreeProps) {
  const focus = tree.index.get(focusPath) ?? tree.node;
  const chain = pathChain(focusPath)
    .map((p) => tree.index.get(p))
    .filter((n): n is ResolvedNode => n !== undefined);
  return (
    <nav aria-label="Hardware hierarchy" className="sr-only">
      <p>You are at: {chain.map((n) => crumbLabel(tree, n)).join(" / ")}</p>
      <ul>
        {focus.children.map((c) => (
          <li key={c.path}>
            <Link href={c.zoomable && c.enabled ? href(c.target ?? c.path) : href(focus.path, c.path.startsWith("@") ? c.path.slice(1) : c.id)} scroll={false}>
              {describeUnit(c, tree.architecture.terms)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
