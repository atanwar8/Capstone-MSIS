// Round 9 A/B pairs: each screen of a hypothesis captured on the branch (A, :5188) and on
// the variant (B, :5176), both connected to the same throwaway API (:8010, fresh database),
// same person and same steps; the changed regions are boxed in amber with a numbered label.
// A step that does not exist on a side (a control only B has) is skipped there; a screen
// marked `only: "B"` shows what B's new control opens. Only the "h62saved" group writes
// (it adds a test person), so the database is reset before and after each of its sides.
// Usage (from ripple-ui/): node r9-pairs.mjs <out> <group> <A|B>
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [, , OUT, GROUP, SIDE] = process.argv;
const BASE = SIDE === "A" ? "http://127.0.0.1:5188/" : "http://127.0.0.1:5176/";
fs.mkdirSync(OUT, { recursive: true });
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const merch = { role: "team", dept: "Merchandising", pw: "M" },
  search = { role: "team", dept: "Search", pw: "S" },
  lead = { role: "leadership", pw: "L" };
// A click that may not exist on side A (a control the variant adds).
const tap = async (loc) => {
  if (await loc.count()) {
    await loc.first().click();
    return true;
  }
  return false;
};

const SPECS = {
  h58: [
    { name: "search-needs-you", who: search, clip: ".td-grid", pad: 40, marks: [
      { sel: ".td-grid .rv-tile:nth-child(4) .rv-mini", A: "h58 · acknowledge only (the tick)", B: "h58 · tick · Dispute · + Add a note" } ] },
    { name: "search-note-open", only: "B", who: search, clip: ".td-grid .rv-tile:nth-child(4)", pad: 60,
      steps: async (p) => {
        await tap(p.getByRole("button", { name: "Add a note" }));
        await p.keyboard.type("C-07 is still not usable for rendering QA");
      },
      marks: [{ sel: ".td-grid .rv-tile:nth-child(4) .answer-note", B: "h58 · optional note, sent with a dispute" }] },
  ],
  h59: [
    { name: "merch-deliverable", who: merch, clip: "[role=dialog]", pad: 40,
      steps: async (p) => { await p.locator(".td-grid .rv-tile:nth-child(3) li button").first().click(); },
      marks: [{ sel: "[role=dialog] .rv-form-foot", A: "h59 · 'Mark delivered': a stage move with no progress or criteria", B: "h59 · 'Record check-in' opens the workspace's check-in sheet" }] },
    { name: "merch-checkin-sheet", only: "B", who: merch,
      steps: async (p) => {
        await p.locator(".td-grid .rv-tile:nth-child(3) li button").first().click();
        await wait(p, 500);
        await tap(p.getByRole("button", { name: "Record check-in" }));
      },
      marks: [{ sel: ".detail-sheet form .form-grid", B: "h59 · the same check-in as the Deliverables table: N of M, forecast, stage" }] },
  ],
  h60: [
    { name: "search-due-next", who: search, clip: ".td-grid .rv-tile:nth-child(3)", pad: 40, marks: [
      { sel: ".td-grid .rv-tile:nth-child(3) .rv-mini", A: "h60 · name, code and phase", B: "h60 · what each waits on, and how late" } ] },
    { name: "merch-due-next", who: merch, clip: ".td-grid .rv-tile:nth-child(3)", pad: 40, marks: [
      { sel: ".td-grid .rv-tile:nth-child(3) .rv-mini", A: "h60 · name, code and phase", B: "h60 · C-06 delivered · waits on nothing" } ] },
  ],
  h61: [
    { name: "merch-head", who: merch, clip: ".rv-pagehead", pad: 40, marks: [
      { sel: ".rv-pagehead h1", selB: ".rv-pagehead-actions .rv-seg", A: "h61 · one team per sign-in", B: "h61 · both of Rahul's teams" } ] },
    { name: "switched-to-search", only: "B", who: merch,
      steps: async (p) => { await tap(p.getByRole("radio", { name: "Search", exact: true })); },
      marks: [
        { sel: ".rv-pagehead-actions .rv-seg", B: "h61 · Search chosen" },
        { sel: ".td-grid", B: "h61 · Search's hours, Due next and notices; the address reads #/team/search" } ] },
  ],
  h62: [
    { name: "merch-form", who: merch, clip: "[role=dialog]", pad: 40,
      steps: async (p) => { await p.locator(".rv-pagehead-actions").getByRole("button", { name: /Add person/ }).click(); },
      marks: [{ sel: "[role=dialog] .rv-form-foot > span", A: "h62 · one person at a time", B: "h62 · 'Import people from a file', as on the team sheet" }] },
    { name: "merch-import", only: "B", who: merch,
      steps: async (p) => {
        await p.locator(".rv-pagehead-actions").getByRole("button", { name: /Add person/ }).click();
        await wait(p, 400);
        await tap(p.getByRole("button", { name: "Import people from a file" }));
      },
      marks: [{ sel: ".import-dialog", B: "h62 · the workspace's import (h53): template, every row checked first" }] },
  ],
  h62saved: [
    { name: "merch-saved", who: merch, clip: "[role=dialog]", pad: 40, settle: 1800,
      steps: async (p) => {
        await p.locator(".rv-pagehead-actions").getByRole("button", { name: /Add person/ }).click();
        await wait(p, 400);
        await p.getByPlaceholder("Full name").fill("Test Person");
        await p.getByPlaceholder("Job title").fill("Merchandising Analyst");
        await p.getByRole("button", { name: /Add to team/ }).click();
      },
      marks: [{ sel: "[role=dialog] .rv-saved", A: "h62 · animated diagram with Replay", B: "h62 · plain words: what was saved, then the next steps" }] },
  ],
  phone: [
    { name: "leadership-390", who: lead, width: 390, height: 844, top: 260, marks: [
      { sel: ".rv-topbar", A: "85 px too wide: marker cut off", B: "fits: marker and account in view" } ] },
    { name: "team-390", who: merch, width: 390, height: 844, top: 260, marks: [
      { sel: ".rv-synthetic", A: "full marker", B: "'Synthetic data' (R-01)" } ] },
  ],
};

