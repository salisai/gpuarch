import type { MDXContent } from "mdx/types";

/** Shape of a unit MDX module: `summary` + `sources` exports and a "why it matters" body. */
export interface UnitDocModule {
  summary: string;
  sources: string[];
  default: MDXContent;
}
