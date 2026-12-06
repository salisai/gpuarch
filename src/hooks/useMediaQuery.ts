"use client";

import { useSyncExternalStore } from "react";

/** `matchMedia` as a hook. `serverValue` is used for SSR and the first client render. */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** Desktop layout (side panel, minimap) from the `lg` breakpoint (DESIGN_SYSTEM §4). */
export const DESKTOP_QUERY = "(min-width: 1024px)";
