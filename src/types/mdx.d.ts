declare module "*.mdx" {
  import type { MDXContent } from "mdx/types";

  export const title: string;
  export const summary: string;
  export const sources: string[];
  export const explore: { path: string; unit: string | null };
  export const related: string[];
  const MDXComponent: MDXContent;
  export default MDXComponent;
}
