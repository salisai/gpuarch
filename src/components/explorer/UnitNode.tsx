"use client";

import { memo, type KeyboardEvent, type MouseEvent } from "react";

import { REPEAT_BAND, labelFor } from "@/components/explorer/labels";
import type { ResolvedNode } from "@/lib/build-tree";
import type { Rect } from "@/lib/layout";
import type { Role } from "@/lib/render-window";
import { activeStroke, disabledStyle, focusRing, isContainerKind, styleFor } from "@/lib/unit-style";

export interface UnitNodeProps {
  node: ResolvedNode;
  rect: Rect;
  role: Role;
  /** Quantized camera scale. */
  scale: number;
  selected: boolean;
  interactive: boolean;
  thumbnail: boolean;
  ariaLabel: string;
  onActivate?: (node: ResolvedNode) => void;
  onFocusUnit?: (node: ResolvedNode) => void;
}

/** Label shown on the canvas: fused-off units say so. */
export function displayLabel(node: ResolvedNode): { label: string; short?: string } {
  if (node.enabled) return { label: node.label, short: node.shortLabel };
  if (node.kind === "hbm" || node.kind === "memory-controller") return { label: `${node.label} · inactive`, short: "Inactive" };
  return { label: `${node.label} · Fused off`, short: "Fused off" };
}

function RepeatCells({ node, rect, scale, fill, stroke }: { node: ResolvedNode; rect: Rect; scale: number; fill: string; stroke: string }) {
  const n = node.repeat ?? 0;
  if (n < 2) return null;
  const cols = node.repeatCols ?? Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const pad = Math.min(rect.w, rect.h) * 0.08;
  // The top band is reserved for the label.
  const band = rect.h * REPEAT_BAND;
  const inner = { x: rect.x + pad, y: rect.y + band, w: rect.w - 2 * pad, h: rect.h - band - pad };
  const gap = Math.min(inner.w / cols, inner.h / rows) * 0.18;
  const cw = (inner.w - gap * (cols - 1)) / cols;
  const ch = (inner.h - gap * (rows - 1)) / rows;
  if (Math.min(cw, ch) * scale < 3) return null;
  const cells = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    cells.push(
      <rect
        key={i}
        x={inner.x + c * (cw + gap)}
        y={inner.y + r * (ch + gap)}
        width={cw}
        height={ch}
        fill={fill}
        stroke={stroke}
        strokeOpacity={0.55}
        vectorEffect="non-scaling-stroke"
      />,
    );
  }
  return <g aria-hidden>{cells}</g>;
}

function UnitNodeImpl({ node, rect, role, scale, selected, interactive, thumbnail, ariaLabel, onActivate, onFocusUnit }: UnitNodeProps) {
  const style = styleFor(node.kind);
  const enabled = node.enabled;
  const container = isContainerKind(node.kind);
  const fill = enabled ? style.fill : disabledStyle.fill;
  const stroke = selected || role === "focus" ? activeStroke : enabled ? style.stroke : disabledStyle.stroke;
  const strokeWidth = selected || role === "focus" ? 1.5 : 1;
  const simplified = role === "grandchild" || role === "sibling-child";
  const showLabel = (!simplified && role !== "frame") || (role === "frame" && container);
  const { label, short } = displayLabel(node);
  const lbl = showLabel ? labelFor(node, rect, scale, label, short) : null;
  const ring = 3 / scale;

  const handleClick = (e: MouseEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    onActivate?.(node);
  };
  const handleKey = (e: KeyboardEvent) => {
    if (!interactive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      onActivate?.(node);
    }
  };

  return (
    <g
      className="unit"
      data-path={node.path}
      data-kind={node.kind}
      data-role={role}
      data-enabled={enabled}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? ariaLabel : undefined}
      aria-disabled={interactive && !enabled ? true : undefined}
      aria-pressed={interactive && selected ? true : undefined}
      onClick={handleClick}
      onKeyDown={handleKey}
      onFocus={interactive ? () => onFocusUnit?.(node) : undefined}
      style={{ ["--unit-hover" as string]: style.hoverStroke, cursor: interactive ? "pointer" : undefined }}
      pointerEvents={interactive ? undefined : "none"}
    >
      {interactive && (
        <rect
          className="unit-focus-ring"
          x={rect.x - ring}
          y={rect.y - ring}
          width={rect.w + 2 * ring}
          height={rect.h + 2 * ring}
          fill="none"
          stroke={focusRing}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <rect
        className="unit-shape"
        x={rect.x}
        y={rect.y}
        width={rect.w}
        height={rect.h}
        fill={role === "frame" ? "none" : fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeOpacity={simplified ? 0.7 : 1}
        vectorEffect="non-scaling-stroke"
      />
      {role !== "frame" && (
        <rect
          className="unit-hatch"
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={rect.h}
          fill="url(#hatch)"
          opacity={enabled ? 0 : 1}
          pointerEvents="none"
        />
      )}
      {thumbnail && (
        <use href="#die-thumb" x={rect.x} y={rect.y} width={rect.w} height={rect.h} pointerEvents="none" />
      )}
      {enabled && !simplified && !thumbnail && <RepeatCells node={node} rect={rect} scale={scale} fill={fill} stroke={style.stroke} />}
      {lbl && (
        <text
          x={lbl.x}
          y={lbl.y}
          fontSize={lbl.size}
          textAnchor={lbl.anchor}
          className="unit-label"
          fill={enabled ? (container ? "var(--fg-muted)" : "var(--fg)") : disabledStyle.text}
          fontWeight={selected || role === "focus" ? 600 : 500}
          pointerEvents="none"
        >
          {lbl.text}
        </text>
      )}
      {!lbl && interactive && <title>{label}</title>}
    </g>
  );
}

export const UnitNode = memo(UnitNodeImpl);
