import type { ReactNode } from "react";

import { ExplorerRoot } from "@/components/explorer/ExplorerRoot";
import { renderUnitDocs } from "@/data/unit-docs";

/**
 * Persistent explorer for every /[variant]/… route. It sits above [variant] so that
 * switching variants keeps the canvas mounted (units crossfade, numbers count).
 */
export default function ExplorerGroupLayout({ children }: { children: ReactNode }) {
  return <ExplorerRoot docs={renderUnitDocs()}>{children}</ExplorerRoot>;
}
