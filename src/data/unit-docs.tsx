import "server-only";

import type { ReactNode } from "react";

import { ampereUnitDocs } from "@/data/architectures/ampere/units";
import { hopperUnitDocs } from "@/data/architectures/hopper/units";
import { getSource } from "@/data/sources";
import type { UnitDocModule } from "@/data/unit-docs-types";

/** Unit text per architecture. Register a new architecture's `units/index.ts` here. */
const unitDocsByArchitecture: Record<string, Record<string, UnitDocModule>> = {
  hopper: hopperUnitDocs,
  ampere: ampereUnitDocs,
};

export interface UnitDoc {
  summary: string;
  whyItMatters: ReactNode;
  sources: { id: string; title: string; url: string }[];
}

/** Rendered unit docs for every architecture: { [architecture]: { [docKey]: UnitDoc } }. */
export function renderUnitDocs(): Record<string, Record<string, UnitDoc>> {
  const out: Record<string, Record<string, UnitDoc>> = {};
  for (const [arch, docs] of Object.entries(unitDocsByArchitecture)) {
    out[arch] = {};
    for (const [key, mod] of Object.entries(docs)) {
      const Body = mod.default;
      out[arch][key] = {
        summary: mod.summary,
        whyItMatters: <Body />,
        sources: mod.sources.map((id) => {
          const s = getSource(id);
          if (!s) throw new Error(`Unit doc ${arch}/${key} cites unknown source "${id}"`);
          return { id, title: s.title, url: s.url };
        }),
      };
    }
  }
  return out;
}

export function unitDocKeys(architecture: string): string[] {
  return Object.keys(unitDocsByArchitecture[architecture] ?? {});
}
