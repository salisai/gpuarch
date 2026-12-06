import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";

import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { Button } from "@/components/ui/button";
import { repoLinks } from "@/config/site";

export const metadata: Metadata = {
  title: "Contribute an architecture",
  description: "Add a GPU to GPU Atlas with data files only: a die topology, product variants with cited numbers, and short unit descriptions.",
  alternates: { canonical: "/contribute" },
};

const STEPS = [
  ["Copy the template", "Copy src/data/architectures/_template/ to src/data/architectures/<family>/."],
  ["Describe the die", "Fill die-<chip>.ts with the full physical topology (GPCs, SMs, memory sites, links) and a hand-tuned layout that resembles the vendor's block diagram."],
  ["Add the products", "One file per product in variants/: which units are enabled, and the datasheet totals per GPU. Every number needs a source; anything unpublished is stored as null."],
  ["Write the unit text", "Add a short MDX file per unit kind in units/ (summary, why it matters, sources), or reuse existing kinds."],
  ["Register it", "Add the variants to src/data/registry.ts and the docs to their index files."],
  ["Validate", "pnpm test checks schemas, ids, enabled-unit counts, sources on every number, and that per-unit metrics sum to the datasheet totals."],
] as const;

export default function ContributePage() {
  return (
    <PageBody>
      <PageHeader
        eyebrow="Contribute"
        title="Add an architecture"
        lead="GPU Atlas is built so that a new GPU needs data, not code. If you know a chip well and can cite its numbers, you can add it."
      >
        <div className="flex flex-wrap gap-2 pt-2">
          <Button asChild variant="primary">
            <a href={repoLinks.newIssue("add-architecture.yml")} target="_blank" rel="noreferrer">
              Propose an architecture <ArrowUpRight className="size-4" strokeWidth={1.5} />
            </a>
          </Button>
          <Button asChild variant="secondary">
            <a href={repoLinks.contributing} target="_blank" rel="noreferrer">
              Read CONTRIBUTING.md
            </a>
          </Button>
        </div>
      </PageHeader>
      <ol className="mt-10 divide-y divide-border border-y border-border">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="grid gap-2 py-5 sm:grid-cols-[48px_1fr]">
            <span className="font-mono text-small text-fg-subtle">{String(i + 1).padStart(2, "0")}</span>
            <div className="space-y-1">
              <h2 className="text-h3">{title}</h2>
              <p className="text-small text-fg-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="mt-10 space-y-2 text-small text-fg-muted">
        <h2 className="text-h3 text-fg">When code changes are needed</h2>
        <p>
          Only a genuinely new kind of unit touches code: add it to the UnitKind enum in src/data/schema.ts, map it to color tokens in
          src/lib/unit-style.ts (and theme.css if it needs a new token), and give it a kind name for the panel.
        </p>
        <p>
          Spotted a wrong number?{" "}
          <a className="text-data-text underline" href={repoLinks.newIssue("data-correction.yml")} target="_blank" rel="noreferrer">
            Open a data correction
          </a>{" "}
          with a link to the source.
        </p>
      </section>
    </PageBody>
  );
}
