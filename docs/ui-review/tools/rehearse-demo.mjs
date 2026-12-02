// rehearse-demo.mjs — runs the PHP security patch demo (docs/demo/php-patch-demo.md)
// end to end against a LOCAL Ripple build, checks what each step should show,
// and saves a screenshot at every checkpoint. Round 13 (19 Nov 2026) used it to
// run the identical demo on variant A (codex/ui-polish) and B (codex/ripple-clarity)
// and compare them; the team can run it before a presentation to prove the build.
//
// Never point it at the live site: it creates a project, records time off and
// applies a scenario, which changes the data (AGENTS.md, Resetting the live data).
//
// Usage, from ripple-ui/ (so `playwright` resolves), with the API and UI running
// on a freshly reset database (python -m app.cli reset). It ends by resetting the
// LOCAL database again (python -m app.cli reset-demo) and checking the browser:
//   node ../docs/ui-review/tools/rehearse-demo.mjs --base http://127.0.0.1:5174 --out /tmp/demo-A
//
// It prints one line per check ("PASS"/"FAIL" and what it saw) and a summary,
// and exits 1 when a check fails. Variant A predates some fixes, so where A
// cannot follow the simple steps the script notes it and takes the old route
// (the "recovered" lines), so both runs reach the same end state.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i > 0 ? process.argv[i + 1] : d;
};
const BASE = arg("base", "http://127.0.0.1:5174");
const OUT = arg("out", "demo-shots");
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, saw) => {
  results.push({ name, ok, saw });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${saw !== undefined ? `  — ${saw}` : ""}`);
};
const note = (text) => {
  results.push({ name: text, ok: true, note: true });
  console.log(`NOTE  ${text}`);
};

// --chrome <path> runs a Chromium already on disk when Playwright's own build
// is not downloaded (for example ~/Library/Caches/ms-playwright/…/chrome-headless-shell).
const browser = await chromium.launch(arg("chrome") ? { executablePath: arg("chrome") } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let shot = 0;
const snap = async (name) => {
  shot++;
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, `${String(shot).padStart(2, "0")}-${name}.png`) });
};
const text = (sel) => page.locator(sel).first().innerText().catch(() => "");
const toasts = () => page.locator("[data-sonner-toast]").allInnerTexts();

async function signOut() {
  await page.locator('[aria-label^="Your profile"]').first().click();
  await page.getByText("Sign out", { exact: true }).last().click();
  await page.waitForTimeout(800);
}
/** Signs in the way the steps say: role card, Filter (if given), password, Enter. */
async function signIn(role, filter) {
  await page.locator("label.rv-role", { hasText: role }).click();
  if (filter) await page.getByLabel("Filter people").fill(filter);
  await page.getByPlaceholder("Enter your password").fill("demo");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  return (await page.locator('[aria-label^="Your profile"]').first().getAttribute("aria-label")) || "";
}
const nav = (label) => page.locator(".nav-item", { hasText: label }).first().click();
const hasSidebar = async () => (await page.locator(".rv-nav").count()) > 0;

// ---------------------------------------------------------------- start clean
await page.goto(BASE + "/#/");
await page.evaluate(() => {
  Object.keys(localStorage).filter((k) => k.startsWith("ripple")).forEach((k) => localStorage.removeItem(k));
  sessionStorage.clear();
});
await page.goto(BASE + "/#/");
await page.waitForTimeout(1500);

// ---------------------------------------------------------------- Program manager, part 1
await signIn("Program manager");
const attn0 = await text(".nav-item:has-text('Attention items') .count");
check("Baseline: Attention items shows 9", attn0.trim() === "9", attn0.trim());
await snap("hub");
await nav("Product launch");
await page.waitForTimeout(1200);
await snap("overview");
await page.locator(".readiness").first().screenshot({ path: path.join(OUT, `${String(++shot).padStart(2, "0")}-team-progress.png`) });
const brief = await text(".heading-brief");
note(`Overview briefing: ${brief || "(none on this variant)"}`);
const why = await page.locator(".status-why small").allInnerTexts();
note(`Team progress reasons shown: ${why.length}`);

await page.getByRole("tab", { name: "Dependencies" }).click();
await page.locator("button", { hasText: /^Map$/ }).first().click();
await page.waitForTimeout(1200);
await page.locator(".react-flow__node", { hasText: "Platform" }).first().hover();
await page.waitForTimeout(600);
await snap("map-hover-platform");
note(`Map caption on Platform: ${(await text(".flow-ripple")).replace(/\n/g, " ") || "(none on this variant)"}`);
await page.mouse.move(5, 5);

await nav("Build new project");
await page.waitForTimeout(800);
await page.getByPlaceholder("e.g. Summer assortment launch").fill("PHP security patch");
await page.locator("label", { hasText: "Launch target" }).locator("input").fill("2026-12-21");
for (const t of ["security", "platform", "experience", "qa"]) {
  await page.selectOption('select[aria-label="Team to add"]', t);
  await page.getByRole("button", { name: "Add team", exact: true }).click();
  await page.waitForTimeout(200);
}
const connect = async (a, b) => {
  await page.getByRole("button", { name: `Connect ${a} to a downstream team` }).click();
  await page.locator(".builder-node", { hasText: b }).locator("div").first().click();
  await page.waitForTimeout(200);
};
await connect("Security", "Platform");
await connect("Security", "Experience");
await connect("Platform", "Q&A");
await connect("Experience", "Q&A");
const qa = await page.locator(".builder-node", { hasText: "Q&A" }).innerText();
check("Builder: Q&A has 2 upstream handoffs", /2 upstream/.test(qa), qa.match(/\d+ upstream · \d+ downstream/)?.[0]);
await snap("builder");
await page.getByRole("button", { name: "Create project" }).click();
await page.waitForTimeout(2500);
const target = await text(".header-metrics .metric");
check("Patch project opens on target", /On target/.test(target), target.replace(/\n/g, " | "));
await snap("patch-created");
await signOut();

// ---------------------------------------------------------------- Employee
let who = await signIn("Employee", "Bruno");
check('Sign-in: Filter "Bruno" + Enter signs in as Bruno Almeida', /Bruno Almeida/.test(who), who);
if (!/Bruno Almeida/.test(who)) {
  await signOut();
  await page.locator("label.rv-role", { hasText: "Employee" }).click();
  await page.getByLabel("Filter people").fill("Bruno");
  await page.locator(".rv-account", { hasText: "Bruno Almeida" }).click();
  await page.getByPlaceholder("Enter your password").fill("demo");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  note("recovered: clicked Bruno's row explicitly (old route)");
}
if (await hasSidebar()) await nav("Time off");
const form = page.locator(".employee-timeoff");
await form.locator("label", { hasText: "From" }).locator("input").fill("2026-12-07");
await form.locator("label", { hasText: "To" }).locator("input").fill("2026-12-08");
await form.locator("label", { hasText: "Note" }).locator("input").fill("Recovery days after the weekend patch rollout");
await form.getByRole("button", { name: "Request time off" }).click();
await page.waitForTimeout(800);
check("Employee: request sent to Grace Kim", (await toasts()).some((t) => /Request sent to Grace Kim/.test(t)));
await snap("employee-timeoff");
await signOut();

// ---------------------------------------------------------------- Team manager
// The trap of the 18 Nov demo: Grace Kim has two rows; take the FIRST (Experience).
await page.locator("label.rv-role", { hasText: "Team manager" }).click();
await page.locator(".rv-account", { hasText: "Grace Kim" }).first().click();
await page.getByPlaceholder("Enter your password").fill("demo");
await page.keyboard.press("Enter");
await page.waitForTimeout(1500);
const seen = (await page.locator(".tm-request", { hasText: "Bruno Almeida" }).count()) > 0;
check("Team manager on her Experience row sees Bruno's (Platform) request", seen);
await snap("tm-experience-row");
if (!seen) {
  await signOut();
  who = await signIn("Team manager", "Platform");
  note(`recovered: signed in again on the Platform row (${who})`);
  if (!(await page.locator(".tm-request", { hasText: "Bruno Almeida" }).count())) {
    await signOut();
    await page.locator("label.rv-role", { hasText: "Team manager" }).click();
    await page.locator(".rv-account", { hasText: /·\s*Platform\s*$/ }).filter({ hasText: "Grace Kim" }).click();
    await page.getByPlaceholder("Enter your password").fill("demo");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    note("recovered: clicked Grace Kim · Platform explicitly");
  }
}
await page.locator(".tm-request", { hasText: "Bruno Almeida" }).getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(1500);
check("Team manager: Bruno's time off approved", (await toasts()).some((t) => /Approved: Bruno Almeida/.test(t)));
if (await hasSidebar()) {
  await nav("Platform");
  await nav("People");
}
await page.waitForTimeout(500);
await page.locator("tr", { hasText: "Zoe Bennett" }).getByRole("button", { name: "Edit schedule" }).click();
const dlg = page.getByRole("dialog");
await dlg.locator("label", { hasText: "From" }).locator("input").fill("2026-11-23");
await dlg.locator("label", { hasText: "To" }).locator("input").fill("2026-12-04");
await dlg.getByRole("combobox").first().click();
await page.getByRole("option", { name: "Other" }).click();
await dlg.getByRole("button", { name: "Save" }).click();
await page.waitForTimeout(1500);
check("Team manager: Zoe recorded away Nov 23 – Dec 4", (await toasts()).some((t) => /Away recorded for Zoe Bennett/.test(t)));
await snap("tm-people");
await signOut();

// ---------------------------------------------------------------- Program manager, part 2
await signIn("Program manager");
await nav("Attention items");
await page.waitForTimeout(1200);
// 19 Nov 2026 (backend services/absence.py): Zoe's absence moves the forecast by
// itself, and the alert says so.
const ZOE_ALERT = "Zoe Bennett is away: go-live moves to Jan 15";
const zoeVisible = (await page.getByText(ZOE_ALERT).count()) > 0;
// Attention items reads the last project opened (here the new patch project).
note(`Attention items after sign-in shows Zoe's clash at once: ${zoeVisible ? "yes" : "no"}`);
await snap("attention-after-signin");
if (!zoeVisible) {
  if (await page.locator(".inbox-projects").count()) {
    await page.locator(".inbox-projects button", { hasText: "Product launch" }).click();
    note("used the project switch on Attention items");
  } else {
    await nav("Product launch");
    await nav("Attention items");
    note("recovered: opened Product launch first, then Attention items (old route)");
  }
  await page.waitForTimeout(1200);
}
const zoeRow = page.locator("main div", { hasText: ZOE_ALERT }).last();
check("Zoe's clash is listed for Product launch", (await page.getByText(ZOE_ALERT).count()) > 0);
note(`Clash detail: ${(await page.getByText(/working days/).first().innerText().catch(() => "")).slice(0, 140)}`);
await snap("attention-launch");
await page
  .locator(`main *:has(> *:text-is('${ZOE_ALERT}'))`)
  .first()
  .locator("xpath=ancestor::*[.//button[normalize-space()='Acknowledge']][1]")
  .getByRole("button", { name: "Acknowledge" })
  .first()
  .click()
  .catch(() => note("could not find Acknowledge beside the clash"));
void zoeRow;

await nav("Product launch");
await page.waitForTimeout(800);
await page.getByRole("tab", { name: "Assistant" }).click();
await page.waitForTimeout(1500);
// 20 Nov 2026: the top recommendation for Zoe's weeks, whoever it is. Since the Search
// refresh's brief is delivered on 20 Nov (seeds/project_b.json), Ben Carter is free 23 Nov -
// 4 Dec and can rank above Jonas Berg; the rule (staffing.ts) decides, the rehearsal follows.
const zoeCard = page.locator(".assistant-over", { hasText: "Zoe Bennett" }).first();
const top = zoeCard.locator(".assistant-candidate").first();
const topName = ((await top.innerText().catch(() => "")).split("\n").find((l) => / /.test(l) && !/·/.test(l)) || "").trim();
await top.getByRole("button", { name: "Request person" }).click();
await page.waitForTimeout(800);
check(`Assistant: cover requested for Zoe from the top recommendation (${topName})`,
  !!topName && (await toasts()).some((t) => new RegExp(`Request sent to .+: ${topName}`).test(t)), (await toasts()).join(" | "));

await page.getByRole("button", { name: "What-if scenario" }).click();
await page.waitForTimeout(800);
const sheet = page.getByRole("dialog");
await sheet.getByRole("combobox").first().click();
await page.getByRole("option", { name: /C-21/ }).click();
await page.waitForTimeout(500);
await sheet.locator('input[type="date"]').fill("2026-12-18");
await page.waitForTimeout(2000);
const launchA = await sheet.locator(".scenario-stats").innerText();
check("What-if C-21 → Dec 18: go-live Jan 18", /Jan 18/.test(launchA), launchA.replace(/\n/g, " "));
await snap("whatif-apr2");
// The impact list under the numbers: "The ripple" on B, "Downstream impact" on A.
await sheet.getByRole("heading", { name: /The ripple|Downstream impact/ }).scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await sheet.getByRole("heading", { name: /The ripple|Downstream impact/ }).evaluate((h) => h.scrollIntoView({ block: "start" }));
await snap("whatif-apr2-impact");
await sheet.locator('input[type="date"]').fill("2026-12-10");
await page.waitForTimeout(2000);
const launchB = await sheet.locator(".scenario-stats").innerText();
check("What-if C-21 → Dec 10: go-live holds Jan 8", /Jan 8/.test(launchB.split("Launch forecast")[1] || ""), launchB.replace(/\n/g, " "));
await snap("whatif-mar26");
await sheet.getByRole("button", { name: "Apply forecast" }).click();
await page.waitForTimeout(2500);
check("Apply: 3 forecasts moved", (await toasts()).some((t) => /3 forecasts moved/.test(t)));
await snap("applied");

// ---------------------------------------------------------------- The manual reset (19 Nov 2026)
// The app has no reset button any more (product owner, 19 Nov 2026): the demo is
// reset on the database by hand (python -m app.cli reset-demo; on the live site
// --cloud, docs/runbooks/reset-supabase.md). Here the LOCAL database is reset
// with the same command (never --cloud), then the page is reloaded: the browser
// must forget Bruno's request and the staffing card by itself (src/reseed.js),
// and the screens must be back at the starting point. Skipped with --no-reset.
if (!process.argv.includes("--no-reset")) {
  const { execFileSync } = await import("node:child_process");
  const backend = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../backend");
  // 1 Dec 2026: time-off and staffing requests are tables of the service, so the
  // reset itself puts them back: the seeded PTO request waiting, no staffing request.
  const kept = () => page.evaluate(async () => {
    const h = { "X-Ripple-Actor": "USR-001" };
    const t = await (await fetch("/api/time-off", { headers: h })).json(),
      st = await (await fetch("/api/staffing-requests", { headers: h })).json();
    return `${t.filter((r) => r.state !== "PENDING").length + t.length - 1}+${st.length}`;
  });
  const before = await kept();
  execFileSync(path.join(backend, ".venv/bin/python"), ["-m", "app.cli", "reset-demo"], { cwd: backend, stdio: "pipe" });
  await page.reload();
  await page.waitForLoadState("load");
  await page.waitForTimeout(4000);
  const after = await kept();
  check("Manual reset: requests back to the seed (one PTO waiting, no staffing)", after === "0+0", `time off beyond the seed + staffing: ${before} → ${after}`);
  const attnAfter = (await text(".nav-item:has-text('Attention items') .count")).trim();
  const tiles = await page.locator(".nav-item", { hasText: "PHP security patch" }).count();
  check("Manual reset: back to the starting point (no patch project, Attention items 9)", tiles === 0 && attnAfter === "9", `patch project shown: ${tiles}, attention ${attnAfter}`);
  await snap("after-manual-reset");
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.filter((r) => !r.note && r.ok).length} passed, ${failed.length} failed · screenshots in ${OUT}`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
