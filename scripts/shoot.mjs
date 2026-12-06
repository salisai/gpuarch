// Dev helper: screenshot routes in both themes. Usage: node scripts/shoot.mjs <outDir> <baseUrl> <width> <height> <path...>
import { chromium } from "@playwright/test";
const [outDir, base, w, h, ...paths] = process.argv.slice(2);
const browser = await chromium.launch();
for (const theme of ["dark", "light"]) {
  const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, colorScheme: theme });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("response", (r) => { if (r.status() >= 400) console.log("HTTP", r.status(), r.url()); });
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: "load" });
    await page.waitForTimeout(600);
    const name = `${outDir}/${p.replace(/[\/?=&]/g, "_") || "root"}-${theme}-${w}.png`;
    await page.screenshot({ path: name });
    console.log(name, "data-theme=", await page.evaluate(() => document.documentElement.dataset.theme));
  }
  await ctx.close();
}
await browser.close();
