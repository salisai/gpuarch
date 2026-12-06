import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ExplorerShell } from "@/components/explorer/ExplorerShell";
import { getVariant, liveVariantIds } from "@/data/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return liveVariantIds.map((variant) => ({ variant }));
}

/** One persistent explorer per variant: navigating between levels does not remount it. */
export default async function ExplorerLayout({ children, params }: { children: ReactNode; params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  const v = getVariant(variant);
  if (!v || v.status !== "live") notFound();
  return <ExplorerShell variantId={v.id} panel={children} />;
}
