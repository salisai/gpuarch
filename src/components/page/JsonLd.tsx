/** Structured data for search engines (schema.org). */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // JSON.stringify output is safe inside <script type="application/ld+json"> once "<" is escaped.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
