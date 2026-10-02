// Round 8 A/B pairs: each screen of a hypothesis captured on the branch (A, :5188) and on
// the variant (B, :5176), connected to the same throwaway API (:8010, fresh database), same
// person and same steps; the changed regions are boxed in amber with a numbered label.
// Read-only: no step saves anything. Usage (from ripple-ui/): node r8-pairs.mjs <out> <h54|h55|h56|h57> <A|B>
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [, , OUT, HYP, SIDE] = process.argv;
const BASE = SIDE === "A" ? "http://127.0.0.1:5188/" : "http://127.0.0.1:5176/";
fs.mkdirSync(OUT, { recursive: true });
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const pm = { role: "program", pw: "P" }, merch = { role: "team", dept: "Merchandising", pw: "M" }, platform = { role: "team", dept: "Platform", pw: "P" }, lead = { role: "leadership", pw: "L" };

const SPECS = {
  h57: [
    { name: "team-tiles", who: merch, clip: ".td-grid", marks: [
      { sel: ".td-grid .rv-tile:nth-child(1)", A: "h57 · '20 of 80 h' and '25% load'", B: "h57 · '20h of 80h', the Workload grid's form; amber flag only when over" } ] },
  ],
  h56: [
    { name: "platform-people-week-of-15-mar", who: platform, steps: [{ nextWeek: 2 }], clip: ".rv-section:has(.rv-member-grid)", marks: [
      { sel: ".rv-filters", A: "h56 · five states", B: "h56 · Assigned · Unassigned · Away, and the over-capacity flag" },
      { sel: ".rv-member:has(.rv-member-id strong:text-is('Xenia Popov')) header", A: "h56 · away with 20 h planned: 'PTO', red", B: "h56 · 'PTO', amber" },
      { sel: ".rv-member:has(.rv-member-id strong:text-is('Xenia Popov')) .rv-hours", A: "h56 · the conflict has no word", B: "h56 · '· over capacity' after the hours, as on the Workload grid" } ] },
    { name: "merch-calendar-legend", who: merch, steps: [{ member: "Tara Iyer", button: "Calendar" }], clip: "[role=dialog]", height: 1300, marks: [
      { sel: ".rv-spot .rv-pill", A: "h56 · 'Partly booked', amber", B: "h56 · 'Assigned', grey" },
      { sel: ".rv-legend", A: "h56 · Free · Partly · Full · Over · Away", B: "h56 · Unassigned · Assigned · Over capacity · Away" } ] },
  ],
  h55: [
    { name: "team-top", who: merch, marks: [
      { sel: ".rv-topbar", A: "h55 · top bar: 32 px padding, 12 px breadcrumb, 34 px mark", B: "h55 · the workspace's top bar: 30 px, 11 px breadcrumb, 35 px mark, 10 px marker" },
      { sel: ".rv-pagehead > div", A: "h55 · eyebrow 12 px · title 28 px · subtitle 13 px", B: "h55 · eyebrow 9 px caps · title 29 px · subtitle 12 px (the workspace's)" },
      { sel: ".rv-pagehead-actions", A: "h55 · buttons 36 px, #1a1a1a", B: "h55 · the workspace's buttons: 37 px, #0d0d0d / primary" },
      { sel: ".rv-section-head h2", A: "h55 · section 20 px", B: "h55 · section 15 px, the card-head size" } ] },
    { name: "leadership-top", who: lead, marks: [
      { sel: ".rv-pagehead", A: "h55 · leadership head and buttons", B: "h55 · the workspace's head and buttons" } ] },
    { name: "board-card-status", who: pm, steps: [{ role: ["tab", "^Deliverables"] }], clip: '[data-col="ACCEPTED"]', marks: [
      { sel: '[data-col="ACCEPTED"] .kb-card:nth-child(1) .kb-card-foot', A: "h55 · local dot and word", B: "h55 · the workspace's Status (as in every table)" } ] },
  ],
  h54: [
    { name: "pm-sidebar", who: pm, clip: ".sidebar", marks: [
      { sel: ".team-nav", A: "h54 · at-risk dots turned grey by roles.css", B: "h54 · at-risk dots amber again (frozen status colours)" } ] },
    { name: "team-page", who: merch, full: true, marks: [
      { sel: ".td-grid", A: "h54 · 40 colours outside index.css", B: "h54 · every colour one the workspace uses" },
      { sel: ".rv-mini em", A: "h54 · pastel amber #ffd892", B: "h54 · the workspace's amber text #f4c46c" } ] },
    { name: "leadership-answers", who: lead, clip: ".ld-answers", marks: [
      { sel: ".ld-verdict", A: "h54 · pastel green", B: "h54 · the workspace's green text" },
      { sel: ".ld-big", A: "h54 · 34 px", B: "h54 · 30 px, the Overview's .big-number" } ] },
    { name: "platform-calendar-pto", who: platform, steps: [{ member: "Xenia Popov", button: "Calendar" }], clip: ".rv-cal-month", height: 1300, marks: [
      { sel: ".rv-day.pto", A: "h54 · PTO stripes in red tints outside index.css", B: "h54 · the same stripes in index.css's red" } ] },
  ],
};

