import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/architectures", "/architectures/hopper", "/compare", "/glossary", "/glossary/tensor-core", "/about", "/contribute", "/h100-sxm/specs", "/h100-sxm", "/h100-pcie/gpu", "/h100-sxm/gpu/gpc-6/tpc-0/sm-0/smsp-0", "/architectures/ampere", "/a100-sxm4-80gb", "/a100-sxm4-80gb/gpu", "/a100-sxm4-80gb/gpu/gpc-0/tpc-0/sm-0/smsp-0", "/a100-sxm4-80gb/specs", "/glossary/async-copy", "/architectures/cdna3", "/mi300x", "/mi300x/gpu", "/mi300x/gpu/iod-0/xcd-0", "/mi300x/gpu/iod-0/xcd-0/cu-0", "/mi300x/specs", "/glossary/infinity-cache"];

test.describe("pages", () => {
  for (const path of PAGES) {
    test(`${path}: renders, no horizontal overflow, no serious axe violations (both themes)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const scheme of ["dark", "light"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
        await expect(page.locator("h1, #panel-title").first()).toBeVisible();
        await expect(page.locator("footer")).toContainText("Not affiliated with or endorsed by NVIDIA");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(0);
        await page.waitForTimeout(400); // let entrance animations settle before axe reads colors
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        const serious = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`), scheme).toEqual([]);
      }
      expect(errors).toEqual([]);
    });
  }

  test("unknown routes 404", async ({ page }) => {
    const res = await page.goto("/h100-sxm/gpu/gpc-9");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("doesn");
  });

  test("OG image renders for an explorer page", async ({ request }) => {
    const res = await request.get("/og/h100-sxm/gpu/gpc-3");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  });
});
