import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("keeps typography utilities next to text colors", () => {
    expect(cn("text-metric", "text-fg")).toBe("text-metric text-fg");
    expect(cn("text-small text-fg-muted", "text-body")).toBe("text-fg-muted text-body");
  });
});
