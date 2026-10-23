// Captures the Ripple demo for the promo video: one browser, the same steps
// the team shows live, 2.5x screenshots plus the box of every target the
// video's cursor moves to (CSS px in a 1440x900 viewport).
//   cd ripple-ui && node ../promo-video/scripts/capture.mjs ../promo-video/public/shots \
//     ../promo-video/src/shots.json ../promo-video/scripts/assistant-answer.txt /tmp/facts.json
//   (needs the API on :8000 on a freshly reset database and `npx vite preview --port 5177`)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const [OUT, MAN, ANSWER_FILE, FACTS_FILE] = process.argv.slice(2);
const BASE = "http://127.0.0.1:5177/";
const DPR = 2.5;
fs.mkdirSync(OUT, { recursive: true });
const manifest = { viewport: { w: 1440, h: 900 }, dpr: DPR, shots: {} };
const ANSWER = fs.existsSync(ANSWER_FILE) ? fs.readFileSync(ANSWER_FILE, "utf8").trim() : "PLACEHOLDER ANSWER";

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: DPR, colorScheme: "dark" });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 200)));

// The assistant needs a visitor's key; for the video its status reads
// "Connected · your key" and the reply is written from the facts it is sent.
await page.route((u) => new URL(u).pathname === "/api/assistant/status", (r) =>
  r.fulfill({ json: { configured: true, connected: true, model: null, problem: null, source: "visitor" } }));
await page.route((u) => new URL(u).pathname === "/api/assistant", async (r) => {
  fs.writeFileSync(FACTS_FILE, JSON.stringify(r.request().postDataJSON(), null, 2));
  await new Promise((res) => setTimeout(res, 300));
  r.fulfill({ json: { text: ANSWER } });
});

const wait = (ms) => page.waitForTimeout(ms);
async function box(loc) {
  const b = await loc.boundingBox();
  return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
}
// The nearest ancestor at least `min` px wide: the row or card a label sits in.
function rowOf(loc, min = 700) {
  return loc.locator(`xpath=ancestor-or-self::*[1]`).evaluateHandle((el, min) => {
    let e = el;
    while (e && e.getBoundingClientRect().width < min) e = e.parentElement;
    return e || el;
  }, min);
}
async function boxOfHandle(h) {
  const b = await h.asElement().boundingBox();
  return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
}
// full: a whole-page screenshot, with every box in page coordinates.
async function shot(name, targets = {}, full = false) {
  await wait(600);
  const t = {};
  const dy = full ? await page.evaluate(() => window.scrollY) : 0;
  for (const [k, v] of Object.entries(targets)) {
    try {
      const b = typeof v === "function" ? await v() : await box(v);
      t[k] = b && { ...b, y: b.y + dy };
    } catch (e) { t[k] = null; console.log("  no target", name, k); }
  }
  await page.screenshot({ path: path.join(OUT, name + ".png"), fullPage: full });
  manifest.shots[name] = full ? { ...t, _full: true } : t;
  console.log("shot", name, JSON.stringify(t));
}
const cardOf = async (text, min) => boxOfHandle(await rowOf(page.getByText(text, { exact: true }).first(), min));
async function signIn(role, name) {
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.getByText(role, { exact: true }).click();
  await wait(300);
  if (name) {
    const acc = page.getByText(name, { exact: true }).first();
    await acc.scrollIntoViewIfNeeded();
    await acc.click();
  }
  await page.getByPlaceholder("Enter your password").fill("demo");
  await page.getByRole("button", { name: "Sign in" }).click();
  await wait(1800);
}
async function signOut() {
  await page.getByRole("button", { name: /Your profile/ }).click();
  await wait(300);
  await page.getByText("Sign out", { exact: true }).click();
  await wait(900);
}
// Scrolls so an element's top sits `top` px below the viewport's top.
async function scrollTop(loc, top) {
  await loc.evaluate((el, top) => window.scrollBy(0, el.getBoundingClientRect().top - top), top);
  await wait(400);
}
const nav = (label) => page.locator(".nav-item", { hasText: label }).first();
const tab = (label) => page.getByRole("tab", { name: label });

