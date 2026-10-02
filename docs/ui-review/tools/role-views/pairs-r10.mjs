// Round 10 A/B pairs: each screen of a hypothesis captured on the branch (A, :5188) and on
// the variant (B, :5176), both connected to the same throwaway API (:8010, fresh database),
// same person and same steps; the changed regions are boxed in amber with a numbered label.
// A step that does not exist on a side (a control only B has) is skipped there; a screen
// marked `only: "B"` shows what B's new control opens. Nothing here saves.
// Usage (from ripple-ui/): node r10-pairs.mjs <out> <group> <A|B>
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

const platform = { role: "team", dept: "Platform", pw: "P" }, reliability = { role: "team", dept: "Reliability", pw: "R" };
const openReporting = async (p) => {
  await p.locator(".rv-me").click();
  await wait(p, 400);
  await p.getByRole("button", { name: /Reporting structure/ }).click();
};
const openProfile = (name, tab) => async (p) => {
  await p.locator(".rv-member", { hasText: name }).getByRole("button", { name: "Profile" }).click();
  await wait(p, 700);
  if (tab) await p.locator("[role=dialog] button", { hasText: tab }).first().click();
};
const addPerson = async (p) => {
  await p.locator(".rv-pagehead-actions").getByRole("button", { name: /Add person/ }).click();
  await wait(p, 400);
};
const SPECS = {
  h74: [
    { name: "merch-reporting-dialog", who: merch, clip: "[role=dialog]", pad: 30, steps: openReporting, marks: [
      { sel: ".rv-org-chain", selB: ".rv-orgtree .org-chart", A: "h74 · three cards, 24 px stubs, reports as pills", B: "h74 · the workspace's org chart: chain, root, branches" },
      { sel: ".rv-org-side", selB: ".rv-orgtree-foot", A: "h74 · a dashed 240 × 407 px box for two names", B: "h74 · one 'Works with' row" } ] },
    { name: "platform-reporting-dialog", who: platform, clip: "[role=dialog]", pad: 30, steps: openReporting, marks: [
      { sel: ".rv-org-reports", selB: ".org-reports", A: "h74 · four people as pills", B: "h74 · four branches with availability and free hours" } ] },
    { name: "merch-profile-reporting", who: merch, clip: "[role=dialog]", pad: 20, steps: async (p) => { await openProfile("Tara Iyer", "Reporting line")(p); await wait(p, 400); await p.locator(".rv-org, .rv-orgtree").first().scrollIntoViewIfNeeded(); }, marks: [
      { sel: ".rv-org-node.focus", selB: ".org-node.is-focus", A: "h74 · Tara drawn again as a fourth card", B: "h74 · Tara's own branch, selected as on the board" } ] },
  ],
  h75: [
    { name: "merch-profile-calendar", who: merch, steps: async (p) => { await p.locator(".rv-member", { hasText: "Tara Iyer" }).getByRole("button", { name: "Calendar" }).click(); }, marks: [
      { sel: ".rv-spot", A: "h75 · centred hero header: 322 px", B: "h75 · the workspace's sheet header: 198 px" },
      { sel: ".rv-cal-foot", A: "h75 · 911 px tall: Log time off below 900 px", B: "h75 · Log time off on screen" } ] },
  ],
  h77: [
    { name: "reliability-cards", who: reliability, clip: ".rv-member-grid", pad: 30, marks: [
      { sel: ".rv-member-id small", A: "h77 · 'Lead Reliability Engineer · Lead' cut", B: "h77 · the title whole, on two lines" } ] },
  ],
  h78: [
    { name: "merch-add-person-hours", who: merch, clip: "[role=dialog]", pad: 30, steps: async (p) => { await addPerson(p); const o = p.getByRole("radio", { name: "Other" }); if (await o.count()) { await o.click(); await p.getByRole("spinbutton", { name: "Hours a week" }).fill("24"); } }, marks: [
      { sel: '.rv-seg:has-text("full time")', selB: ".rv-hours-pick", A: "h78 · 40, 32 or 20 only", B: "h78 · 'Other': any number from 1 to 40" } ] },
  ],
  decided: [
    { name: "N1-profile-overview", who: merch, clip: "[role=dialog]", pad: 20, steps: async (p) => { await openProfile("Tara Iyer")(p); await p.locator(".rv-ov").scrollIntoViewIfNeeded(); }, marks: [
      { sel: ".rv-ov .rv-card h4", A: "N1 · heads with icons", B: "N1 · heads in words, as the workspace's" } ] },
    { name: "N2-RF4-add-person-timeoff", who: merch, clip: "[role=dialog]", pad: 30, steps: async (p) => { await addPerson(p); await p.getByRole("button", { name: "Add planned time off" }).click(); }, marks: [
      { sel: ".rv-inset .rv-seg", A: "RF4 · three reasons; 'Partial' saved as away", B: "RF4 · the service's six reasons" },
      { sel: ".rv-inset .rv-link", A: "N2 · plain text", B: "N2 · a link with an icon, like its pair" } ] },
    { name: "RF4-profile-logtimeoff", who: merch, steps: async (p) => {
        await p.locator(".rv-member", { hasText: "Vera Novak" }).getByRole("button", { name: "Calendar" }).click();
        await wait(p, 700);
        await p.locator(".rv-cal-foot").getByRole("button", { name: /Log time off/ }).click();
        await wait(p, 300);
        const pt = p.getByRole("radio", { name: "Part-time" });
        if (await pt.count()) await pt.click(); else await p.getByRole("radio", { name: "Partial" }).click();
        await p.locator(".rv-timeoff").scrollIntoViewIfNeeded();
      }, marks: [
      { sel: '.rv-timeoff .rv-seg[aria-label="Reason"]', A: "RF4 · three reasons", B: "RF4 · the service's six reasons" },
      { sel: '.rv-timeoff .rv-seg[aria-label="Availability"]', selB: ".rv-timeoff .rv-share", A: "RF4 · Away or Half days only", B: "RF4 · the share of the week: 50 % for part-time" } ] },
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
