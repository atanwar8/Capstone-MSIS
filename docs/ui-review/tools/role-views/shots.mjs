// Role views review (1 Oct 2026): every screen of codex/role-views-polish on :5188,
// signed in through the sign-in page as each role would. Read-only: nothing is saved
// except what the steps below click (in a fresh browser context each time).
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.argv[3] || "http://127.0.0.1:5188/";
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const log = [];

async function ctxPage(browser, width = 1440, height = 900) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log.push(`pageerror: ${e}`));
  page.on("console", (m) => m.type() === "error" && log.push(`console: ${m.text()}`));
  return { ctx, page };
}
async function signIn(page, role, dept, password) {
  await page.goto(BASE + "#/" + role, { waitUntil: "networkidle" });
  await wait(page, 400);
  if (dept) await page.getByRole("radio", { name: new RegExp("^" + dept) }).click();
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await wait(page, 1200);
}
const shot = (page, name, opts = {}) => page.screenshot({ path: `${OUT}/${name}.png`, ...opts });

const browser = await chromium.launch();
try {
  // Sign-in page, program manager and team manager states.
  {
    const { ctx, page } = await ctxPage(browser);
    await page.goto(BASE, { waitUntil: "networkidle" });
    await wait(page, 600);
    await shot(page, "01-signin-program");
    await page.locator("label.rv-role", { hasText: "Team manager" }).click();
    await wait(page, 300);
    await shot(page, "02-signin-team");
    await page.getByPlaceholder("Enter your password").fill("X");
    await page.getByRole("button", { name: /^Sign in/ }).click();
    await wait(page, 200);
    await shot(page, "03-signin-team-wrong-password");
    await ctx.close();
  }
  // Program manager: overview, the board, a card's panel, the new deliverable dialog.
  {
    const { ctx, page } = await ctxPage(browser);
    await signIn(page, "program", null, "P");
    await shot(page, "10-pm-overview");
    await page.getByRole("tab", { name: /^Deliverables/ }).click();
    await wait(page, 600);
    await shot(page, "11-pm-board", { fullPage: true });
    await page.locator(".kb").screenshot({ path: `${OUT}/12-pm-board-only.png` });
    await page.locator('[data-card="CMT-0004"]').click().catch(async () => page.getByRole("button", { name: /^C-04 / }).click());
    await wait(page, 700);
    await page.locator(".kb").screenshot({ path: `${OUT}/13-pm-board-panel-C04.png` });
    await page.locator(".kb-panel").screenshot({ path: `${OUT}/14-pm-panel-C04.png` });
    await page.keyboard.press("Escape");
    await wait(page, 300);
    await page.getByRole("button", { name: "New deliverable" }).first().click();
    await wait(page, 600);
    await shot(page, "15-pm-new-deliverable");
    await page.keyboard.press("Escape");
    await wait(page, 300);
    // The rest of the program manager's workspace on this branch, for comparison with main.
    for (const [tab, name] of [["Workload", "16-pm-workload"], ["Timeline", "17-pm-timeline"], ["Dependencies", "18-pm-dependencies"]]) {
      await page.getByRole("tab", { name: new RegExp("^" + tab) }).click();
      await wait(page, 700);
      await shot(page, name);
    }
    await page.locator("button.rv-me").click();
    await wait(page, 400);
    await shot(page, "19-pm-account-menu");
    await ctx.close();
  }
  // Team manager (Merchandising): the page, a person's profile tabs, add person, a deliverable.
  {
    const { ctx, page } = await ctxPage(browser);
    await page.goto(BASE + "#/team", { waitUntil: "networkidle" });
    await signIn(page, "team", "Merchandising", "M");
    await shot(page, "20-team-top");
    await shot(page, "21-team-full", { fullPage: true });
    await page.locator(".rv-member-id").first().click();
    await wait(page, 700);
    await shot(page, "22-team-profile-overview");
    await page.getByRole("tab", { name: "Calendar" }).click();
    await wait(page, 500);
    await shot(page, "23-team-profile-calendar");
    await page.getByRole("button", { name: /Log time off/ }).last().click();
    await wait(page, 400);
    await shot(page, "24-team-profile-log-time-off");
    await page.getByRole("tab", { name: "Reporting line" }).click();
    await wait(page, 500);
    await shot(page, "25-team-profile-reporting");
    await page.keyboard.press("Escape");
    await wait(page, 400);
    await page.getByRole("button", { name: "Add person" }).first().click();
    await wait(page, 500);
    await shot(page, "26-team-add-person");
    await page.keyboard.press("Escape");
    await wait(page, 400);
    const due = page.locator(".rv-mini button").first();
    if (await due.count()) {
      await due.click();
      await wait(page, 500);
      await shot(page, "27-team-deliverable");
      await page.keyboard.press("Escape");
      await wait(page, 300);
    }
    await page.locator("button.rv-me").click();
    await wait(page, 400);
    await shot(page, "28-team-account-menu");
    await ctx.close();
  }
  // Leadership: the page and the budget dialog.
  {
    const { ctx, page } = await ctxPage(browser);
    await signIn(page, "leadership", null, "L");
    await shot(page, "30-lead-top");
    await shot(page, "31-lead-full", { fullPage: true });
    const approve = page.getByRole("button", { name: /Approve budget|Revise/ });
    if (await approve.count()) {
      await approve.first().click();
      await wait(page, 500);
      await shot(page, "32-lead-budget-dialog");
      await page.keyboard.press("Escape");
    } else log.push("leadership: no Approve budget button for the first account");
    await ctx.close();
  }
  // Phone width: the synthetic-data marker and the account control on each view.
  for (const [role, dept, pw, name] of [["team", "Merchandising", "M", "40-phone-team"], ["leadership", null, "L", "41-phone-lead"], ["program", null, "P", "42-phone-pm"]]) {
    const { ctx, page } = await ctxPage(browser, 390, 844);
    await page.goto(BASE + "#/" + role, { waitUntil: "networkidle" });
    await shot(page, name.replace("phone", "phone-signin"));
    await signIn(page, role, dept, pw);
    await shot(page, name);
    const marker = await page.locator(".rv-synthetic, .snapshot-label, text=Synthetic").first().isVisible().catch(() => false);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    log.push(`${name}: synthetic marker visible=${marker} · horizontal overflow ${overflow}px`);
    await ctx.close();
  }
} finally {
  await browser.close();
  console.log(log.join("\n") || "no errors");
  console.log(fs.readdirSync(OUT).sort().join("\n"));
}