async function signIn(page, who) {
  await page.goto(BASE + "#/" + who.role, { waitUntil: "networkidle" });
  await wait(page, 900);
  if (who.dept) await page.getByRole("radio", { name: new RegExp("^" + who.dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(who.pw);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(page, 2200);
}
async function mark(page, marks) {
  // :text-is() is Playwright-only; resolve such selectors in Node first and tag the element.
  for (const [i, m] of marks.entries()) {
    const loc = page.locator(m.sel).first();
    if (await loc.count()) await loc.evaluate((el, i) => el.setAttribute("data-mark", String(i)), i);
  }
  await page.evaluate((labels) => {
    document.querySelectorAll(".__mark").forEach((e) => e.remove());
    const layer = document.createElement("div");
    layer.className = "__mark";
    layer.style.cssText = "position:absolute;left:0;top:0;z-index:99999;pointer-events:none";
    document.body.appendChild(layer);
    labels.forEach((text, i) => {
      const el = document.querySelector(`[data-mark="${i}"]`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const box = document.createElement("div");
      box.style.cssText = `position:absolute;left:${r.left + scrollX - 4}px;top:${r.top + scrollY - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:2px solid #efa520;border-radius:8px;box-shadow:0 0 0 2px #0b0b0b`;
      const tag = document.createElement("div");
      tag.style.cssText = `position:absolute;left:-2px;${r.top + scrollY > 34 ? "top:-26px" : "bottom:-26px"};background:#efa520;color:#161616;font:600 12px/1 Inter,sans-serif;padding:6px 8px;border-radius:6px;white-space:nowrap`;
      tag.textContent = text;
      box.appendChild(tag);
      layer.appendChild(box);
    });
  }, marks.map((m) => m[SIDE]));
  await wait(page, 150);
}

const browser = await chromium.launch();
const log = [];
try {
  for (const s of SPECS[HYP]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: s.height || 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => log.push(`${s.name}: PAGE ERROR ${e}`));
    await signIn(page, s.who);
    for (const st of s.steps || []) {
      if (st.role) await page.getByRole(st.role[0], { name: new RegExp(st.role[1]) }).first().click();
      if (st.nextWeek) for (let i = 0; i < st.nextWeek; i++) { await page.getByRole("button", { name: "Next week" }).click(); await wait(page, 300); }
      if (st.member) await page.locator(".rv-member", { hasText: st.member }).getByRole("button", { name: st.button }).click();
      await wait(page, 900);
    }
    const file = `${OUT}/${HYP}-${s.name}-${SIDE}.png`;
    if (s.clip) {
      // The region with a margin, so the boxes and their labels stay in the picture.
      const el = page.locator(s.clip).first();
      await el.scrollIntoViewIfNeeded();
      await wait(page, 300);
      await mark(page, s.marks);
      const r = await el.boundingBox(), vp = page.viewportSize();
      const x = Math.max(0, r.x - 12), y = Math.max(0, r.y - 38);
      await page.screenshot({ path: file, clip: { x, y, width: Math.min(vp.width - x, r.width + 24), height: Math.min(vp.height - y, r.height + 50) } });
    } else {
      await mark(page, s.marks);
      await page.screenshot({ path: file, fullPage: !!s.full });
    }
    log.push(`${HYP} ${SIDE} ${s.name}: ok`);
    await ctx.close();
  }
} finally {
  await browser.close();
  console.log(log.join("\n"));
}
