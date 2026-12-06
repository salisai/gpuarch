import { siteConfig } from "@/config/site";

export default function Home() {
  return (
    <main className="bg-dot-grid flex flex-1 items-center justify-center px-6 py-24">
      <div className="max-w-2xl space-y-4 text-center">
        <p className="label-mono text-accent-text">Hopper · H100</p>
        <h1 className="text-display text-fg">{siteConfig.name}</h1>
        <p className="text-body text-fg-muted">{siteConfig.tagline}</p>
      </div>
    </main>
  );
}
