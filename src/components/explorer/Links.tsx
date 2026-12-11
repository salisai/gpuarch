"use client";

import { memo } from "react";

import type { NodeLink } from "@/data/schema";
import type { Rect } from "@/lib/layout";

interface Point {
  x: number;
  y: number;
}

/** Attachment points: spread several links along the facing edge so they don't overlap. */
function edgePoints(a: Rect, b: Rect, index: number, count: number): [Point, Point] {
  const acx = a.x + a.w / 2;
  const acy = a.y + a.h / 2;
  const bcx = b.x + b.w / 2;
  const bcy = b.y + b.h / 2;
  const t = count > 1 ? (index + 1) / (count + 1) : 0.5;
  // Different rows → attach top/bottom edges so lines never cross a neighbouring unit.
  const vertical = a.y + a.h <= b.y || b.y + b.h <= a.y;
  if (vertical) {
    const down = bcy > acy;
    return [
      { x: a.x + a.w * (0.2 + 0.6 * t), y: down ? a.y + a.h : a.y },
      { x: Math.min(Math.max(acx, b.x + b.w * 0.05), b.x + b.w * 0.95), y: down ? b.y : b.y + b.h },
    ];
  }
  const right = bcx > acx;
  return [
    { x: right ? a.x + a.w : a.x, y: a.y + a.h * (0.3 + 0.4 * t) },
    { x: right ? b.x : b.x + b.w, y: b.y + b.h * (0.3 + 0.4 * t) },
  ];
}

/**
 * Mesh links (every unit to every other): follow the centre-to-centre line, clipped to each
 * rect's border, so a fully connected fabric reads as clean chords.
 */
function chordPoints(a: Rect, b: Rect): [Point, Point] {
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = bc.x - ac.x;
  const dy = bc.y - ac.y;
  // Fraction of the way from a centre to where the line leaves a rect of half-size (hw, hh).
  const exit = (hw: number, hh: number) => Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  const ta = exit(a.w / 2, a.h / 2);
  const tb = exit(b.w / 2, b.h / 2);
  return [
    { x: ac.x + dx * ta, y: ac.y + dy * ta },
    { x: bc.x - dx * tb, y: bc.y - dy * tb },
  ];
}

interface LinksProps {
  links: readonly NodeLink[];
  rects: Map<string, Rect>;
  /** Resolve a template child id to its tree path (e.g. "gpu-3" → "@gpu-3"). */
  pathOf: (id: string) => string;
  scale: number;
  dimmed: boolean;
}

function LinksImpl({ links, rects, pathOf, scale, dimmed }: LinksProps) {
  // How many links leave each unit, so each gets its own attachment point.
  const fanOut = new Map<string, number>();
  const seen = new Map<string, number>();
  for (const l of links) fanOut.set(l.from, (fanOut.get(l.from) ?? 0) + 1);

  return (
    <g className="links" aria-hidden opacity={dimmed ? 0.35 : 1} pointerEvents="none">
      {links.map((l) => {
        const a = rects.get(pathOf(l.from));
        const b = rects.get(pathOf(l.to));
        if (!a || !b) return null;
        const i = seen.get(l.from) ?? 0;
        seen.set(l.from, i + 1);
        const [p, q] = l.kind === "fabric" || l.route === "chord" ? chordPoints(a, b) : edgePoints(a, b, i, fanOut.get(l.from) ?? 1);
        // NVLink and Infinity Fabric are solid; PCIe is dashed.
        const nv = l.kind !== "pcie";
        const fontSize = 12 / scale;
        return (
          <g key={`${l.from}-${l.to}`}>
            <line
              x1={p.x}
              y1={p.y}
              x2={q.x}
              y2={q.y}
              stroke={nv ? "var(--unit-link-stroke)" : "var(--border-strong)"}
              strokeWidth={nv ? 1.25 * l.weight : 1}
              strokeDasharray={nv ? undefined : "5 4"}
              strokeOpacity={nv ? 0.75 : 1}
              vectorEffect="non-scaling-stroke"
            />
            {l.label && l.label.length * fontSize * 0.68 < Math.hypot(q.x - p.x, q.y - p.y) * 0.9 && (
              <text
                x={(p.x + q.x) / 2}
                y={(p.y + q.y) / 2 - fontSize * 0.6}
                fontSize={fontSize}
                textAnchor="middle"
                className="unit-label"
                fill={nv ? "var(--data-text)" : "var(--fg-muted)"}
              >
                {l.label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export const Links = memo(LinksImpl);
