/**
 * What each unit kind *does* for the metric engine, independent of vendor naming.
 * NVIDIA: GPC → TPC → SM (Rubin: die → GPC → SM). AMD CDNA 3: IOD → XCD → CU.
 */
import type { UnitKind } from "@/data/schema";

/** The compute block every per-unit number is divided by (NVIDIA SM, AMD CU). */
const BLOCKS: ReadonlySet<UnitKind> = new Set<UnitKind>(["sm", "cu"]);
/** Containers of compute blocks: enabled when any block inside them is. */
const GROUPS: ReadonlySet<UnitKind> = new Set<UnitKind>(["gpc", "tpc", "iod", "xcd", "die"]);
/** Matrix engines (NVIDIA Tensor Core, AMD Matrix Core). */
const MATRIX: ReadonlySet<UnitKind> = new Set<UnitKind>(["tensor-core", "matrix-core"]);

export const isBlock = (k: UnitKind): boolean => BLOCKS.has(k);
export const isGroup = (k: UnitKind): boolean => GROUPS.has(k);
export const isMatrix = (k: UnitKind): boolean => MATRIX.has(k);
/** Units that only exist while a variant enables them (memory sites, interfaces). */
export const isInactiveKind = (k: UnitKind): boolean => k === "hbm" || k === "memory-controller";
