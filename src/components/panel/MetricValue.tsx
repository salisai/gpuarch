"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { motionTokens } from "@/config/motion";
import type { Metric } from "@/data/schema";
import { formatNumber, formatValue, notPublished } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Parse a formatted number ("1,979") back to a float. */
const parse = (s: string) => Number(s.replace(/,/g, ""));

/**
 * A metric value that counts to its new value when the variant or precision changes
 * (motionTokens.number). Null values read "Not published by <vendor>".
 */
export function MetricValue({ value, unit, vendor, className, unitClassName }: { value: Metric["value"]; unit: Metric["unit"]; vendor?: string; className?: string; unitClassName?: string }) {
  const reduced = useReducedMotion() ?? false;
  const [shown, setShown] = useState<number | null>(value);
  const last = useRef<number | null>(value);

  useEffect(() => {
    const from = last.current;
    last.current = value;
    if (value === null || from === null || from === value || reduced) {
      setShown(value);
      return;
    }
    const controls = animate(from, value, { ...motionTokens.number, onUpdate: setShown, onComplete: () => setShown(value) });
    return () => controls.stop();
  }, [value, reduced]);

  if (value === null) return <span className={cn("text-fg-subtle", className)}>{notPublished(vendor)}</span>;

  // Format in the target's scale so the unit never flips mid-animation.
  const target = formatValue(value, unit);
  const factor = parse(target.value) === 0 ? 1 : value / parse(target.value);
  // Whole-number quantities (SM counts, bus width) step through integers while counting.
  const integral = (unit === "count" || unit === "bits") && Number.isInteger(value);
  const current = shown === null ? value : integral ? Math.round(shown) : shown;
  const text = current === value ? target.value : formatNumber(current / factor);
  return (
    <span className={cn("num whitespace-nowrap", className)}>
      {text}
      {target.unit && (
        <span className={cn("text-fg-muted", !target.unit.startsWith("-") && "ml-1", unitClassName)}>{target.unit}</span>
      )}
    </span>
  );
}
