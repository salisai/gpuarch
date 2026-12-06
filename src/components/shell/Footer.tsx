import Link from "next/link";

import { repoLinks, siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface-1">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-small text-fg-muted sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xl space-y-2">
          <p className="font-mono text-xs tracking-[0.08em] text-fg">{siteConfig.wordmark}</p>
          <p>{siteConfig.disclaimer}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="hover:text-fg" href="/about">
            About
          </Link>
          <Link className="hover:text-fg" href="/contribute">
            Contribute
          </Link>
          <a className="hover:text-fg" href={siteConfig.repo.url} target="_blank" rel="noreferrer">
            Source on GitHub
          </a>
          <a className="hover:text-fg" href={repoLinks.license} target="_blank" rel="noreferrer">
            {siteConfig.license} License
          </a>
        </nav>
      </div>
    </footer>
  );
}
