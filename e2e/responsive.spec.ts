import { expect, test } from "@playwright/test";

/** IMPLEMENTATION_PLAN phase 7: every page at 360–1920 px, both themes, nothing overflows. */
const WIDTHS = [360, 390, 768, 1024, 1440, 1920];
const PAGES = ["/", "/architectures", "/architectures/hopper", "/compare", "/h100-sxm/specs", "/glossary", "/glossary/hbm3", "/about", "/contribute", "/h100-sxm/gpu", "/h100-pcie/gpu/gpc-0/tpc-0/sm-0", "/a100-sxm4-80gb/gpu/gpc-0/tpc-0/sm-0", "/mi300x/gpu/iod-0", "/mi300x/gpu/iod-0/xcd-0/cu-0"];

test.describe("responsive", () => {
  test.skip(({ isMobile }) => isMobile, "widths are set explicitly; run once in the desktop project");
  for (const width of WIDTHS) {
    test(`${width} px: no page overflows horizontally (dark + light)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const scheme of ["dark", "light"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const path of PAGES) {
          await page.goto(path);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(overflow, `${path} (${scheme})`).toBeLessThanOrEqual(0);
        }
      }
    });
  }
});
