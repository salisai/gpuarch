/**
 * Deterministic, illustrative enabled-unit maps, shared by every architecture.
 * Disabled units are always whole TPCs. The real fused-off SMs vary chip to chip.
 */

export interface DisabledTpcs {
  /** gpc index → TPC indices that are fused off */
  [gpc: number]: number[];
}

export function enabledSms(disabled: DisabledTpcs, gpcs = 8, tpcsPerGpc = 9, smsPerTpc = 2): string[] {
  const out: string[] = [];
  for (let g = 0; g < gpcs; g++) {
    const off = new Set(disabled[g] ?? []);
    for (let t = 0; t < tpcsPerGpc; t++) {
      if (off.has(t)) continue;
      for (let s = 0; s < smsPerTpc; s++) out.push(`gpc-${g}/tpc-${t}/sm-${s}`);
    }
  }
  return out;
}

export const range = (prefix: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${prefix}-${i}`);
