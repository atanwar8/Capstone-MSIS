// Board measurements (read-only): scroll container, column sizes, cards visible, ancestors with overflow.
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [, , BASE] = process.argv;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
page.on("pageerror", (e) => console.log("PAGE ERROR", String(e)));
await page.goto(BASE + "#/", { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.removeItem("ripple.session.v1"));
await page.goto(BASE + "#/program", { waitUntil: "networkidle" });
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.getByPlaceholder("Enter your password").fill("P");
await page.getByRole("button", { name: /^Sign in/ }).click();
await page.waitForTimeout(2400);
await page.getByRole("tab", { name: /^Deliverables/ }).click();
await page.waitForTimeout(900);
const r = await page.evaluate(() => {
  const col = document.querySelector(".kb-col"), out = [];
  for (let el = col; el; el = el.parentElement) {
    const cs = getComputedStyle(el);
    if (/(auto|scroll|hidden)/.test(cs.overflow + cs.overflowX + cs.overflowY)) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join(".")} ov=${cs.overflowX}/${cs.overflowY} h=${Math.round(el.getBoundingClientRect().height)} sh=${el.scrollHeight}`);
  }
  const se = document.scrollingElement;
  const cols = [...document.querySelectorAll(".kb-col")].map((c) => { const b = c.getBoundingClientRect(); const vis = [...c.querySelectorAll(".kb-card")].filter((k) => { const kb = k.getBoundingClientRect(); return kb.bottom <= Math.min(b.bottom, innerHeight) && kb.top >= 0; }).length; return `${c.querySelector(".kb-col-head strong").textContent}: ${Math.round(b.width)}×${Math.round(b.height)} @${Math.round(b.top)} cards ${c.querySelectorAll(".kb-card").length} visible ${vis}`; });
  return { overflowAncestors: out, pageScroll: `${se.scrollHeight}/${se.clientHeight}`, cols, colsTop: Math.round(document.querySelector(".kb-cols").getBoundingClientRect().top), topbar: getComputedStyle(document.querySelector(".topbar")).position };
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
