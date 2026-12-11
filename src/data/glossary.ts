/**
 * Glossary registry (DATA_H100 §8). Each architecture contributes MDX terms; slugs are global.
 * Register a new architecture's `glossary/index.ts` here.
 */
import { ampereGlossary } from "@/data/architectures/ampere/glossary";
import { cdna3Glossary } from "@/data/architectures/cdna3/glossary";
import { hopperGlossary } from "@/data/architectures/hopper/glossary";
import { hopperH200Glossary } from "@/data/architectures/hopper-h200/glossary";
import { rubinGlossary } from "@/data/architectures/rubin/glossary";
import { voltaGlossary } from "@/data/architectures/volta/glossary";
import { blackwellRtxGlossary } from "@/data/architectures/blackwell-rtx/glossary";
import type { GlossaryModule } from "@/data/glossary-types";

const glossaryByArchitecture: Record<string, Record<string, GlossaryModule>> = {
  hopper: hopperGlossary,
  "hopper-h200": hopperH200Glossary,
  ampere: ampereGlossary,
  cdna3: cdna3Glossary,
  rubin: rubinGlossary,
  volta: voltaGlossary,
  "blackwell-rtx": blackwellRtxGlossary,
};

export interface GlossaryEntry extends GlossaryModule {
  slug: string;
  architecture: string;
}

export const glossary: GlossaryEntry[] = Object.entries(glossaryByArchitecture)
  .flatMap(([architecture, terms]) => Object.entries(terms).map(([slug, mod]) => ({ ...mod, slug, architecture })))
  .sort((a, b) => a.title.localeCompare(b.title));

export function getGlossaryEntry(slug: string): GlossaryEntry | undefined {
  return glossary.find((g) => g.slug === slug);
}
