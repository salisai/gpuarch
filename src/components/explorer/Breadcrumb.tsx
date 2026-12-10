"use client";

import { motion } from "motion/react";
import Link from "next/link";

import { crumbLabel } from "@/lib/describe";
import { motionTokens } from "@/config/motion";
import type { ResolvedTree } from "@/lib/build-tree";
import { explorerHref, pathChain } from "@/lib/paths";
import { cn } from "@/lib/utils";

interface BreadcrumbProps {
  tree: ResolvedTree;
  focusPath: string;
  query: { precision?: string | null; sparsity?: string | null };
  className?: string;
  /** Zoom to a level without waiting for the router (plain left clicks only). */
  onNavigate?: (path: string) => void;
}

/** `H100 SXM5 / GPU / GPC 3 / TPC 4 / SM 1`: each crumb zooms out to its level. */
export function Breadcrumb({ tree, focusPath, query, className, onNavigate }: BreadcrumbProps) {
  const chain = pathChain(focusPath)
    .map((p) => tree.index.get(p))
    .filter((n) => n !== undefined);
  return (
    <nav aria-label="Breadcrumb" className={cn("pointer-events-auto min-w-0", className)}>
      <ol className="flex min-w-0 items-center gap-1 overflow-x-auto font-mono text-xs whitespace-nowrap [scrollbar-width:none]">
        {/* New crumbs slide in; removed ones leave at once. No `layout`/`popLayout`: those make Motion
            measure the page on every navigation, forcing a full SVG layout mid-zoom. */}
        {chain.map((n, i) => {
          const last = i === chain.length - 1;
          return (
            <motion.li
              key={n.path}
              initial={i === 0 ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={motionTokens.fade}
              className="flex items-center gap-1"
            >
              {i > 0 && (
                <span aria-hidden className="text-fg-subtle">
                  /
                </span>
              )}
              {last ? (
                <span aria-current="page" className="rounded-sm px-1.5 py-1 text-fg">
                  {crumbLabel(tree, n)}
                </span>
              ) : (
                <Link
                  href={explorerHref(tree.variant.id, n.path, query)}
                  scroll={false}
                  onClick={(e) => {
                    if (!onNavigate || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
                      return;
                    e.preventDefault();
                    onNavigate(n.path);
                  }}
                  className="rounded-sm px-1.5 py-1 text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
                >
                  {crumbLabel(tree, n)}
                </Link>
              )}
            </motion.li>
          );
        })}
      </ol>
    </nav>
  );
}
