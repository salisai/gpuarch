"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { isPrecision, isSparsity } from "@/lib/precision";
import { useExplorer } from "@/store/explorer";
import { usePreferences } from "@/store/preferences";

let hydration: Promise<void> | null = null;
/** Rehydrate persisted preferences once per page load. */
export function hydratePreferences(): Promise<void> {
  hydration ??= Promise.resolve(usePreferences.persist.rehydrate()).then(() => undefined);
  return hydration;
}

/**
 * Reads ?unit=, ?p= and ?s= into the stores. Lives in its own Suspense boundary so the
 * explorer itself can be statically rendered. The URL wins over persisted preferences.
 */
export function QuerySync() {
  const params = useSearchParams();
  const unit = params.get("unit");
  const p = params.get("p");
  const s = params.get("s");

  useEffect(() => {
    let cancelled = false;
    useExplorer.getState().setUnit(unit);
    void hydratePreferences().then(() => {
      if (cancelled) return;
      if (isPrecision(p)) usePreferences.getState().setPrecision(p);
      if (isSparsity(s)) usePreferences.getState().setSparsity(s);
      useExplorer.getState().setQuerySynced();
    });
    return () => {
      cancelled = true;
    };
  }, [unit, p, s]);

  return null;
}
