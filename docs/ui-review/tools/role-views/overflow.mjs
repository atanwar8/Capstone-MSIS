// Which elements stick out past a 390 px screen on a role page (read-only).
// Usage (from ripple-ui/): node r9-overflow.mjs <base> <role> <pw> [dept]
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [, , BASE, ROLE, PW, DEPT] = process.argv;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })).newPage();
await page.goto(BASE + "#/" + ROLE, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
if (DEPT) await page.getByRole("radio", { name: new RegExp("^" + DEPT) }).click();
await page.getByPlaceholder("Enter your password").fill(PW);
await page.getByRole("button", { name: /^Sign in/ }).click();
await page.waitForTimeout(2500);
console.log("scrollWidth", await page.evaluate(() => document.documentElement.scrollWidth));
const wide = await page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.right > 391 && r.width > 0 && getComputedStyle(el).position !== "fixed") {
      const p = el.parentElement, pr = p ? p.getBoundingClientRect() : null;
      if (!pr || pr.right <= 391) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} right=${Math.round(r.right)} w=${Math.round(r.width)}`);
    }
  }
  return out.slice(0, 15);
});
console.log(wide.join("\n"));
if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
await browser.close();