async function signIn(page, who) {
  await page.goto(BASE + "#/" + who.role, { waitUntil: "networkidle" });
  await wait(page, 900);
  if (who.dept) await page.getByRole("radio", { name: new RegExp("^" + who.dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(who.pw);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(page, 2400);
}
async function mark(page, marks) {
  for (const [i, m] of marks.entries()) {
    const sel = (SIDE === "B" && m.selB) || m.sel;
    const loc = page.locator(sel).first();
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
      if (!el || !text) return;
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
  for (const s of SPECS[GROUP]) {
    if (s.only && s.only !== SIDE) continue;
    const ctx = await browser.newContext({ viewport: { width: s.width || 1440, height: s.height || 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => log.push(`${s.name}: PAGE ERROR ${e}`));
    await signIn(page, s.who);
    if (s.steps) {
      await s.steps(page);
      await wait(page, s.settle || 900);
    }
    const file = `${OUT}/${GROUP.replace("saved", "")}-${s.name}-${SIDE}.png`;
    if (s.clip) {
      // The region with a margin, so the boxes and their labels stay in the picture.
      const el = page.locator(s.clip).first();
      await el.scrollIntoViewIfNeeded();
      await wait(page, 300);
      await mark(page, s.marks);
      const r = await el.boundingBox(), vp = page.viewportSize(), pad = s.pad || 12;
      const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - 38);
      await page.screenshot({ path: file, clip: { x, y, width: Math.min(vp.width - x, r.width + 2 * pad), height: Math.min(vp.height - y, r.height + 50) } });
    } else {
      await mark(page, s.marks);
      await page.screenshot({ path: file, clip: s.top ? { x: 0, y: 0, width: s.width || 1440, height: s.top } : undefined });
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    log.push(`${GROUP} ${SIDE} ${s.name}: ok · page width ${sw}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  console.log(log.join("\n"));
}
