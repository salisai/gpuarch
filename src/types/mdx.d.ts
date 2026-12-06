declare module "*.mdx" {
  import type { MDXContent } from "mdx/types";

  export const summary: string;
  export const sources: string[];
  export const title: string | undefined;
  const MDXComponent: MDXContent;
  export default MDXComponent;
}
