import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { glossary } from "@/data/glossary";
import { architectures, liveVariants } from "@/data/registry";
import { buildTree, zoomablePaths } from "@/lib/build-tree";
import { explorerHref } from "@/lib/paths";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (p: string) => `${siteConfig.url}${p}`;
  const pages = ["/", "/architectures", "/compare", "/glossary", "/about", "/contribute"].map((p) => ({ url: url(p), priority: p === "/" ? 1 : 0.7 }));
  const archs = architectures.map((a) => ({ url: url(`/architectures/${a.id}`), priority: 0.7 }));
  const terms = glossary.map((g) => ({ url: url(`/glossary/${g.slug}`), priority: 0.6 }));
  const explorer = liveVariants.flatMap((v) => [
    { url: url(`/${v.id}/specs`), priority: 0.7 },
    ...zoomablePaths(buildTree(v.id)).map((p) => ({ url: url(explorerHref(v.id, p)), priority: p.split("/").length <= 2 ? 0.8 : 0.4 })),
  ]);
  return [...pages, ...archs, ...terms, ...explorer];
}
