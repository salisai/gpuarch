/**
 * UnitKind → semantic color tokens (DESIGN_SYSTEM §2.2). Only `var(--…)` strings live here;
 * the actual colors are defined once, in src/styles/theme.css.
 */
import type { UnitKind } from "@/data/schema";

export interface UnitStyle {
  fill: string;
  stroke: string;
  /** Hover stroke (containers use the accent-tinted container hover). */
  hoverStroke: string;
  /** Legend group the kind belongs to. */
  group: "container" | "compute" | "memory" | "control" | "interconnect";
}

const container: UnitStyle = {
  fill: "var(--unit-container-fill)",
  stroke: "var(--unit-container-stroke)",
  hoverStroke: "var(--unit-container-hover-stroke)",
  group: "container",
};
const control: UnitStyle = {
  fill: "var(--unit-control-fill)",
  stroke: "var(--unit-control-stroke)",
  hoverStroke: "var(--unit-container-hover-stroke)",
  group: "control",
};
const leaf = (token: string, group: UnitStyle["group"], hover: string): UnitStyle => ({
  fill: `var(--unit-${token}-fill)`,
  stroke: `var(--unit-${token}-stroke)`,
  hoverStroke: hover,
  group,
});

const ACCENT = "var(--hue-accent)";
const DATA = "var(--hue-data)";

export const unitStyles: Record<UnitKind, UnitStyle> = {
  node: container,
  gpu: container,
  gpc: container,
  tpc: container,
  sm: container,
  smsp: container,
  "tensor-core": leaf("tensor", "compute", ACCENT),
  "fp32-core": leaf("fp32", "compute", ACCENT),
  "fp64-core": leaf("fp64", "compute", ACCENT),
  "int32-core": leaf("int32", "compute", ACCENT),
  scheduler: control,
  dispatch: control,
  tma: control,
  sfu: control,
  ldst: control,
  texture: control,
  gigathread: control,
  media: control,
  pcie: control,
  hbm: leaf("memory", "memory", DATA),
  "memory-controller": leaf("memory", "memory", DATA),
  l2: leaf("cache", "memory", DATA),
  "l1-smem": leaf("cache", "memory", DATA),
  "register-file": leaf("register", "memory", DATA),
  icache: leaf("icache", "memory", DATA),
  nvlink: leaf("link", "interconnect", DATA),
  link: leaf("link", "interconnect", DATA),
  nvswitch: leaf("switch", "interconnect", DATA),
  // AMD CDNA 3: same tokens, by role.
  iod: container,
  xcd: container,
  cu: container,
  simd: leaf("fp32", "compute", ACCENT),
  "matrix-core": leaf("tensor", "compute", ACCENT),
  lds: leaf("cache", "memory", DATA),
  l1: leaf("cache", "memory", DATA),
  "infinity-cache": leaf("cache", "memory", DATA),
  "infinity-fabric": leaf("link", "interconnect", DATA),
  ace: control,
  "scalar-unit": control,
  // Multi-die packages and host CPUs.
  die: container,
  cpu: control,
  // Graphics fixed function.
  "rt-core": leaf("fp64", "compute", ACCENT),
  raster: control,
  rop: control,
  polymorph: control,
};

export const disabledStyle = {
  fill: "var(--unit-disabled-fill)",
  stroke: "var(--unit-disabled-stroke)",
  hatch: "var(--unit-disabled-hatch)",
  text: "var(--unit-disabled-text)",
} as const;

export const activeStroke = "var(--unit-container-active-stroke)";
export const focusRing = "var(--focus-ring)";

export function styleFor(kind: UnitKind): UnitStyle {
  return unitStyles[kind];
}

export const isContainerKind = (kind: UnitKind): boolean => unitStyles[kind].group === "container";

/** Legend rows (DESIGN_SYSTEM §2.2). */
export const legendItems: { group: string; items: { label: string; kind?: UnitKind; disabled?: boolean }[] }[] = [
  {
    group: "Compute",
    items: [
      { label: "Tensor", kind: "tensor-core" },
      { label: "FP32", kind: "fp32-core" },
      { label: "FP64", kind: "fp64-core" },
      { label: "INT32", kind: "int32-core" },
    ],
  },
  {
    group: "Memory",
    items: [
      { label: "HBM", kind: "hbm" },
      { label: "Cache", kind: "l2" },
      { label: "Registers", kind: "register-file" },
      { label: "I-cache", kind: "icache" },
    ],
  },
  {
    group: "Other",
    items: [
      { label: "Control", kind: "scheduler" },
      { label: "Interconnect", kind: "nvlink" },
      { label: "Fused off", disabled: true },
    ],
  },
];
