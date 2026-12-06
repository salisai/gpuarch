"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";

import { motionConfig, motionTokens } from "@/config/motion";
import type { UnitKind } from "@/data/schema";
import { disabledStyle, styleFor } from "@/lib/unit-style";

export interface HeroBlock {
  key: string;
  kind: UnitKind;
  enabled: boolean;
  /** 0 = top-level die blocks (GPC, L2, HBM …), 1 = inside a GPC (TPC). */
  level: number;
  /** Stagger order. */
  order: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Animated die schematic: outline draws in, blocks stagger in, then a slow camera drift. */
export function Hero({ blocks, size, label }: { blocks: HeroBlock[]; size: { w: number; h: number }; label: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const reduced = useReducedMotion() ?? false;
  const animateDrift = inView && !reduced;
  const pad = 24;

  return (
    <svg
      ref={ref}
      viewBox={`${-pad} ${-pad} ${size.w + 2 * pad} ${size.h + 2 * pad}`}
      role="img"
      aria-label={label}
      className="h-auto w-full"
    >
      <defs>
        <pattern id="hero-hatch" patternUnits="userSpaceOnUse" width={10} height={10} patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={10} stroke={disabledStyle.hatch} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </pattern>
      </defs>
      <motion.g
        style={{ transformOrigin: "50% 50%", transformBox: "fill-box" }}
        animate={animateDrift ? { scale: [1, motionConfig.heroDrift.scale] } : { scale: 1 }}
        transition={
          animateDrift
            ? { duration: motionConfig.heroDrift.duration, repeat: Infinity, repeatType: "reverse", ease: motionConfig.heroDrift.ease, delay: motionConfig.heroDrawIn.duration }
            : motionTokens.cameraReduced
        }
      >
        <motion.rect
          x={0}
          y={0}
          width={size.w}
          height={size.h}
          fill="var(--unit-container-fill)"
          stroke="var(--unit-container-active-stroke)"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          initial={reduced ? false : { pathLength: 0, fillOpacity: 0 }}
          animate={{ pathLength: 1, fillOpacity: 1 }}
          transition={{ pathLength: motionConfig.heroDrawIn, fillOpacity: { ...motionTokens.fade, delay: motionConfig.heroDrawIn.duration * 0.6 } }}
        />
        {blocks.map((b) => {
          const s = styleFor(b.kind);
          return (
            <motion.rect
              key={b.key}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              fill={b.enabled ? s.fill : "url(#hero-hatch)"}
              stroke={b.enabled ? s.stroke : disabledStyle.stroke}
              strokeOpacity={b.level === 0 ? 1 : 0.7}
              vectorEffect="non-scaling-stroke"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ ...motionTokens.childrenEnter, delay: motionConfig.heroDrawIn.duration * 0.5 + b.order * motionConfig.heroStagger }}
            />
          );
        })}
      </motion.g>
    </svg>
  );
}
