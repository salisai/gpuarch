import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="space-y-3 border-b border-border pb-8">
      {eyebrow && <p className="label-mono text-accent-text">{eyebrow}</p>}
      <h1 className="text-h1 text-balance">{title}</h1>
      {lead && <p className="max-w-2xl text-body text-fg-muted">{lead}</p>}
      {children}
    </header>
  );
}

/** Standard content column for document pages. */
export function PageBody({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <main className={wide ? "mx-auto w-full max-w-6xl px-4 py-12 sm:px-6" : "mx-auto w-full max-w-3xl px-4 py-12 sm:px-6"}>{children}</main>;
}
