"use client";

import { LayoutGroup } from "motion/react";
import { useSelectedLayoutSegments } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { crumbLabel } from "@/lib/describe";
import { Explorer } from "@/components/explorer/Explorer";
import { DetailPanel } from "@/components/panel/DetailPanel";
import { DetailSheet, SHEET_SNAPS } from "@/components/panel/DetailSheet";
import { PanelContent, panelTarget, type UnitDocView } from "@/components/panel/PanelContent";
import { getVariant } from "@/data/registry";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";

interface ExplorerRootProps {
  /** Rendered unit docs: { [architecture]: { [docKey]: doc } }. */
  docs: Record<string, Record<string, UnitDocView>>;
  children: ReactNode;
}

/**
 * Mounts ONE explorer for every variant and level, so switching variants animates units
 * and numbers instead of remounting. Non-explorer routes under [variant] (specs) pass through.
 */
export function ExplorerRoot({ docs, children }: ExplorerRootProps) {
  const segments = useSelectedLayoutSegments();
  const [variantSeg, rest] = segments;
  const variant = variantSeg ? getVariant(variantSeg) : undefined;
  const isDesktop = useMediaQuery(DESKTOP_QUERY, true);
  const [vh, setVh] = useState(0);

  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!variant || variant.status !== "live" || rest === "specs") return <>{children}</>;
  const routePath = rest ?? "";

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-[480px] flex-col">
      <Explorer
        variantId={variant.id}
        routePath={routePath}
        bottomInset={isDesktop ? 0 : Math.round(vh * SHEET_SNAPS[0])}
        renderPanel={(api) => {
          // Separate layout namespaces: the side panel's and the sheet's titles must not morph into each other.
          const content = (
            <LayoutGroup id={isDesktop ? "panel" : "sheet"}>
              <PanelContent {...api} docs={docs[api.tree.architecture.id] ?? {}} />
            </LayoutGroup>
          );
          if (isDesktop) return <DetailPanel>{content}</DetailPanel>;
          const target = panelTarget(api.tree, api.focusPath, api.unit);
          return <DetailSheet title={crumbLabel(api.tree, target)}>{content}</DetailSheet>;
        }}
      />
      {children}
    </div>
  );
}
