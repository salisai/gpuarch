export interface NavItem {
  href: string;
  label: string;
  /** Returns true when this item should be marked as the current section. */
  match: (pathname: string) => boolean;
}

/** Top-level navigation. `variantIds` marks explorer routes (/h100-sxm/…) as "Explore". */
export function getMainNav(defaultVariant: string, variantIds: readonly string[]): NavItem[] {
  const firstSegment = (p: string) => p.split("/")[1] ?? "";
  return [
    { href: `/${defaultVariant}`, label: "Explore", match: (p) => variantIds.includes(firstSegment(p)) },
    { href: "/architectures", label: "Architectures", match: (p) => p.startsWith("/architectures") },
    { href: "/glossary", label: "Glossary", match: (p) => p.startsWith("/glossary") },
    { href: "/compare", label: "Compare", match: (p) => p.startsWith("/compare") },
    { href: "/about", label: "About", match: (p) => p.startsWith("/about") },
  ];
}

/** Pages offered by the command palette (plain data so it can cross the server/client boundary). */
export function getPaletteLinks(variants: readonly { id: string; name: string }[]): { label: string; href: string; keywords?: string[] }[] {
  return [
    { label: "Home", href: "/" },
    { label: "Architectures", href: "/architectures" },
    { label: "Compare variants", href: "/compare", keywords: ["sxm", "pcie", "nvl"] },
    { label: "Glossary", href: "/glossary", keywords: ["terms", "definitions"] },
    { label: "About and methodology", href: "/about", keywords: ["sources", "derived"] },
    { label: "Contribute an architecture", href: "/contribute" },
    ...variants.map((v) => ({ label: `${v.name} spec table`, href: `/${v.id}/specs`, keywords: ["specs", "datasheet"] })),
  ];
}
