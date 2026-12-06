import Link from "next/link";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export default function NotFound() {
  return (
    <main className="bg-dot-grid flex flex-1 items-center justify-center px-4 py-24">
      <div className="max-w-md space-y-4 text-center">
        <p className="label-mono text-accent-text">404 · unit not found</p>
        <h1 className="text-h1">This part of the chip doesn&apos;t exist</h1>
        <p className="text-body text-fg-muted">The address may be mistyped, or the unit may not be part of this GPU.</p>
        <div className="flex justify-center gap-2 pt-2">
          <Button asChild variant="primary">
            <Link href={`/${siteConfig.defaultVariant}`}>Open the explorer</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
