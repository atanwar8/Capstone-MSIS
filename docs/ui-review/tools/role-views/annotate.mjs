// Annotated screenshots for the role-views plan (1 Oct 2026): signs in to :5188 (connected,
// throwaway API on :8010) as each role, then draws numbered amber boxes around the regions a
// proposal would change, with a one-line label each, and saves the picture. Read-only: it
// clicks nothing that saves. Spec: an array of { name, role, dept, pw, setup(page), marks:
// [{ sel, n, text, nth? }] , full? }.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [, , OUT, SPEC_FILE, BASE = "http://127.0.0.1:5188/"] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const spec = JSON.parse(fs.readFileSync(SPEC_FILE, "utf8"));
const wait = (p, ms = 500) => p.waitForTimeout(ms);

async function signIn(page, role, dept, pw) {
  await page.goto(BASE + "#/" + role, { waitUntil: "networkidle" });
  await wait(page, 800);
  if (dept) await page.getByRole("radio", { name: new RegExp("^" + dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(pw);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(page, 2000);
}

// Draws the boxes in the page itself (absolute, over everything), so the screenshot carries them.
async function annotate(page, marks) {
  await page.evaluate((marks) => {
    document.querySelectorAll(".__mark").forEach((e) => e.remove());
    const layer = document.createElement("div");
    layer.className = "__mark";
    layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;z-index:99999;pointer-events:none;font-family:Inter,sans-serif";
    document.body.appendChild(layer);
    const sx = window.scrollX, sy = window.scrollY;
    for (const m of marks) {
      const els = document.querySelectorAll(m.sel);
      const el = els[m.nth || 0];
      if (!el) { console.warn("no element for", m.sel); continue; }
      const r = el.getBoundingClientRect();
      const box = document.createElement("div");
      box.style.cssText = `position:absolute;left:${r.left + sx - 4}px;top:${r.top + sy - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:2px solid #efa520;border-radius:8px;box-shadow:0 0 0 2px #0b0b0b;`;
      const tag = document.createElement("div");
      const above = r.top + sy - 4 > 30;
      tag.style.cssText = `position:absolute;left:-2px;${above ? "top:-26px" : "bottom:-26px"};background:#efa520;color:#161616;font:600 12px/1 Inter,sans-serif;padding:6px 8px;border-radius:6px;white-space:nowrap;max-width:720px;overflow:hidden;text-overflow:ellipsis;`;
      tag.textContent = `${m.n}  ${m.text}`;
      box.appendChild(tag);
      layer.appendChild(box);
    }
  }, marks);
}

const browser = await chromium.launch();
try {
  for (const s of spec) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: s.height || 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(`  ${s.name}: PAGE ERROR ${e}`));
    await signIn(page, s.role, s.dept, s.pw);
    for (const step of s.setup || []) {
      if (step.click) await page.locator(step.click).first().click();
      if (step.clickRole) await page.getByRole(step.clickRole[0], { name: new RegExp(step.clickRole[1]), exact: !!step.exact }).first().click();
      if (step.key) await page.keyboard.press(step.key);
      await wait(page, step.wait || 600);
    }
    await annotate(page, s.marks);
    await wait(page, 200);
    const target = s.clip ? page.locator(s.clip).first() : page;
    await target.screenshot({ path: `${OUT}/${s.name}.png`, ...(s.clip ? {} : { fullPage: !!s.full }) });
    console.log(`${s.name}: ${s.marks.length} marks`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
