// Round 11 A/B pairs (the board, as the program manager): each screen of a hypothesis captured on the branch (A, :5188) and on
// the variant (B, :5176), both connected to the same throwaway API (:8010, fresh database),
// same person and same steps; the changed regions are boxed in amber with a numbered label.
// A step that does not exist on a side (a control only B has) is skipped there; a screen
// marked `only: "B"` shows what B's new control opens. Nothing here saves.
// Usage (from ripple-ui/): node r11-pairs.mjs <out> <group> <A|B>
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

const pm = { role: "program", pw: "P" };
const board = async (p) => {
  await p.getByRole("tab", { name: /^Deliverables/ }).click();
  await wait(p, 900);
};
const SPECS = {
  h63: [
    { name: "phase-strip", who: pm, steps: board, clip: ".kb-path", pad: 20, marks: [
      { sel: ".kb-path", A: "h63 · sorted by start: L6 before L5", B: "h63 · L0 to L9, the lifecycle's order" } ] },
  ],
  h64: [
    { name: "board-head", who: pm, steps: async (p) => { await board(p); await p.evaluate(() => window.scrollTo(0, document.querySelector(".deliverables-board").getBoundingClientRect().top + scrollY - 12)); await wait(p, 400); }, marks: [
      { sel: ".filter-chips", A: "h64 · health chips, unnamed", B: "h64 · named 'Health'" },
      { sel: ".kb-col-head", selB: ".kb-stage-label", A: "h64 · the columns are the stage, unnamed", B: "h64 · named 'Stage'" },
      { sel: '[data-col="DELIVERED"] .kb-col-head', A: "h64 · 7, read against 'Complete 12'", B: "h64 · '7 · 2 at risk'" } ] },
  ],
  h65: [
    { name: "accepted-cards", who: pm, steps: board, clip: '[data-col="ACCEPTED"]', pad: 30, marks: [
      { sel: '[data-col="ACCEPTED"] .kb-card', A: "h65 · code and phase first", B: "h65 · the name first, the code beneath" } ] },
  ],
  h66: [
    { name: "c16-card-and-panel", who: pm, steps: async (p) => { await board(p); await p.locator("[data-card]", { hasText: "Facets and synonyms" }).first().click(); await wait(p, 600); }, clip: ".kb-body", pad: 20, marks: [
      { sel: '[data-card]:has-text("Facets and synonyms") .kb-card-foot', A: "h66 · an icon and '1'", B: "h66 · 'waits on 1'" },
      { sel: ".kb-panel .kb-block h4", A: "h66 · 'Waiting on 2' against the card's 1", B: "h66 · 'Waiting on 1', as the card" } ] },
  ],
  h67: [
    { name: "scrolled-into-board", who: pm, steps: async (p) => { await board(p); await p.mouse.move(700, 450); await p.mouse.wheel(0, 1500); await wait(p, 600); }, marks: [
      { sel: '[data-col="ACCEPTED"] .kb-col-body', selB: '[data-col="ACCEPTED"] .kb-col-head', A: "h67 · each column scrolls on its own", B: "h67 · one scroll; the heads stay in view" } ] },
  ],
};

async function signIn(page, who) {
  await page.goto(BASE + "#/" + who.role, { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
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
    const file = `${OUT}/${GROUP}-${s.name}-${SIDE}.png`;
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
