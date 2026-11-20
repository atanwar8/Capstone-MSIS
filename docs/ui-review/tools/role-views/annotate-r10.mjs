// Visual-polish proposals: the screens as they are on the branch (:5188), with numbered amber
// boxes on the regions each proposal changes. Read-only. Usage (from ripple-ui/): node r10-annotate.mjs <out>
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const OUT = process.argv[2], BASE = "http://127.0.0.1:5188/";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await ctx.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const log = [];
async function signIn(role, dept, pw) {
  await page.goto(BASE + "#/", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.removeItem("ripple.session.v1"));
  await page.goto(BASE + "#/" + role, { waitUntil: "networkidle" });
  await wait(900);
  if (dept) await page.getByRole("radio", { name: new RegExp("^" + dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(pw);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(2400);
}
async function mark(marks) {
  await page.evaluate(() => document.querySelectorAll("[data-mark]").forEach((e) => e.removeAttribute("data-mark")));
  for (const [i, m] of marks.entries()) {
    const loc = page.locator(m.sel).nth(m.nth || 0);
    if (await loc.count()) await loc.evaluate((el, i) => el.setAttribute("data-mark", String(i)), i);
    else log.push("  missing: " + m.sel);
  }
  await page.evaluate((marks) => {
    document.querySelectorAll(".__mark").forEach((e) => e.remove());
    const layer = document.createElement("div");
    layer.className = "__mark";
    layer.style.cssText = "position:absolute;left:0;top:0;z-index:99999;pointer-events:none";
    document.body.appendChild(layer);
    marks.forEach((m, i) => {
      const el = document.querySelector(`[data-mark="${i}"]`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const box = document.createElement("div");
      box.style.cssText = `position:absolute;left:${r.left + scrollX - 4}px;top:${r.top + scrollY - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:2px solid #efa520;border-radius:8px;box-shadow:0 0 0 2px #0b0b0b`;
      const tag = document.createElement("div");
      const below = m.below || r.top + scrollY < 34;
      tag.style.cssText = `position:absolute;${m.right ? "right:-2px" : "left:-2px"};${below ? "bottom:-26px" : "top:-26px"};background:#efa520;color:#161616;font:600 12px/1 Inter,sans-serif;padding:6px 8px;border-radius:6px;white-space:nowrap`;
      tag.textContent = m.text;
      box.appendChild(tag);
      layer.appendChild(box);
    });
  }, marks);
  await wait(150);
}
const shot = async (name, sel, pad = 40) => {
  if (sel) {
    const r = await page.locator(sel).first().boundingBox(), vp = page.viewportSize();
    const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - 38);
    await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(vp.width - x, r.width + 2 * pad), height: Math.min(vp.height - y, r.height + 38 + pad) } });
  } else await page.screenshot({ path: `${OUT}/${name}.png` });
  log.push(name);
};

