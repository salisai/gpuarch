import type { MDXContent } from "mdx/types";

/** Shape of a glossary MDX module. `explore.path` is a tree path ("" = node view). */
export interface GlossaryModule {
  title: string;
  summary: string;
  explore: { path: string; unit: string | null };
  related: string[];
  sources: string[];
  default: MDXContent;
}
