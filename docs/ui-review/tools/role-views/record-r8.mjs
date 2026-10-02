// Round 8 record pictures for the decided changes X1–X3 (connected, :5188 against the
// throwaway API on :8010) and RF1–RF3 (offline build, :5189). Same person and same steps for
// "before" and "after"; the changed region is marked with a numbered amber box. Read-only on
// the service; the offline steps write only to that fresh browser context's storage.
// Usage (from ripple-ui/): node r8-record.mjs <out-dir> <before|after>
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [, , OUT, TAG] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const LIVE = process.env.LIVE_BASE || "http://127.0.0.1:5188/", OFF = "http://127.0.0.1:5189/";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const want = (k) => !ONLY || ONLY.includes(k);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const notes = [];

async function open(browser, base, role, dept, pw, height = 900) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => notes.push(`PAGE ERROR (${role}): ${e}`));
  await page.goto(base + "#/" + role, { waitUntil: "networkidle" });
  await wait(page, 800);
  if (dept) await page.getByRole("radio", { name: new RegExp("^" + dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(pw);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(page, 2000);
  return { ctx, page };
}
// Numbered amber boxes drawn in the page; `sel` may be a list of selectors (the first that exists).
async function mark(page, marks) {
  await page.evaluate((marks) => {
    document.querySelectorAll(".__mark").forEach((e) => e.remove());
    const layer = document.createElement("div");
    layer.className = "__mark";
    layer.style.cssText = "position:absolute;left:0;top:0;z-index:99999;pointer-events:none";
    document.body.appendChild(layer);
    for (const m of marks) {
      const sels = Array.isArray(m.sel) ? m.sel : [m.sel];
      let el = null;
      for (const s of sels) if ((el = document.querySelectorAll(s)[m.nth || 0])) break;
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const box = document.createElement("div");
      box.style.cssText = `position:absolute;left:${r.left + scrollX - 4}px;top:${r.top + scrollY - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:2px solid #efa520;border-radius:8px;box-shadow:0 0 0 2px #0b0b0b`;
      const tag = document.createElement("div");
      tag.style.cssText = `position:absolute;left:-2px;${r.top + scrollY > 34 ? "top:-26px" : "bottom:-26px"};background:#efa520;color:#161616;font:600 12px/1 Inter,sans-serif;padding:6px 8px;border-radius:6px;white-space:nowrap`;
      tag.textContent = m.text;
      box.appendChild(tag);
      layer.appendChild(box);
    }
  }, marks);
  await wait(page, 150);
}
const shot = (page, name, clip) =>
  (clip ? page.locator(clip).first() : page).screenshot({ path: `${OUT}/${name}-${TAG}.png` });
const toasts = async (page) => (await page.locator("[data-sonner-toast]").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());

const browser = await chromium.launch();
try {
  if (want("X1"))
  // X1 · the board panel of a delivered deliverable (program manager, connected).
  {
    const { ctx, page } = await open(browser, LIVE, "program", null, "P", 1000);
    await page.getByRole("tab", { name: /^Deliverables/ }).click();
    await wait(page, 900);
    await page.getByRole("button", { name: /^C-04 / }).click();
    await wait(page, 700);
    await mark(page, [{ sel: [".kb-panel .kb-actions", ".kb-panel .kb-props"], text: TAG === "before" ? "X1 · Approve / Send back and the reason line" : "X1 · gone: properties, then Waiting on" }]);
    await shot(page, "X1-board-panel", ".kb");
    notes.push(`X1 ${TAG}: Approve buttons=${await page.getByRole("button", { name: "Approve", exact: true }).count()} · Send back=${await page.getByRole("button", { name: "Send back", exact: true }).count()} · Review flag=${await page.locator(".kb-flag", { hasText: "Review" }).count()}`);
    await ctx.close();
  }
  if (want("X2"))
  // X2 · the leadership Budget card (connected).
  {
    const { ctx, page } = await open(browser, LIVE, "leadership", null, "L");
    await mark(page, [{ sel: ".ld-answer .ld-answer-foot", text: TAG === "before" ? "X2 · 'Revise' (a typed budget amount)" : "X2 · no budget button; leadership decides under Decisions" }]);
    await shot(page, "X2-budget-card", ".ld-answers");
    notes.push(`X2 ${TAG}: budget button=${await page.locator(".ld-answer-foot button").count()}`);
    await ctx.close();
  }
  if (want("X3"))
  // X3 · Tara's calendar, the day column (team manager, connected).
  {
    const { ctx, page } = await open(browser, LIVE, "team", "Merchandising", "M", 1300);
    await page.locator(".rv-member", { hasText: "Tara Iyer" }).getByRole("button", { name: "Calendar" }).click();
    await wait(page, 900);
    await mark(page, [{ sel: ".rv-cal-day", text: TAG === "before" ? "X3 · an hour-by-hour day (09:00–16:00)" : "X3 · the day's work and free hours, no clock times" }]);
    await shot(page, "X3-calendar-day", "[role=dialog]");
    notes.push(`X3 ${TAG}: clock slots=${await page.locator(".rv-slot").count()} · day rows=${await page.locator(".rv-cal-day .rv-linkrow").count()}`);
    await ctx.close();
  }
  if (want("RF1"))
  // RF1 · offline: Tara away 15–19 Mar, then the same dates again.
  {
    const { ctx, page } = await open(browser, OFF, "team", "Merchandising", "M", 1000);
    const logPto = async () => {
      await page.locator(".rv-member", { hasText: "Tara Iyer" }).getByRole("button", { name: "Calendar" }).click();
      await wait(page, 800);
      await page.locator(".rv-cal-foot").getByRole("button", { name: /Log time off/ }).click();
      await page.getByRole("gridcell", { name: /^Monday, Mar 15:/ }).click();
      await page.getByRole("gridcell", { name: /^Friday, Mar 19:/ }).click();
      await page.locator(".rv-cal-foot").getByRole("button", { name: /^Save$/ }).click();
      await wait(page, 900);
    };
    await logPto();
    const first = await toasts(page);
    await page.keyboard.press("Escape");
    await wait(page, 500);
    await page.getByRole("button", { name: "Next week" }).click();
    await wait(page, 300);
    await page.getByRole("button", { name: "Next week" }).click();
    await wait(page, 700);
    await mark(page, [{ sel: [".rv-member:has(.rv-member-id strong) .rv-hours"], text: TAG === "before" ? "RF1 · week of 15 Mar: the planned hours vanish" : "RF1 · week of 15 Mar: the planned hours stay visible (D02)" }]);
    await shot(page, "RF1-week-away", ".rv-member-grid");
    notes.push(`RF1 ${TAG}: first save → ${first.join(" / ")} · Tara week of 15 Mar: ${(await page.locator(".rv-member", { hasText: "Tara Iyer" }).locator(".rv-hours").innerText()).replace(/\s+/g, " ")}`);
    await page.getByRole("button", { name: "Previous week" }).click();
    await page.getByRole("button", { name: "Previous week" }).click();
    await wait(page, 500);
    await page.evaluate(() => document.querySelectorAll("[data-sonner-toast] button[aria-label='Close toast']").forEach((b) => b.click()));
    await wait(page, 500);
    await logPto();
    const second = await toasts(page);
    await mark(page, [{ sel: "[data-sonner-toaster]", text: TAG === "before" ? "RF1 · an overlapping period is saved again" : "RF1 · an overlapping period is refused, in the service's words" }]);
    await page.screenshot({ path: `${OUT}/RF1-overlap-${TAG}.png` });
    notes.push(`RF1 ${TAG}: overlapping save → ${second.join(" / ")}`);
    await ctx.close();
  }
  if (want("RF2"))
  // RF2 + RF3 · offline leadership: the two answers and the breakdown key.
  {
    const { ctx, page } = await open(browser, OFF, "leadership", null, "L");
    await mark(page, [
      { sel: ".ld-answer .ld-answer-foot", text: TAG === "before" ? "RF2 · 'used to date' (no actuals exist)" : "RF2 · 'planned to date'" },
      { sel: ".ld-answer:nth-child(2) > p", text: TAG === "before" ? "RF3 · 'Not yet' with no reason" : "RF3 · what is open, in the service's words (D09)" },
    ]);
    await shot(page, "RF2-RF3-answers", ".ld-answers");
    notes.push(`RF2/RF3 ${TAG}: ${(await page.locator(".ld-answer").first().innerText()).replace(/\s+/g, " ")} || ${(await page.locator(".ld-answer").nth(1).innerText()).replace(/\s+/g, " ")}`);
    const brk = page.locator(".rv-section:has(.ld-break)");
    await brk.scrollIntoViewIfNeeded();
    await wait(page, 400);
    await mark(page, [{ sel: ".ld-break-key", text: TAG === "before" ? "RF2 · 'Used to date'" : "RF2 · 'Planned to date'" }]);
    await brk.screenshot({ path: `${OUT}/RF2-breakdown-${TAG}.png` });
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.writeFileSync(`${OUT}/notes-${TAG}.txt`, notes.join("\n") + "\n");
  console.log(notes.join("\n"));
}
