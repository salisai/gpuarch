import { expect, test } from "@playwright/test";

import { crumbs, expectPath, isMobile, openExplorer, zoomInto } from "./helpers";

test.describe("explorer", () => {
  test("zooms from the node down to an SMSP and back out with Esc", async ({ page }) => {
    await openExplorer(page, "/h100-sxm");
    await expect(page.locator('svg[role="application"]')).toBeVisible();
    expect(await crumbs(page)).toEqual(["H100 SXM5"]);

    const steps: [string, string, string[]][] = [
      ["@gpu-2", "/h100-sxm/gpu", ["H100 SXM5", "GPU"]],
      ["gpu/gpc-3", "/h100-sxm/gpu/gpc-3", ["H100 SXM5", "GPU", "GPC 3"]],
      ["gpu/gpc-3/tpc-4", "/h100-sxm/gpu/gpc-3/tpc-4", ["H100 SXM5", "GPU", "GPC 3", "TPC 3.4"]],
      ["gpu/gpc-3/tpc-4/sm-1", "/h100-sxm/gpu/gpc-3/tpc-4/sm-1", ["H100 SXM5", "GPU", "GPC 3", "TPC 3.4", "SM 3.4.1"]],
      ["gpu/gpc-3/tpc-4/sm-1/smsp-2", "/h100-sxm/gpu/gpc-3/tpc-4/sm-1/smsp-2", ["H100 SXM5", "GPU", "GPC 3", "TPC 3.4", "SM 3.4.1", "SMSP 2"]],
    ];
    for (const [unit, path, trail] of steps) {
      await zoomInto(page, unit);
      await expectPath(page, path);
      await expect.poll(() => crumbs(page)).toEqual(trail);
    }

    // The panel describes the SMSP, with a provenance badge on its numbers.
    await expect(page.locator("#panel-title")).toHaveText("SMSP 2");

    for (const [, path, trail] of [...steps].reverse().slice(1)) {
      await page.keyboard.press("Escape");
      await expectPath(page, path);
      await expect.poll(() => crumbs(page)).toEqual(trail);
    }
    await page.keyboard.press("Escape");
    await expectPath(page, "/h100-sxm");
    await expect.poll(() => crumbs(page)).toEqual(["H100 SXM5"]);
  });

  test("switching to PCIe shows 114 enabled SMs and keeps the path", async ({ page }) => {
    await openExplorer(page, "/h100-sxm/gpu");
    await expect(page.locator("#panel-title")).toHaveText("GPU");
    const smsRow = page.locator("dl > div").filter({ has: page.locator("dt", { hasText: /^SMs enabled$/ }) });
    await expect(smsRow.locator("dd").first()).toContainText("132");
    await page.getByRole("radio", { name: "PCIe" }).click();
    await expectPath(page, "/h100-pcie/gpu");
    await expect(smsRow.locator("dd").first()).toContainText("114");
    // 15 fused-off TPCs are drawn hatched in the GPU view.
    await expect(page.locator('svg[role="application"] [data-kind="tpc"][data-enabled="false"]')).toHaveCount(15);
    // GPC labels add up to 114 enabled SMs.
    const labels = await page.locator('svg[role="application"] [data-kind="gpc"][role="button"]').evaluateAll((els) =>
      els.map((e) => Number(/(\d+) enabled SMs/.exec(e.getAttribute("aria-label") ?? "")?.[1] ?? 0)),
    );
    expect(labels.reduce((a, b) => a + b, 0)).toBe(114);
  });

  test("a fused-off unit falls back to its nearest enabled ancestor on variant switch", async ({ page }) => {
    await openExplorer(page, "/h100-sxm/gpu/gpc-0/tpc-7");
    await page.getByRole("radio", { name: "PCIe" }).click();
    await expectPath(page, "/h100-pcie/gpu/gpc-0");
  });

  test("precision and sparsity live in the URL", async ({ page }) => {
    await openExplorer(page, "/h100-sxm/gpu/gpc-6/tpc-0/sm-0?p=fp8&s=sparse");
    await expect(page.locator('section[aria-label="Peak compute"]')).toContainText("with 2:4 structured sparsity");
    await expect(page.locator('section[aria-label="Peak compute"] .text-metric')).toContainText("29.98");
  });

  test("theme toggle flips data-theme", async ({ page }) => {
    await openExplorer(page, "/h100-sxm/gpu");
    const html = page.locator("html");
    const before = await html.getAttribute("data-theme");
    await page.getByRole("button", { name: "Toggle color theme" }).click();
    await expect(html).not.toHaveAttribute("data-theme", before ?? "");
  });

  test("deep links render the right level without JavaScript", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/h100-nvl/gpu/gpc-7/tpc-0/sm-0");
    await expect(page.locator('svg[role="application"] [data-path="gpu/gpc-7/tpc-0/sm-0/smsp-0"]')).toHaveCount(1);
    await expect(page.locator("body")).toContainText("Why it matters");
    await ctx.close();
  });

  test("keyboard: arrows move between siblings, Enter zooms in", async ({ page }) => {
    test.skip(isMobile(page), "keyboard flow is desktop-only");
    await openExplorer(page, "/h100-sxm/gpu");
    await page.locator('[data-path="gpu/gpc-0"][role="button"]').focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('[data-path="gpu/gpc-1"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expectPath(page, "/h100-sxm/gpu/gpc-1");
    await expect(page.locator('[data-path="gpu/gpc-1/tpc-0"]')).toBeFocused();
  });

  test("command palette jumps to a unit", async ({ page }) => {
    test.skip(isMobile(page), "uses the keyboard shortcut");
    await openExplorer(page, "/h100-sxm");
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog").getByRole("combobox").fill("GPC 5");
    await page.keyboard.press("Enter");
    await expectPath(page, "/h100-sxm/gpu/gpc-5");
  });
});