// ---- 00 the three roles ----------------------------------------------------
await page.goto(BASE, { waitUntil: "networkidle" });
await wait(800);
await shot("00-roles", {
  pm: () => cardOf("Program manager", 130),
  tm: () => cardOf("Team manager", 130),
  emp: () => cardOf("Employee", 130),
});

// ---- Maya: hub, open a project, dependencies, build new project -------------
await signIn("Program manager");
await nav("All projects").click();
await wait(1000);
await shot("01-hub", {
  tileLaunch: page.locator(".project-tile", { hasText: "Product launch" }).first(),
  tileSearch: page.locator(".project-tile", { hasText: "Search refresh" }).first(),
  navAll: nav("All projects"),
  navBuilder: nav("Build new project"),
});
await page.locator(".project-tile", { hasText: "Product launch" }).first().click();
await wait(900);
if (!(await tab("Dependencies").count())) {
  await page.locator(".project-tile", { hasText: "Product launch" }).first().locator(".project-tile-open").click();
  await wait(900);
}
await page.evaluate(() => window.scrollTo(0, 0));
await shot("02-overview", { tabDeps: tab("Dependencies"), tabAssistant: tab("Assistant"), tabWorkload: tab("Workload") });
await tab("Dependencies").click();
await wait(1200);
const mapBtn = page.getByRole("button", { name: "Map" }).or(page.getByRole("radio", { name: "Map" })).first();
await shot("03-deps-table", { mapBtn, tabDeps: tab("Dependencies") });
await mapBtn.click();
await wait(2200);
const map = page.locator(".react-flow").first();
await shot("03-deps-map", { map, mapBtn, navBuilder: nav("Build new project") });
await nav("Build new project").click();
await wait(1500);
await page.evaluate(() => window.scrollTo(0, 0));
const pname = page.getByPlaceholder("e.g. Summer assortment launch");
const useTpl = page.getByRole("button", { name: "Use launch template" });
const bTargets = { name: pname, useTpl, create: page.getByRole("button", { name: "Create project" }), navBuilder: nav("Build new project") };
await shot("04-builder", bTargets);
await useTpl.click();
await wait(2200);
await page.evaluate(() => window.scrollTo(0, 0));
const canvasCard = async () => boxOfHandle(await rowOf(page.getByText("Pricing", { exact: true }).first(), 1000));
await shot("04b-builder-template", { ...bTargets, canvas: canvasCard });
await pname.fill("Holiday catalog launch");
await shot("04c-builder-named", { ...bTargets, canvas: canvasCard });
await signOut();

// ---- Umar requests PTO ------------------------------------------------------
await signIn("Employee", "Umar Sheikh");
const toHead = page.getByRole("heading", { name: "Time off" });
await scrollTop(toHead, 230);
const toCard = toHead.locator("xpath=ancestor::*[@data-slot='card'][1]");
const dates = page.locator("input[type=date]");
const note = page.getByPlaceholder("Anything your manager should know");
const submit = page.getByRole("button", { name: "Request time off" });
const umarTargets = { card: toCard, from: dates.nth(0), to: dates.nth(1), note, submit };
await shot("05-umar-empty", umarTargets);
await dates.nth(0).fill("2027-04-12");
await dates.nth(1).fill("2027-04-16");
await note.fill("Family trip, booked last year.");
await shot("06-umar-filled", umarTargets);
await submit.click();
await wait(700);
await shot("07-umar-sent", {
  card: toCard,
  toast: page.locator("[data-sonner-toast]").first(),
  waiting: async () => boxOfHandle(await rowOf(page.getByText("Waiting", { exact: true }).first(), 600)),
});
await signOut();

