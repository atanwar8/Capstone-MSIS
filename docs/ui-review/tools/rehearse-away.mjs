// rehearse-away.mjs — runs the "someone goes on leave" demo (docs/demo/someone-away-demo.md)
// end to end against a LOCAL Ripple build, checks what each step should show, and saves a
// screenshot at every checkpoint (19 Nov 2026).
//
// The story: Lena Fischer (Content & Digital Assets) goes on leave 23 Nov – 12 Feb with
// nobody covering her. The What-if previews it; she asks for the time off; Elena Vasquez
// approves it, which records the absence and moves the forecast by itself (backend
// services/absence.py): go-live 8 Jan → 17 Mar. The Assistant offers all her weeks,
// earliest first; Julia Moreau is requested for all four; Elena approves; go-live is back
// on 8 Jan.
//
// Never point it at the live site: it records time off and staffing (AGENTS.md).
//
// Usage, from ripple-ui/ (so `playwright` resolves), with the API and UI running on a
// freshly reset local database (python -m app.cli reset-demo):
//   node ../docs/ui-review/tools/rehearse-away.mjs --base http://127.0.0.1:5174 --out /tmp/away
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
const OUT = arg("out", "away-shots");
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
const setDate = (loc, v) => loc.fill(v);

// ---------------------------------------------------------------- start clean
await page.goto(BASE + "/#/");
await page.evaluate(() => {
  Object.keys(localStorage).filter((k) => k.startsWith("ripple")).forEach((k) => localStorage.removeItem(k));
  sessionStorage.clear();
});
await page.goto(BASE + "/#/");
await page.waitForTimeout(1500);

// ---------------------------------------------------------------- Gotham, turn 1
let who = await signIn("Program manager");
check("Program manager signs in as Maya Thompson", /Maya Thompson/.test(who), who);
await nav("Product launch");
await page.waitForTimeout(1200);
let c = await card();
check("Launch target: Jan 8, 2027 · On target", /Jan 8, 2027/.test(c) && /On target/.test(c), c);
await page.getByRole("button", { name: "What-if scenario" }).click();
await page.waitForTimeout(800);
await page.getByRole("radio", { name: "Someone is away" }).click();
const sheet = page.locator(".detail-sheet");
await sheet.getByRole("combobox").first().click();
await page.getByRole("option", { name: "Lena Fischer" }).click();
await setDate(sheet.locator("label", { hasText: "First day away" }).locator("input"), "2026-11-23");
await setDate(sheet.locator("label", { hasText: "Last day away" }).locator("input"), "2027-02-12");
await page.waitForTimeout(2500);
let head = await text(".scenario-headline");
check("What-if, no cover: go-live slips 68 days, to Mar 17", /go-live slips 68 days, to Mar 17/.test(head), head);
await snap("whatif-no-cover");
await sheet.locator("label", { hasText: "Cover found" }).locator("input").fill("40");
await page.waitForTimeout(2500);
head = await text(".scenario-headline");
check("What-if, 40 h cover: go-live slips 54 days, to Mar 3", /go-live slips 54 days, to Mar 3/.test(head), head);
await snap("whatif-40h");
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
c = await card();
check("A What-if changes nothing: still Jan 8 · On target", /On target/.test(c), c);
await signOut();

// ---------------------------------------------------------------- Aryan, Lena asks for leave
who = await signIn("Employee", "Lena");
check('Filter "Lena" signs in as Lena Fischer', /Lena Fischer/.test(who), who);
await nav("Time off");
const form = page.locator(".employee-timeoff");
await setDate(form.locator("label", { hasText: "From" }).locator("input"), "2026-11-23");
await setDate(form.locator("label", { hasText: "To" }).locator("input"), "2027-02-12");
await form.getByRole("combobox").first().click();
await page.getByRole("option", { name: "Leave" }).click();
await form.getByRole("button", { name: "Request time off" }).click();
await page.waitForTimeout(800);
check("Employee: request sent to Elena Vasquez", (await toasts()).some((t) => /Request sent to Elena Vasquez/.test(t)));
await snap("employee-leave");
await signOut();

