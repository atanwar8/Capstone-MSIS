// rehearse-ripple.mjs — runs the whole demo (docs/demo/ripple-demo.md), 20 Nov 2026, against a
// LOCAL Ripple build only; it checks what each step should show and saves a screenshot at
// every checkpoint. Part 1: someone moves from the Search refresh to the launch, the refresh
// ripples, the Assistant names who to request, the refresh comes back. Part 2: someone takes
// PTO during the launch, the launch ripples, cover brings it back.
//
// The story: Will Hastings (Experience) works half on the launch's storefront change and
// half on the refresh's filter panel. Maya Thompson previews moving all his refresh hours to
// the launch (What-if, Move someone): the refresh's go-live slips to 15 Mar, the launch does
// not move. Grace Kim, his manager, makes the move (Team page, People, Move). Maya sees the
// refresh 17 days late with the reason, the filter panel waiting in Dependencies, and the
// Assistant recommending Yusuf Kaya; she requests him, Grace approves, the refresh is back.
//
// Usage, from ripple-ui/ (so `playwright` resolves), with the API and UI running on a
// freshly reset local database (python -m app.cli reset-demo):
//   node ../docs/ui-review/tools/rehearse-ripple.mjs --base http://127.0.0.1:5174 --out /tmp/ripple
// --chrome <path> runs a Chromium already on disk. It ends by resetting the LOCAL database
// (python -m app.cli reset-demo, never --cloud). Exits 1 when a check fails.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i > 0 ? process.argv[i + 1] : d;
};
const BASE = arg("base", "http://127.0.0.1:5174");
const OUT = arg("out", "ripple-shots");
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, saw) => {
  results.push({ name, ok, saw });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${saw !== undefined ? `  — ${saw}` : ""}`);
};
const browser = await chromium.launch(arg("chrome") ? { executablePath: arg("chrome") } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let shot = 0;
const snap = async (name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, `${String(++shot).padStart(2, "0")}-${name}.png`) });
};
const text = (sel) => page.locator(sel).first().innerText().catch(() => "");
const toasts = () => page.locator("[data-sonner-toast]").allInnerTexts();
const card = async () => (await text(".header-metrics .metric")).replace(/\n/g, " | ");
async function signOut() {
  await page.locator('[aria-label^="Your profile"]').first().click();
  await page.getByText("Sign out", { exact: true }).last().click();
  await page.waitForTimeout(800);
}
async function signIn(role, filter) {
  await page.locator("label.rv-role", { hasText: role }).click();
  if (filter) await page.getByLabel("Filter people").fill(filter);
  await page.getByPlaceholder("Enter your password").fill("demo");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  return (await page.locator('[aria-label^="Your profile"]').first().getAttribute("aria-label")) || "";
}
const nav = (label) => page.locator(".nav-item", { hasText: label }).first().click();
const pick = async (combo, name) => {
  await combo.click();
  await page.getByRole("option", { name, exact: true }).click();
};

// ---------------------------------------------------------------- start clean
await page.goto(BASE + "/#/");
await page.evaluate(() => {
  Object.keys(localStorage).filter((k) => k.startsWith("ripple")).forEach((k) => localStorage.removeItem(k));
  sessionStorage.clear();
});
await page.goto(BASE + "/#/");
await page.waitForTimeout(1500);

// ---------------------------------------------------------------- Maya: the two projects
let who = await signIn("Program manager");
check("Program manager signs in as Maya Thompson", /Maya Thompson/.test(who), who);
const tiles = (await page.locator(".project-tile").allInnerTexts()).map((t) => t.replace(/\n/g, " | "));
const refreshTile = tiles.find((t) => /Search refresh/.test(t)) || "";
check("Hub: both projects on target; the refresh under way (10 %, 1 of 10)",
  tiles.every((t) => /On target/.test(t)) && /10%/.test(refreshTile) && /1 of 10/.test(refreshTile), refreshTile);
await snap("hub");
await nav("Search refresh");
await page.waitForTimeout(1200);
let c = await card();
check("Refresh card: Feb 26, 2027 · On target", /Feb 26, 2027/.test(c) && /On target/.test(c), c);

// What-if: Move someone (preview only).
await page.getByRole("button", { name: "What-if scenario" }).click();
await page.waitForTimeout(800);
await page.getByRole("radio", { name: "Move someone" }).click();
const sheet = page.locator(".detail-sheet");
await pick(sheet.getByRole("combobox").first(), "Will Hastings");
await page.waitForTimeout(2500);
let head = await text(".scenario-headline");
check("What-if: the refresh's go-live slips 17 days, to Mar 15; the launch does not change",
  /go-live slips 17 days, to Mar 15/.test(head) && /Product launch does not change/.test(head), head);
await snap("whatif-move");
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
check("A What-if changes nothing: still On target", /On target/.test(await card()), await card());
await signOut();

// ---------------------------------------------------------------- Grace: the move, for real
who = await signIn("Team manager", "Experience");
check('Filter "Experience" signs in as Grace Kim (one row for her two teams)', /Grace Kim/.test(who), who);
await page.locator(".rv-nav .nav-item", { hasText: "People" }).first().click();
await page.waitForTimeout(800);
await page.locator("tr", { hasText: "Will Hastings" }).getByRole("button", { name: "Move" }).click();
const dlg = page.getByRole("dialog");
await pick(dlg.getByRole("combobox").first(), "Search refresh");
await page.waitForTimeout(300);
const dlgText = (await dlg.innerText()).replace(/\n/g, " | ");
check("Move dialog: Search refresh → Product launch, Nov 23 – Dec 31, all hours",
  /Product launch/.test(dlgText) && (await dlg.locator('input[type="date"]').first().inputValue()) === "2026-11-23" &&
  (await dlg.locator('input[type="date"]').nth(1).inputValue()) === "2026-12-31", dlgText.slice(0, 160));
await snap("tm-move-dialog");
await dlg.getByRole("button", { name: "Move hours" }).click();
await page.waitForTimeout(2500);
check("Team manager: Search refresh go-live moves to Mar 15",
  (await toasts()).some((t) => /Will Hastings moved to Product launch, Nov 23 – Dec 31\. Search refresh go-live moves to Mar 15/.test(t)),
  (await toasts()).join(" | "));
await snap("tm-moved");
// 2 Dec 2026: switching team manager from the account menu, without signing out.
await page.locator('[aria-label^="Your profile"]').first().click();
await page.getByPlaceholder("Find a team manager").fill("Rahul");
await page.getByRole("option", { name: /^Rahul Menon/ }).first().click();
await page.waitForTimeout(2000);
const switched = (await page.locator('[aria-label^="Your profile"]').first().getAttribute("aria-label")) || "",
  switchedTeam = await page.locator(".rv-pagehead h1").innerText().catch(() => "");
check("Account menu: Switch team manager to Rahul Menon, no sign-out", /Rahul Menon/.test(switched) && /Search team/.test(switchedTeam), `${switched} · ${switchedTeam}`);
// 4 Dec 2026: the same menu switches role too (kit.tsx PersonSwitcher): the
// Program manager tab, then Maya, opens her workspace without the sign-in page.
await page.locator('[aria-label^="Your profile"]').first().click();
await page.getByRole("radio", { name: "Program manager" }).click();
await page.getByRole("option", { name: /^Maya Thompson/ }).first().click();
await page.waitForTimeout(2500);
const crossed = (await page.locator('[aria-label^="Your profile"]').first().getAttribute("aria-label")) || "";
check("Account menu: Switch to Program manager, Maya Thompson, no sign-out",
  /Maya Thompson/.test(crossed) && (await page.evaluate(() => location.hash)) === "#/program", `${crossed} · ${await page.evaluate(() => location.hash)}`);
await signOut();

// ---------------------------------------------------------------- Maya: the ripple, and the fix
await signIn("Program manager");
await page.waitForTimeout(800);
const bell = await page.evaluate(async () => {
  const r = await fetch("/api/notifications", { headers: { "X-Ripple-Actor": "USR-001" } });
  return (await r.json()).map((n) => n.title);
});
check("Alert: Will Hastings moved to Product launch: go-live moves to Mar 15",
  bell.includes("Will Hastings moved to Product launch: go-live moves to Mar 15"), bell.slice(0, 2).join(" | "));
await nav("Search refresh");
await page.waitForTimeout(1200);
c = await card();
check("Refresh card: 17d late · Forecast Mar 15 · Will Hastings moved off, was Feb 26",
  /17d late/.test(c) && /Forecast Mar 15 · Will Hastings moved off, was Feb 26/.test(c), c);
await snap("refresh-late");
await page.getByRole("tab", { name: "Dependencies" }).click();
await page.waitForTimeout(800);
await pick(page.locator(".dep-filters").getByRole("combobox").nth(1), "Waiting on someone");
await page.waitForTimeout(500);
// 1 Dec 2026 (h86): one line per link; the alert pill names who it waits for, its
// tooltip carries the hours, and the date carries a red +Nd chip.
const b06 = page.locator(".dep-report tr", { hasText: "B-06" }).filter({ hasText: "B-08" }).first();
const rowB06 = (await b06.innerText().catch(() => "")).replace(/\n/g, " | ");
const tipB06 = (await b06.locator(".alert-pill").first().getAttribute("title").catch(() => "")) || "";
check("Dependencies: B-06 Feb 9 +40d · Will Hastings moved off (108 h waiting) · needed by B-08",
  /Feb 9/.test(rowB06) && /\+40d/.test(rowB06) && /Will Hastings moved off/.test(rowB06) && /needed by/.test(rowB06) &&
  /Will Hastings moved off · 108 h waiting/.test(tipB06), `${rowB06.slice(0, 200)} [${tipB06}]`);
await snap("dependencies-waiting");
await page.getByRole("tab", { name: "Assistant" }).click();
await page.waitForTimeout(1200);
await page.keyboard.press("Escape");
const left = page.locator(".assistant-over", { hasText: "Moved to Product launch" });
const leftText = (await left.innerText().catch(() => "")).replace(/\n/g, " | ");
check("Assistant: Work left by a move · Will Hastings · 108h on B-06 wait", /108h on B-06 wait/.test(leftText), leftText.slice(0, 140));
const yusuf = left.locator(".assistant-candidate", { hasText: "Yusuf Kaya" });
check("Assistant: Yusuf Kaya takes 92h in 5 of 6 weeks", /takes 92h in 5 of 6 weeks/.test(await yusuf.innerText().catch(() => "")));
await yusuf.getByRole("button", { name: "Request person" }).click();
await page.waitForTimeout(1200);
check("Request sent to Grace Kim: Yusuf Kaya, 92h over 5 weeks",
  (await toasts()).some((t) => /Request sent to Grace Kim: Yusuf Kaya, 92h over 5 weeks/.test(t)), (await toasts()).join(" | "));
await snap("assistant-request");
await signOut();

// ---------------------------------------------------------------- Grace approves
await signIn("Team manager", "Experience");
const req = page.locator(".tm-request", { hasText: "Yusuf Kaya" });
check("Team manager sees: covering Will Hastings, who moved to Product launch",
  /who moved to Product launch those weeks/.test(await req.innerText().catch(() => "")));
await req.getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(3000);
check("Team manager: Yusuf approved over 5 weeks",
  (await toasts()).some((t) => /Approved: Yusuf Kaya joins Search refresh over 5 weeks/.test(t)), (await toasts()).join(" | "));
await snap("tm-approved-cover");
await signOut();

// ---------------------------------------------------------------- Maya: back on target
await signIn("Program manager");
await nav("Search refresh");
await page.waitForTimeout(1200);
c = await card();
check("Refresh card: back to Feb 26 · On target", /On target/.test(c) && /Forecast Feb 26/.test(c), c);
await snap("refresh-back");
await signOut();

// ================================================================= Part 2: PTO during the launch
// Lena Fischer (Content & Digital Assets) takes PTO 7 - 24 Dec, the weeks of her 56 h on C-25.1.
who = await signIn("Employee", "Lena");
check('Filter "Lena" signs in as Lena Fischer', /Lena Fischer/.test(who), who);
// 2 Dec 2026 (Aryan: "consistency"): the employee's Dependencies is the same report as
// the program manager's and the team manager's, opened on her team.
await nav("Dependencies");
await page.waitForTimeout(800);
const empDeps = await page.locator(".dep-report.jira").count(),
  empOwns = (await page.locator(".dep-owns").first().innerText().catch(() => "")).split("\n")[0];
check("Employee Dependencies: the shared report, opened on her team", empDeps === 1 && /is responsible for/.test(empOwns), empOwns);
await nav("Time off");
const form = page.locator(".employee-timeoff");
await form.locator("label", { hasText: "From" }).locator("input").fill("2026-12-07");
await form.locator("label", { hasText: "To" }).locator("input").fill("2026-12-24");
await form.getByRole("button", { name: "Request time off" }).click();
await page.waitForTimeout(800);
check("Employee: PTO request sent to Elena Vasquez", (await toasts()).some((t) => /Request sent to Elena Vasquez/.test(t)), (await toasts()).join(" | "));
await snap("employee-pto");
await signOut();

await signIn("Team manager", "Content");
await page.locator(".tm-request", { hasText: "Lena Fischer" }).getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(2000);
check("Team manager: Lena's PTO approved", (await toasts()).some((t) => /Approved: Lena Fischer/.test(t)), (await toasts()).join(" | "));
await signOut();

await signIn("Program manager");
await nav("Product launch");
await page.waitForTimeout(1200);
c = await card();
check("Launch card: 14d late · Forecast Jan 22 · Lena Fischer away, was Jan 8",
  /14d late/.test(c) && /Forecast Jan 22 · Lena Fischer away, was Jan 8/.test(c), c);
await snap("launch-late");
await page.getByRole("tab", { name: "Dependencies" }).click();
await page.waitForTimeout(800);
await pick(page.locator(".dep-filters").getByRole("combobox").nth(1), "Waiting on someone");
await page.waitForTimeout(500);
const c251 = page.locator(".dep-report tr", { hasText: "C-25.1" }).filter({ hasText: "C-26" }).first();
const rowC251 = (await c251.innerText().catch(() => "")).replace(/\n/g, " | ");
const tipC251 = (await c251.locator(".alert-pill").first().getAttribute("title").catch(() => "")) || "";
check("Dependencies: C-25.1 Jan 15 +22d · Lena Fischer away (56 h waiting) · needed by C-26",
  /Jan 15/.test(rowC251) && /\+22d/.test(rowC251) && /Lena Fischer away/.test(rowC251) && /needed by/.test(rowC251) &&
  /Lena Fischer away · 56 h waiting/.test(tipC251), `${rowC251.slice(0, 220)} [${tipC251}]`);
await snap("dependencies-lena");
await page.getByRole("tab", { name: "Assistant" }).click();
await page.waitForTimeout(1200);
await page.keyboard.press("Escape");
const lenaCard = page.locator(".assistant-over", { hasText: "Lena Fischer" }).first();
const coverTop = lenaCard.locator(".assistant-candidate").first();
const coverName = ((await coverTop.innerText().catch(() => "")).split("\n").find((l) => / /.test(l) && !/·/.test(l)) || "").trim();
check(`Assistant: Lena Fischer, away, cover recommended (${coverName})`, !!coverName, (await lenaCard.innerText().catch(() => "")).replace(/\n/g, " | ").slice(0, 160));
await coverTop.getByRole("button", { name: "Request person" }).click();
await page.waitForTimeout(1200);
check("Request sent to Elena Vasquez", (await toasts()).some((t) => new RegExp(`Request sent to Elena Vasquez: ${coverName}`).test(t)), (await toasts()).join(" | "));
await signOut();

await signIn("Team manager", "Content");
await page.locator(".tm-request", { hasText: coverName }).getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(3000);
check(`Team manager: ${coverName} approved for Product launch`, (await toasts()).some((t) => new RegExp(`Approved: ${coverName} joins Product launch`).test(t)), (await toasts()).join(" | "));
await signOut();

await signIn("Program manager");
await nav("Product launch");
await page.waitForTimeout(1200);
c = await card();
check("Launch card: back to Jan 8 · On target", /On target/.test(c) && /Forecast Jan 8/.test(c), c);
await snap("launch-back");

// ---------------------------------------------------------------- the manual reset (local only)
const backend = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../backend");
execFileSync(path.join(backend, ".venv/bin/python"), ["-m", "app.cli", "reset-demo"], { cwd: backend, stdio: "pipe" });
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed · screenshots in ${OUT}`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
