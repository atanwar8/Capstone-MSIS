// rehearse-w13.mjs — the final demo (docs/demo/ripple-demo.md, 1 Dec 2026), run against a
// LOCAL Ripple build only; it checks what each step should show and saves a screenshot at
// every checkpoint.
//
// The story the sponsor asked for in the W13 review, one persona at a time:
//   1. Grace Kim, team manager of Experience, has just been handed the launch. Her Timeline
//      shows her phase will not fit (C4, forecast Dec 9); Dependencies shows her team's C-19
//      is needed by C-25.5 and the cutover. On Requests, Anika Rao's PTO (Dec 7 - 18) is
//      waiting (seeded); she approves it.
//   2. Maya Thompson, program manager, finds the launch 10 days late (Jan 18): the alert, the
//      card, the timeline card that will not fit, Dependencies (C-25.5 waits for Anika). The
//      What-if shows 80 h of cover brings go-live back to Jan 8; the Assistant names who can
//      give them, and she requests that person.
//   3. Grace approves the cover. 4. Maya: the launch is back on Jan 8.
//
// Usage, from ripple-ui/ (so `playwright` resolves), with the API and UI running on a
// freshly reset local database (python -m app.cli reset-demo):
//   node ../docs/ui-review/tools/rehearse-w13.mjs --base http://127.0.0.1:5174 --out /tmp/w13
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
const OUT = arg("out", "w13-shots");
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, saw) => {
  results.push({ name, ok, saw });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${saw !== undefined ? `  — ${saw}` : ""}`);
};
const browser = await chromium.launch(arg("chrome") ? { executablePath: arg("chrome") } : {});
// Each persona signs in from its own browser profile (no shared storage), as on their own
// computer: requests must travel through the service (time off and staffing, 1 Dec 2026).
let page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
async function freshComputer() {
  page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await page.goto(BASE + "/#/");
  await page.waitForTimeout(1500);
}
let shot = 0;
const snap = async (name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, `${String(++shot).padStart(2, "0")}-${name}.png`) });
};
const text = (sel) => page.locator(sel).first().innerText().catch(() => "");
const flat = (s) => String(s || "").replace(/\n/g, " | ");
const toasts = () => page.locator("[data-sonner-toast]").allInnerTexts();
const card = async () => flat(await text(".header-metrics .metric"));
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
const tmNav = (label) => page.locator(".rv-nav .nav-item", { hasText: label }).first().click();
const pick = async (combo, name) => {
  await combo.click();
  await page.getByRole("option", { name, exact: true }).click();
};
const tlCard = (label) => page.locator(".tl-card", { has: page.locator(".tl-card-label", { hasText: new RegExp(`^${label}$`) }) }).first();

// ---------------------------------------------------------------- start clean
await page.goto(BASE + "/#/");
await page.evaluate(() => {
  Object.keys(localStorage).filter((k) => k.startsWith("ripple")).forEach((k) => localStorage.removeItem(k));
  sessionStorage.clear();
});
await page.goto(BASE + "/#/");
await page.waitForTimeout(1500);

// ================================================================= 1. Grace, the team manager
let who = await signIn("Team manager", "Experience");
check('Team manager "Experience" signs in as Grace Kim', /Grace Kim/.test(who), who);
await tmNav("Timeline");
await page.waitForTimeout(1200);
const c4 = flat(await tlCard("C4").innerText().catch(() => ""));
check("Timeline: C4 will not fit · forecast Dec 9 (+5d), outlined",
  /Won't fit · forecast Dec 9 \(\+5d\)/.test(c4) && /overrun/.test((await tlCard("C4").getAttribute("class")) || ""), c4);
await snap("tm-timeline");
await tmNav("Dependencies");
await page.waitForTimeout(1000);
const owns = flat(await text(".dep-owns"));
check("Dependencies opens on Experience: responsible for C-19, C-23, C-25.5", /Experience is responsible for/.test(owns) && /C-19/.test(owns) && /C-25\.5/.test(owns), owns);
const c19 = flat(await page.locator(".dep-report tr", { hasText: "C-19" }).filter({ hasText: "C-25.5" }).first().innerText().catch(() => ""));
check("Dependencies: C-19 Dec 9 +5d, needed by C-25.5", /C-19/.test(c19) && /Dec 9/.test(c19) && /\+5d/.test(c19) && /needed by/.test(c19) && /C-25\.5/.test(c19), c19);
await snap("tm-dependencies");
await tmNav("People");
await page.waitForTimeout(800);
const anikaRow = flat(await page.locator("tr", { hasText: "Anika Rao" }).first().innerText().catch(() => ""));
check("People: Anika Rao on the launch, no time off yet", /Anika Rao/.test(anikaRow) && /Product launch/.test(anikaRow) && /None planned/.test(anikaRow), anikaRow);
await snap("tm-people");
await tmNav("Requests");
await page.waitForTimeout(800);
const reqAnika = page.locator(".tm-request", { hasText: "Anika Rao" });
const reqText = flat(await reqAnika.innerText().catch(() => ""));
check("Requests: Anika Rao's PTO Dec 7 – Dec 18 is waiting (seeded)", /PTO/.test(reqText) && /Dec 7/.test(reqText) && /Dec 18/.test(reqText), reqText);
await snap("tm-request-waiting");
await reqAnika.getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(2500);
check("Grace approves: PTO recorded", (await toasts()).some((t) => /Approved: Anika Rao/.test(t)), flat((await toasts()).join(" / ")));
await snap("tm-approved");
await signOut();

// ================================================================= 2. Maya, the program manager
await freshComputer();
who = await signIn("Program manager");
check("Program manager signs in as Maya Thompson", /Maya Thompson/.test(who), who);
const tile = flat((await page.locator(".project-tile").allInnerTexts()).find((t) => /Product launch/.test(t)));
await snap("pm-hub");
const bell = await page.evaluate(async () => {
  const r = await fetch("/api/notifications", { headers: { "X-Ripple-Actor": "USR-001" } });
  return (await r.json()).map((n) => n.title);
});
check("Alert: Anika Rao is away: go-live moves to Jan 18", bell.includes("Anika Rao is away: go-live moves to Jan 18"), bell.slice(0, 2).join(" / "));
await nav("Product launch");
await page.waitForTimeout(1200);
let c = await card();
check("Launch card: 10d late · Forecast Jan 18 · Anika Rao away, was Jan 8",
  /10d late/.test(c) && /Forecast Jan 18 · Anika Rao away, was Jan 8/.test(c), c);
console.log("      hub tile:", tile);
await snap("pm-launch-late");
await page.getByRole("tab", { name: "Timeline" }).click();
await page.waitForTimeout(1200);
const dCard = flat(await tlCard("D").innerText().catch(() => ""));
check("Timeline: phase D will not fit · forecast Jan 11", /Won't fit · forecast Jan 11/.test(dCard), dCard);
await snap("pm-timeline");
await page.getByRole("tab", { name: "Dependencies" }).click();
await page.waitForTimeout(800);
await pick(page.locator(".dep-filters").getByRole("combobox").nth(1), "Waiting on someone");
await page.waitForTimeout(600);
const c255 = page.locator(".dep-report tr", { hasText: "C-25.5" }).filter({ hasText: "C-26" }).first();
const c255Text = flat(await c255.innerText().catch(() => ""));
const c255Tip = (await c255.locator(".alert-pill").first().getAttribute("title").catch(() => "")) || "";
check("Dependencies: C-25.5 Jan 11 +18d · Anika Rao away · needed by C-26",
  /C-25\.5/.test(c255Text) && /Jan 11/.test(c255Text) && /Anika Rao away/.test(c255Text) && /C-26/.test(c255Text) && /80 h waiting/.test(c255Tip),
  `${c255Text} [${c255Tip}]`);
await snap("pm-dependencies");
await page.getByRole("button", { name: "What-if scenario" }).click();
await page.waitForTimeout(800);
await page.getByRole("radio", { name: "Someone is away" }).click();
const sheet = page.locator(".detail-sheet");
await sheet.getByRole("combobox").first().click();
await page.getByRole("option", { name: "Anika Rao" }).click();
await sheet.locator("label", { hasText: "First day away" }).locator("input").fill("2026-12-07");
await sheet.locator("label", { hasText: "Last day away" }).locator("input").fill("2026-12-18");
await sheet.locator("label", { hasText: "Cover found" }).locator("input").fill("80");
await page.waitForTimeout(2500);
const head = await text(".scenario-headline");
check("What-if: Anika away with 80 h of cover → go-live back to Jan 8", /Jan 8/.test(head), head);
await snap("pm-whatif");
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
await page.getByRole("tab", { name: "Assistant" }).click();
await page.waitForTimeout(1200);
await page.keyboard.press("Escape");
const anikaCard = page.locator(".assistant-over", { hasText: "Anika Rao" }).first();
const anikaText = flat(await anikaCard.innerText().catch(() => ""));
const top = anikaCard.locator(".assistant-candidate").first();
const topText = flat(await top.innerText().catch(() => ""));
const coverName = (topText.split(" | ").find((l) => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(l.trim())) || "").trim();
check(`Assistant: Anika Rao away, cover recommended (${coverName})`, /Anika Rao/.test(anikaText) && !!coverName, anikaText.slice(0, 200));
await top.getByRole("button", { name: "Request person" }).click();
await page.waitForTimeout(1200);
const sent = (await toasts()).find((t) => /Request sent to/.test(t)) || "";
check(`Request sent for ${coverName}`, new RegExp(`Request sent to .*: ${coverName}`).test(sent), flat(sent));
const manager = (sent.match(/Request sent to ([A-Z][a-z]+ [A-Z][a-z]+)/) || [])[1] || "Grace Kim";
await snap("pm-assistant-request");
await signOut();

// ================================================================= 3. the cover's manager approves
await freshComputer();
const managerFilter = { "Grace Kim": "Experience", "Elena Vasquez": "Content" }[manager] || manager.split(" ")[0];
who = await signIn("Team manager", managerFilter);
check(`Team manager signs in as ${manager}`, new RegExp(manager).test(who), who);
const coverReq = page.locator(".tm-request", { hasText: coverName });
const coverReqText = flat(await coverReq.innerText().catch(() => ""));
check("Request reads: covering Anika Rao, who is away", /Anika Rao/.test(coverReqText) && /away/.test(coverReqText), coverReqText);
await coverReq.getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(3000);
check(`${coverName} approved for Product launch`, (await toasts()).some((t) => new RegExp(`Approved: ${coverName} joins Product launch`).test(t)), flat((await toasts()).join(" / ")));
await snap("tm-cover-approved");
await signOut();

// ================================================================= 4. Maya: back on Jan 8
await freshComputer();
await signIn("Program manager");
await nav("Product launch");
await page.waitForTimeout(1200);
c = await card();
check("Launch card: back to Jan 8 · On target", /On target/.test(c), c);
await page.getByRole("tab", { name: "Timeline" }).click();
await page.waitForTimeout(1000);
const dBack = flat(await tlCard("D").innerText().catch(() => ""));
check("Timeline: phase D fits again", !/Won't fit/.test(dBack), dBack);
await snap("pm-back-on-target");

// ---------------------------------------------------------------- the manual reset (local only)
const backend = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../backend");
execFileSync(path.join(backend, ".venv/bin/python"), ["-m", "app.cli", "reset-demo"], { cwd: backend, stdio: "pipe" });
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed · screenshots in ${OUT}`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
