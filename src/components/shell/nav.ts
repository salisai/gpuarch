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
