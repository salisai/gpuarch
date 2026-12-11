/**
 * Glossary registry (DATA_H100 §8). Each architecture contributes MDX terms; slugs are global.
 * Register a new architecture's `glossary/index.ts` here.
 */
import { ampereGlossary } from "@/data/architectures/ampere/glossary";
import { hopperGlossary } from "@/data/architectures/hopper/glossary";
import type { GlossaryModule } from "@/data/glossary-types";

const glossaryByArchitecture: Record<string, Record<string, GlossaryModule>> = {
  hopper: hopperGlossary,
  ampere: ampereGlossary,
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
