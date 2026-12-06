import { expect, type Page } from "@playwright/test";

export const crumbs = async (page: Page) =>
  (await page.locator('nav[aria-label="Breadcrumb"] li').allInnerTexts()).map((t) => t.replace(/\s+/g, " ").replace(/^\/ /, "").trim());

/** Wait until the URL path matches and the camera has settled. */
export async function expectPath(page: Page, path: string) {
  await expect(page).toHaveURL((u) => u.pathname === path);
  await page.waitForTimeout(150);
}

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

/** Activate a unit the way the device would: click on desktop, tap-to-select then tap-to-zoom on touch. */
export async function zoomInto(page: Page, unitPath: string) {
  const unit = page.locator(`svg[role="application"] [data-path="${unitPath}"][role="button"]`);
  await expect(unit).toBeVisible();
  if (isMobile(page)) {
    await unit.tap();
    await expect(page).toHaveURL(/unit=/);
    await unit.tap();
  } else {
    await unit.click();
  }
}

/** Navigate to an explorer URL and wait until it is hydrated and interactive. */
export async function openExplorer(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('[data-explorer-ready="true"]')).toBeVisible();
}