// ---- Rahul approves -----------------------------------------------------------
await signIn("Team manager");
const torHead = page.getByRole("heading", { name: "Time-off requests" });
await scrollTop(torHead, 200);
const torCard = torHead.locator("xpath=ancestor::*[@data-slot='card'][1]");
await shot("08-rahul-waiting", {
  card: torCard,
  approve: page.getByRole("button", { name: "Approve" }).first(),
  deny: page.getByRole("button", { name: "Deny" }).first(),
  row: async () => boxOfHandle(await rowOf(torCard.getByText("Umar Sheikh", { exact: true }).first(), 600)),
});
await page.getByRole("button", { name: "Approve" }).first().click();
await wait(1200);
await shot("09-rahul-approved", {
  card: torCard,
  toast: page.locator("[data-sonner-toast]").first(),
  decided: async () => boxOfHandle(await rowOf(torCard.getByText(/Umar Sheikh · PTO/).first(), 600)),
});
await signOut();

// ---- Maya: workload, attention, assistant ----------------------------------
await signIn("Program manager");
await nav("Search refresh").click();
await wait(1000);
await tab("Workload").click();
await wait(900);
const next = page.getByRole("button", { name: "Next week" });
const weekLabel = next.locator("xpath=preceding-sibling::*[1]");
for (let i = 0; i < 14; i++) {
  const t = (await weekLabel.innerText().catch(() => "")) || "";
  if (/Apr 12/.test(t)) break;
  await next.click();
  await wait(250);
}
console.log("week label:", await weekLabel.innerText().catch(() => "?"));
const showSearch = page.getByRole("button", { name: "Show Search's people" });
if (await showSearch.count()) { await showSearch.click(); await wait(700); }
const umarName = page.getByText("Umar Sheikh", { exact: true }).first();
await scrollTop(umarName, 470);
await shot("10-workload", {
  row: async () => boxOfHandle(await rowOf(umarName, 900)),
  week: weekLabel,
  next,
  tabAssistant: tab("Assistant"),
  pto: page.getByText("PTO · Apr 12–Apr 16").first(),
});
await nav("Attention items").click();
await wait(1200);
const away = page.getByText(/away with hours planned/).first();
await scrollTop(away, 380);
await shot("11-attention", {
  item: async () => boxOfHandle(await rowOf(away, 500)),
  nav: nav("Attention items"),
});
await nav("Search refresh").click();
await wait(1000);
await tab("Assistant").click();
await wait(1500);
await page.evaluate(() => window.scrollTo(0, 0));
await wait(300);
const ta = page.locator("#assistant-question");
const send = page.getByRole("button", { name: "Send" });
const side = page.locator(".assistant-side").first();
const reqBtn = page.getByRole("button", { name: "Request person" }).first();
const asTargets = {
  chat: page.locator(".assistant-chat").first(),
  side,
  input: ta,
  send,
  request: reqBtn,
  cover: async () => boxOfHandle(await rowOf(side.getByText("Umar Sheikh", { exact: true }).first(), 400)),
  tab: tab("Assistant"),
};
await shot("12a-assistant-top", asTargets);
await shot("12-assistant", asTargets, true);
const QUESTION = "Umar is away April 12–16. Who can cover his hours?";
await ta.fill(QUESTION);
await shot("12b-assistant-typed", asTargets, true);
await send.click();
await wait(1500);
await shot("13-assistant-answer", {
  ...asTargets,
  user: page.locator(".assistant-msg.user").last(),
  answer: page.locator(".assistant-msg.assistant").last(),
}, true);
await reqBtn.click();
await wait(900);
await shot("14-assistant-requested", {
  ...asTargets,
  answer: page.locator(".assistant-msg.assistant").last(),
  toast: page.locator("[data-sonner-toast]").first(),
}, true);
manifest.question = QUESTION;
fs.writeFileSync(MAN, JSON.stringify(manifest, null, 2));
await browser.close();
console.log("done");
