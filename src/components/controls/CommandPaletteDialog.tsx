"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type { PageLink } from "@/components/controls/CommandPalette";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { siteConfig } from "@/config/site";
import { getVariant } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { buildSearchIndex, type SearchItem } from "@/lib/search-index";
import { useExplorer } from "@/store/explorer";

/** The palette dialog itself (cmdk + Radix dialog), loaded on first open. ⌘K / Ctrl+K: jump to any unit ("tensor core", "L2", "GPC 5") or page. */
export default function CommandPaletteDialog({ pages }: { pages: PageLink[] }) {
  const open = useExplorer((s) => s.paletteOpen);
  const setOpen = useExplorer((s) => s.setPaletteOpen);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const seg = pathname.split("/")[1] ?? "";
  const variant = getVariant(seg)?.status === "live" ? seg : siteConfig.defaultVariant;

  const items = useMemo<SearchItem[]>(() => (open ? buildSearchIndex(buildTree(variant)) : []), [open, variant]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    // Inside the explorer, zoom straight away; anything else is a normal route change.
    if (useExplorer.getState().navigator?.(href)) return;
    router.push(href, { scroll: false });
  };

  const showAll = query.trim().length > 0;
  const groups: SearchItem["group"][] = ["Levels", "Units"];
  const variantName = getVariant(variant)?.name ?? variant;

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Jump to a unit" description={`Search every unit of the ${variantName}`}>
      <Command>
        <CommandInput placeholder={`Search ${variantName}: "tensor core", "L2", "GPC 5"…`} value={query} onValueChange={setQuery} />
        <CommandList className="max-h-[min(60vh,420px)]">
          <CommandEmpty>No unit or page matches.</CommandEmpty>
          {groups.map((g) => {
            const list = items.filter((i) => i.group === g && (showAll || i.suggested));
            if (list.length === 0) return null;
            return (
              <CommandGroup key={g} heading={showAll ? g : `Suggested ${g.toLowerCase()}`}>
                {list.map((i) => (
                  <CommandItem key={i.id} value={`${i.label} ${i.hint} ${i.id}`} keywords={i.keywords} onSelect={() => go(i.href)}>
                    <span className="font-mono text-xs">{i.label}</span>
                    <span className="ml-auto truncate text-xs text-fg-subtle">{i.hint}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            );
          })}
          <CommandGroup heading="Pages">
            {pages.map((p) => (
              <CommandItem key={p.href} value={`page ${p.label}`} keywords={p.keywords} onSelect={() => go(p.href)}>
                {p.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
