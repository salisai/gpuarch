import { siteConfig } from "@/config/site";

/**
 * Star count, fetched at build time (revalidated daily). Returns null when the API
 * is unreachable or rate-limited, and the UI simply hides the number.
 */
export async function getStarCount(): Promise<number | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${siteConfig.repo.owner}/${siteConfig.repo.name}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "gpu-atlas-build" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    if (json && typeof json === "object" && "stargazers_count" in json) {
      const n = (json as { stargazers_count: unknown }).stargazers_count;
      return typeof n === "number" ? n : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatStars(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n);
}
