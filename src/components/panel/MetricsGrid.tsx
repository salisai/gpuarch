"use client";

import { MetricValue } from "@/components/panel/MetricValue";
import { ProvenanceBadge } from "@/components/panel/ProvenanceBadge";
import type { MetricGroup } from "@/lib/metrics";

export function MetricsGrid({ groups, vendor }: { groups: MetricGroup[]; vendor?: string }) {
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <h3 className="label-mono mb-2 text-[11px] text-fg-subtle">{g.title}</h3>
          <dl className="divide-y divide-border border-y border-border">
            {g.metrics.map((m) => (
              <div key={m.key} className="grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-0.5 py-2">
                <dt className="text-small text-fg-muted">{m.label}</dt>
                <dd className="flex items-center justify-end gap-2">
                  <MetricValue value={m.value} unit={m.unit} vendor={vendor} className="text-metric-sm text-fg" />
                  <ProvenanceBadge metric={m} vendor={vendor} />
                </dd>
                {m.note && <dd className="col-span-2 text-xs leading-snug text-fg-subtle">{m.note}</dd>}
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