await signIn("team", "Merchandising", "M");
// 1. Reporting structure dialog.
await page.locator(".rv-me").click(); await wait(400);
await page.getByRole("button", { name: /Reporting structure/ }).click(); await wait(700);
await mark([
  { sel: ".rv-org-chain", text: "1 · three equal cards joined by 24 px stubs: a list, not a tree" },
  { sel: ".rv-org-node", nth: 0, text: "2 · a reporting link the data does not hold", below: true },
  { sel: ".rv-org-node.focus", text: "3 · 1 px white ring: reads as a focus outline", below: true },
  { sel: ".rv-org-reports > div", text: "4 · reports as pills, no availability", below: true },
  { sel: ".rv-org-side", text: "5 · dashed box, 240×407 px, for two names", below: true, right: true },
  { sel: ".rv-fineprint", text: "6 · a disclaimer" },
]);
await shot("reporting-dialog", "[role=dialog]");
await page.keyboard.press("Escape"); await wait(400);
// 2. The person profile: Reporting line tab, Calendar tab, Overview.
await page.locator(".rv-member", { hasText: "Tara Iyer" }).getByRole("button", { name: "Profile" }).click(); await wait(800);
await page.locator("[role=dialog] button", { hasText: "Reporting line" }).first().click(); await wait(600);
await mark([
  { sel: "[role=dialog] .rv-mono", nth: 0, text: "7 · the person, then the person again below", right: true },
  { sel: ".rv-org-node.focus", text: "7 · the same person as a fourth card", below: true, right: true },
  { sel: ".rv-org-reports", text: "8 · the team as a pill under the chain", below: true },
]);
await shot("profile-reporting", "[role=dialog]", 20);
await page.locator("[role=dialog] button", { hasText: "Calendar" }).first().click(); await wait(600);
await mark([
  { sel: ".rv-spot", text: "9 · a centred 72 px hero header: 300 px before the content", below: true, right: true },
  { sel: ".rv-cal-foot", text: "10 · 911 px tall: the action starts off-screen at 900 px" },
]);
await shot("profile-calendar");
await page.locator("[role=dialog] button", { hasText: "Overview" }).first().click(); await wait(600);
await mark([{ sel: ".rv-ov .rv-card h4", text: "11 · card heads with icons; the workspace's heads have none" }, { sel: ".rv-ov .rv-card h4", nth: 1, text: "11", right: true }, { sel: ".rv-ov .rv-card h4", nth: 2, text: "11" }]);
await shot("profile-overview", "[role=dialog]", 20);
// Log time off (reasons).
await page.locator("[role=dialog] button", { hasText: "Calendar" }).first().click(); await wait(500);
await page.locator(".rv-cal-foot").getByRole("button", { name: /Log time off/ }).click(); await wait(500);
await page.locator(".rv-cal-foot").scrollIntoViewIfNeeded(); await wait(300);
await mark([{ sel: '.rv-seg:has-text("Other work")', text: "12 · PTO · Partial · Other work: three of the service's six reasons" }, { sel: '.rv-seg:has-text("Half days")', text: "12 · the share is a fixed half", below: true }]);
{
  const a = await page.locator('.rv-seg:has-text("Other work")').first().boundingBox(), b = await page.locator(".rv-cal-foot").first().boundingBox();
  const x = Math.max(0, Math.min(a.x, b.x) - 30), y = Math.max(0, a.y - 44), w = Math.min(1440 - x, Math.max(a.x + a.width, b.x + b.width) - x + 30), h = Math.min(900 - y, b.y + b.height - y + 20);
  await page.screenshot({ path: `${OUT}/profile-timeoff.png`, clip: { x, y, width: w, height: h } });
  log.push("profile-timeoff");
}
await page.keyboard.press("Escape"); await wait(400);
// 3. Team page: a person card.
await mark([
  { sel: ".rv-member-id small", text: "13 · title line cut at 122 px on every card" },
]);
await shot("team-card", ".rv-member", 30);
await page.evaluate(() => document.querySelectorAll(".__mark").forEach((e) => e.remove()));
// 4. Add person with time off open.
await page.locator(".rv-pagehead-actions").getByRole("button", { name: /Add person/ }).click(); await wait(500);
await page.getByRole("button", { name: "Add planned time off" }).click(); await wait(300);
await mark([
  { sel: '.rv-seg:has-text("full time")', text: "14 · 40 · 32 · 20 only; the workspace takes any weekly hours" },
  { sel: ".rv-inset .rv-seg", text: "15 · 'Partial' saves a share of 0: the service reads it as away (D02)" },
  { sel: ".rv-inset .rv-link", text: "16 · plain text; 'Add planned time off' is a link with an icon", below: true },
]);
await shot("add-person", "[role=dialog]", 30);
await page.keyboard.press("Escape"); await wait(400);
// 5. The workspace's own org chart (the pattern to reuse), as the program manager.
await page.evaluate(() => document.querySelectorAll(".__mark").forEach((e) => e.remove()));
await signIn("program", null, "P");
await page.evaluate(() => document.querySelectorAll(".__mark").forEach((e) => e.remove()));
await page.locator(".team-nav button", { hasText: "Merchandising" }).click(); await wait(1200);
const org = page.locator(".org-chart");
if (await org.count()) { await org.scrollIntoViewIfNeeded(); await wait(300); await shot("workspace-org-chart", ".org-chart", 10); }
else log.push("no .org-chart found: " + (await page.locator("[role=dialog], .detail-sheet").first().innerText()).slice(0, 120));
await browser.close();
console.log(log.join("\n"));
