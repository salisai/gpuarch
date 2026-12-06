import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { repoLinks } from "@/config/site";
import { architectures, plannedArchitectures, variantsOf } from "@/data/registry";

/** Live architectures, then "Contribute this" cards for the planned ones. */
export function ArchGallery() {
  return (
    <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {architectures.map((a) => {
        const vs = variantsOf(a.id).filter((v) => v.status === "live");
        return (
          <li key={a.id} className="flex flex-col gap-4 bg-surface-1 p-5">
            <div className="flex items-center justify-between">
              <p className="label-mono text-[11px] text-fg-subtle">
                {a.vendor} · {a.year}
              </p>
              <span className="label-mono inline-flex items-center gap-1.5 text-[11px] text-accent-text">
                <span aria-hidden className="size-1.5 rounded-full bg-accent" /> Live
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="text-h2">{a.name}</h3>
              <p className="text-small text-fg-muted">{vs.map((v) => v.name).join(" · ")}</p>
            </div>
            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-small">
              <Link href={`/architectures/${a.id}`} className="inline-flex items-center gap-1 text-fg hover:underline">
                Overview <ArrowRight className="size-3.5" strokeWidth={1.5} aria-hidden />
              </Link>
              {vs[0] && (
                <Link href={`/${vs[0].id}`} className="inline-flex items-center gap-1 text-accent-text hover:underline">
                  Explore <ArrowRight className="size-3.5" strokeWidth={1.5} aria-hidden />
                </Link>
              )}
            </div>
          </li>
        );
      })}
      {plannedArchitectures.map((a) => (
        <li key={a.id} className="flex flex-col gap-4 bg-surface-1 p-5">
          <p className="label-mono text-[11px] text-fg-subtle">
            {a.vendor} · {a.year}
          </p>
          <div className="space-y-1">
            <h3 className="text-h2 text-fg-muted">{a.name}</h3>
            <p className="text-small text-fg-subtle">{a.product}</p>
          </div>
          <a
            href={repoLinks.newIssue("add-architecture.yml", `Add ${a.product} (${a.name})`)}
            target="_blank"
            rel="noreferrer"
            className="mt-auto inline-flex items-center gap-1 text-small text-data-text hover:underline"
          >
            Contribute this <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
