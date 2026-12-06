"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { siteConfig } from "@/config/site";
import { getVariant } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { buildSearchIndex, type SearchItem } from "@/lib/search-index";
import { useExplorer } from "@/store/explorer";

export interface PageLink {
  label: string;
  href: string;
  keywords?: string[];
}

/** ⌘K / Ctrl+K: jump to any unit ("tensor core", "L2", "GPC 5") or page. */
export function CommandPalette({ pages }: { pages: PageLink[] }) {
  const open = useExplorer((s) => s.paletteOpen);
  const setOpen = useExplorer((s) => s.setPaletteOpen);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const seg = pathname.split("/")[1] ?? "";
  const variant = getVariant(seg)?.status === "live" ? seg : siteConfig.defaultVariant;

  const items = useMemo<SearchItem[]>(() => (open ? buildSearchIndex(buildTree(variant)) : []), [open, variant]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useExplorer.getState().paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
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

/** Top-bar button that opens the palette and advertises the shortcut. */
export function CommandButton() {
  const setOpen = useExplorer((s) => s.setPaletteOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Search units (Ctrl+K)"
      className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-border bg-surface-1 px-2.5 text-xs text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
    >
      <Search className="size-3.5" strokeWidth={1.5} aria-hidden />
      <span className="hidden md:inline">Search units</span>
      <kbd className="hidden rounded-xs border border-border px-1 font-mono text-[10px] md:inline">Ctrl K</kbd>
    </button>
  );
}