// ---------------------------------------------------------------- Sergey, turn 1
who = await signIn("Team manager", "Content");
check('Filter "Content" signs in as Elena Vasquez', /Elena Vasquez/.test(who), who);
await page.locator(".tm-request", { hasText: "Lena Fischer" }).getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(2000);
check("Team manager: Lena's leave approved", (await toasts()).some((t) => /Approved: Lena Fischer/.test(t)), (await toasts()).join(" | "));
await snap("tm-approved-leave");
await signOut();

// ---------------------------------------------------------------- Gotham, turn 2
await signIn("Program manager");
await page.waitForTimeout(800);
const bell = await page.evaluate(async () => {
  const r = await fetch("/api/notifications", { headers: { "X-Ripple-Actor": "USR-001" } });
  return (await r.json()).map((n) => n.title);
});
check("Alert: Lena Fischer is away: go-live moves to Mar 17", bell.includes("Lena Fischer is away: go-live moves to Mar 17"), bell.slice(0, 3).join(" | "));
await nav("Product launch");
await page.waitForTimeout(1200);
c = await card();
check("Card: 68d late · Forecast Mar 17 · Lena Fischer away, was Jan 8", /68d late/.test(c) && /Forecast Mar 17 · Lena Fischer away, was Jan 8/.test(c), c);
await snap("card-moved");
await page.getByRole("tab", { name: "Assistant" }).click();
await page.waitForTimeout(1200);
const lena = page.locator(".assistant-over", { hasText: "Lena Fischer" });
const lenaText = (await lena.innerText()).replace(/\n/g, " | ");
check("Assistant: Lena first, 72h booked · away · 4 weeks from Nov 23",
  /72h booked · away/.test(lenaText) && /4 weeks from Nov 23/.test(lenaText) &&
  (await page.locator(".assistant-over").first().innerText()).includes("Lena Fischer"), lenaText.slice(0, 120));
const julia = lena.locator(".assistant-candidate", { hasText: "Julia Moreau" });
check("Assistant: Julia Moreau takes 72h in all 4 weeks", /takes 72h in all 4 weeks/.test(await julia.innerText()));
await julia.getByRole("button", { name: "Request person" }).click();
await page.waitForTimeout(1200);
check("Request sent: Julia Moreau, 72h over 4 weeks, Nov 23 – Dec 25",
  (await toasts()).some((t) => /Julia Moreau, 72h over 4 weeks, Nov 23 – Dec 25/.test(t)), (await toasts()).join(" | "));
await snap("assistant-request");
await signOut();

// ---------------------------------------------------------------- Sergey, turn 2
await signIn("Team manager", "Content");
const req = page.locator(".tm-request", { hasText: "Julia Moreau" });
check("Team manager sees: 72h over 4 weeks · who is away those weeks",
  /72h over 4 weeks/.test(await req.innerText()) && /who is away those weeks/.test(await req.innerText()));
await req.getByRole("button", { name: "Approve" }).click();
await page.waitForTimeout(3000);
check("Team manager: Julia approved over 4 weeks", (await toasts()).some((t) => /Approved: Julia Moreau joins Product launch over 4 weeks/.test(t)));
await snap("tm-approved-cover");
await signOut();

// ---------------------------------------------------------------- Gotham, turn 3
await signIn("Program manager");
await nav("Product launch");
await page.waitForTimeout(1200);
c = await card();
check("Card: back to Jan 8, 2027 · On target", /On target/.test(c) && /Forecast Jan 8/.test(c), c);
await snap("card-back");

// ---------------------------------------------------------------- the manual reset (local only)
const backend = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../backend");
execFileSync(path.join(backend, ".venv/bin/python"), ["-m", "app.cli", "reset-demo"], { cwd: backend, stdio: "pipe" });
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed · screenshots in ${OUT}`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
