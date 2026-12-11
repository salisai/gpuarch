import { ProvenanceBadge } from "@/components/panel/ProvenanceBadge";
import { formatMetric } from "@/lib/format";
import type { SpecSection } from "@/lib/specs";
import { cn } from "@/lib/utils";

/** Spec / comparison table: one value column per variant, provenance on every number. */
/** `vendors` holds one entry per column (default NVIDIA), for "Not published by …" text. */
export function SpecTable({ sections, columns, vendors = [] }: { sections: SpecSection[]; columns: string[]; vendors?: string[] }) {
  return (
    <div className="space-y-10">
      {sections.map((s) => (
        <section key={s.title} aria-labelledby={`sec-${s.title}`} className="space-y-3">
          <h2 id={`sec-${s.title}`} className="text-h3">
            {s.title}
          </h2>
          <div className="overflow-x-auto border-y border-border">
            <table className="w-full min-w-[520px] border-collapse text-small">
              {columns.length > 1 && (
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="label-mono py-2 pr-4 text-[11px] font-medium text-fg-subtle">
                      Metric
                    </th>
                    {columns.map((c) => (
                      <th key={c} scope="col" className="label-mono py-2 pr-4 text-right text-[11px] font-medium text-fg-subtle">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-border">
                {s.rows.map((r) => (
                  <tr key={r.key}>
                    <th scope="row" className="py-2.5 pr-4 text-left font-normal text-fg-muted">
                      {r.label}
                    </th>
                    {r.cells.map((m, i) => (
                      <td key={columns[i] ?? i} className="py-2.5 pr-4 text-right align-top">
                        {m ? (
                          <span className="inline-flex items-center justify-end gap-2">
                            <span className={cn("num font-mono text-[13px]", m.value === null ? "text-fg-subtle" : "text-fg")}>
                              {formatMetric(m.value, m.unit, vendors[i])}
                            </span>
                            <ProvenanceBadge metric={m} vendor={vendors[i]} />
                          </span>
                        ) : (
                          <span className="text-fg-subtle">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
