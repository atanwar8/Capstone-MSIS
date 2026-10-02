// Connected-mode test of the role views after the merge (1 Oct 2026): :5188 against the
// throwaway API on :8010 (fresh database). Signs in as each role through the sign-in page and
// makes real saves; prints what the service accepted or refused, and saves screenshots.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:5188/";
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const out = [];
const say = (s) => (out.push(s), console.log(s));

async function ctxPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => say(`  PAGE ERROR: ${e}`));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && say(`  console error: ${m.text()}`));
  return { ctx, page };
}
async function signIn(page, role, dept, password) {
  await page.goto(BASE + "#/" + role, { waitUntil: "networkidle" });
  await wait(page, 800);
  if (dept) await page.getByRole("radio", { name: new RegExp("^" + dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(page, 2000);
}
async function toasts(page) {
  await wait(page, 1200);
  const t = await page.locator("[data-sonner-toast]").allInnerTexts();
  await page.evaluate(() => document.querySelectorAll("[data-sonner-toast] button[aria-label='Close toast']").forEach((b) => b.click()));
  return t.map((x) => x.replace(/\s+/g, " ").trim());
}
const shot = (page, name, opts = {}) => page.screenshot({ path: `${OUT}/${name}.png`, ...opts });

const browser = await chromium.launch();
try {
  // 1. Program manager: the board under the service's rules.
  {
    const { ctx, page } = await ctxPage(browser);
    await signIn(page, "program", null, "P");
    say(`PM signed in as: ${await page.locator("button.rv-me strong").innerText()}`);
    await page.getByRole("tab", { name: /^Deliverables/ }).click();
    await wait(page, 800);
    say(`PM board: + disabled=${await page.locator(".kb-add").isDisabled()} · proposed note="${await page.locator('[data-col="PROPOSED"] .kb-empty').innerText()}" · movable cards=${await page.locator(".kb-card[data-movable]").count()} · Review flag=${await page.locator(".kb-flag").count()}`);
    await page.getByRole("button", { name: /^C-04 / }).click();
    await wait(page, 600);
    say(`PM C-04 panel: Approve disabled=${await page.getByRole("button", { name: "Approve", exact: true }).isDisabled()} · note="${await page.locator(".kb-panel .kb-note").first().innerText()}"`);
    await page.locator(".kb").screenshot({ path: `${OUT}/01-pm-board-panel.png` });
    // File a budget request as the program manager (what main's What-if request does), for leadership below.
    const req = await page.evaluate(async () => {
      const r = await fetch("/api/projects/LI-0001/budget-requests", { method: "POST", headers: { "Content-Type": "application/json", "X-Ripple-Actor": "USR-001" }, body: JSON.stringify({ note: "Test request (connected-mode check)" }) });
      return r.status + " " + (await r.text());
    });
    say(`PM budget request via API: ${req}`);
    await ctx.close();
  }
  // 2. Team manager (Merchandising): stage moves, time off, add person.
  {
    const { ctx, page } = await ctxPage(browser);
    await signIn(page, "team", "Merchandising", "M");
    const tiles = await page.locator(".td-grid .rv-tile").allInnerTexts();
    say(`Team page tiles: ${tiles.map((t) => t.split("\n").slice(0, 3).join(" ")).join(" | ")}`);
    await shot(page, "02-team-top");
    // Start C-18 (accepted → in progress) from Due next.
    await page.locator(".rv-mini button", { hasText: "Launch merchandising rules" }).click();
    await wait(page, 500);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    say(`Team Start C-18: ${(await toasts(page)).join(" / ")}`);
    // Mark C-15 delivered at 6 of 14: the service refuses.
    await page.locator(".rv-mini button", { hasText: "Taxonomy" }).click();
    await wait(page, 500);
    await page.getByRole("button", { name: "Mark delivered", exact: true }).click();
    say(`Team Mark delivered C-15: ${(await toasts(page)).join(" / ")}`);
    await page.keyboard.press("Escape");
    await wait(page, 400);
    // Time off for Tara, 15–19 Mar, then the same dates again.
    for (const attempt of ["first", "overlapping"]) {
      await page.locator(".rv-member", { hasText: "Tara Iyer" }).getByRole("button", { name: "Calendar" }).click();
      await wait(page, 600);
      await page.getByRole("button", { name: /Next month/ }).click().catch(() => {});
      await page.getByRole("button", { name: /Previous month/ }).click().catch(() => {});
      await page.locator(".rv-cal-foot").getByRole("button", { name: /Log time off/ }).click();
      await page.getByRole("gridcell", { name: /^Monday, Mar 15:/ }).click();
      await page.getByRole("gridcell", { name: /^Friday, Mar 19:/ }).click();
      await page.locator(".rv-cal-foot").getByRole("button", { name: "Save", exact: true }).click();
      say(`Team time off (${attempt}): ${(await toasts(page)).join(" / ")}`);
      if (attempt === "first") await shot(page, "03-team-calendar-after-pto");
      await page.keyboard.press("Escape");
      await wait(page, 500);
    }
    // Add a person.
    await page.getByRole("button", { name: "Add person" }).first().click();
    await wait(page, 400);
    await page.getByPlaceholder("Full name").fill("Test Person");
    await page.getByPlaceholder("Job title").fill("Search Engineer");
    await page.getByRole("button", { name: "Add to team" }).click();
    say(`Team add person: ${(await toasts(page)).join(" / ")} · saved screen="${(await page.locator(".rv-saved .rv-dialog-title, .rv-saved h2").first().innerText().catch(() => "none"))}"`);
    await page.getByRole("button", { name: "Done", exact: true }).click().catch(() => {});
    await wait(page, 500);
    say(`Team people now: ${await page.locator(".rv-member").count()} cards · Tara: ${(await page.locator(".rv-member", { hasText: "Tara Iyer" }).locator(".rv-hours").innerText()).replace(/\s+/g, " ")}`);
    await shot(page, "04-team-after", { fullPage: true });
    await ctx.close();
  }
  // 3. Program manager again: what reached them.
  {
    const { ctx, page } = await ctxPage(browser);
    await signIn(page, "program", null, "P");
    await page.getByRole("tab", { name: /^Deliverables/ }).click();
    await wait(page, 800);
    const inProg = await page.locator('[data-col="IN_PROGRESS"] .kb-card').allInnerTexts();
    say(`PM board after: C-18 in progress=${inProg.some((t) => t.includes("C-18"))}`);
    await page.getByRole("button", { name: /^Inbox/ }).first().click();
    await wait(page, 900);
    const inbox = await page.locator("main, .content").first().innerText();
    say(`PM inbox mentions Tara's time off=${/Tara Iyer is away/.test(inbox)}`);
    await shot(page, "05-pm-inbox");
    await ctx.close();
  }
  // 4. Leadership: the service's two answers, and the decision.
  {
    const { ctx, page } = await ctxPage(browser);
    await signIn(page, "leadership", null, "L");
    const answers = await page.locator(".ld-answer").allInnerTexts();
    say(`Leadership answers: ${answers.map((a) => a.replace(/\s+/g, " ")).join(" || ")}`);
    say(`Leadership breakdown options: ${(await page.locator('[aria-label="Break down by"] button').allInnerTexts()).join(", ")} · basis toggle=${await page.locator('[aria-label="Basis"]').count()} · weekly="${(await page.locator(".ld-hist header").innerText()).replace(/\s+/g, " ")}"`);
    await shot(page, "06-lead-top");
    const approve = page.locator(".ld-decision").getByRole("button", { name: "Approve", exact: true });
    if (await approve.count()) {
      await approve.first().click();
      say(`Leadership approve: ${(await toasts(page)).join(" / ")}`);
      say(`Leadership budget after: ${(await page.locator(".ld-answer").first().innerText()).replace(/\s+/g, " ")}`);
    } else say("Leadership: no pending decision shown");
    await shot(page, "07-lead-after", { fullPage: true });
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.writeFileSync(`${OUT}/results.txt`, out.join("\n") + "\n");
}
