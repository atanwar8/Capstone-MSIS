// Round 12 A/B pairs (leadership and the sign-in page): each screen of a hypothesis captured on the branch (A, :5188) and on
// the variant (B, :5176), both connected to the same throwaway API (:8010, fresh database),
// same person and same steps; the changed regions are boxed in amber with a numbered label.
// A step that does not exist on a side (a control only B has) is skipped there; a screen
// marked `only: "B"` shows what B's new control opens. Nothing here saves.
// Usage (from ripple-ui/): node r12-pairs.mjs <out> <group> <A|B>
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

const leadP = { role: "leadership", pw: "L" }, teamDoor = { role: "team", door: true }, pmDoor = { role: "program", door: true };
const toEl = (sel) => async (p) => { await p.locator(sel).first().scrollIntoViewIfNeeded(); await wait(p, 300); };
const SPECS = {
  h68: [
    { name: "answers", who: leadP, clip: ".ld-answers", pad: 40, marks: [
      { sel: ".ld-answers .ld-answer:nth-child(2)", selB: ".ld-changed .text-action", A: "h68 · no way to 'what changed since I last looked?'", B: "h68 · the Overview's link to the check-in summary" } ] },
    { name: "checkin-sheet", only: "B", who: leadP, steps: async (p) => { await p.getByRole("button", { name: /What changed since/ }).click(); await wait(p, 700); }, marks: [
      { sel: "[role=dialog]", B: "h68 · the same sheet the Overview opens" } ] },
  ],
  h69: [
    { name: "decisions", who: leadP, steps: toEl("#ld-decisions"), clip: "#ld-decisions", pad: 30, marks: [
      { sel: ".ld-decision > div", A: "h69 · '$457,220' with no word for it; no note", B: "h69 · the Inbox's row: forecast total, the plan's note, + Add a note" } ] },
  ],
  h70: [
    { name: "budget-card", who: leadP, clip: ".ld-answers .ld-answer", pad: 30, marks: [
      { sel: ".ld-answer > p", A: "h70 · '−$22,780'", B: "h70 · 'under by $22,780', the Overview's words" } ] },
  ],
  h71: [
    { name: "delivery-pace", who: leadP, steps: toEl(".ld-pace"), clip: ".ld-pace", pad: 30, marks: [
      { sel: ".ld-chart", A: "h71 · its own chart: dashed forecast, other colours and axes", B: "h71 · the Overview's chart, drawn by the same component" } ] },
  ],
  h72: [
    { name: "signin", who: teamDoor, marks: [
      { sel: ".rv-auth-side", selB: ".rv-auth-card", A: "h72 · A: Aryan's moving column (kept)", B: "h72 · B: the form alone" } ] },
  ],
  h73: [
    { name: "signin-account", who: pmDoor, clip: ".rv-auth-card", pad: 30, marks: [
      { sel: ".rv-account", A: "h73 · the title only", B: "h73 · title and the roles held, as 'Preview as'" } ] },
  ],
};

async function signIn(page, who) {
  await page.goto(BASE + "#/", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.removeItem("ripple.session.v1"));
  await page.goto(BASE + "#/" + who.role, { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  if (who.door) {
    // The sign-in page itself, not signed in.
    await wait(page, 900);
    return;
  }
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
