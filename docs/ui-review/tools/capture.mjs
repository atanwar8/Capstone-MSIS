// capture.mjs — Ripple UI screenshot + accessibility capture for A/B rounds.
//
// Purpose (in plain terms): drive the built Ripple app in a headless Chromium,
// switch persona, open each requested view at each requested width, save a PNG,
// and record console errors, page-level horizontal overflow, small hit targets
// and axe-core accessibility violations. Run it once on `main` (variant A) and
// once on an `ab/…` branch (variant B) into two folders, then compare.
//
// Run from the ripple-ui directory (it resolves playwright and axe-core from
// ripple-ui/node_modules — see tools/README.md for the one-time install):
//
//   node ../docs/ui-review/tools/capture.mjs --out ../docs/ui-review/rounds/r1/h03/B \
//        --widths 1440,375 --personas P1 --views overview,deliverables
//
// Options (all optional):
//   --url       http://127.0.0.1:5174/   where dist/ is being served
//   --out       ./shots                  output folder (created)
//   --widths    1440                     comma list of viewport widths
//   --personas  P1                       comma list of P1,P2,P3
//   --views     all                      comma list, see VIEWS below
//   --axe       off                      "on" to run axe-core on each view
//   --full      on                       "off" for viewport-only screenshots
//
// Personas map to the persona ids in ripple-ui/src/model.js: P1 = maya
// (Program Manager), P2 = category (Product Category team manager, so the
// deliverable sheet is editable for C-01…C-03), P3 = daniel (Leadership).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

// ---- options ---------------------------------------------------------------
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : "on"]);
    return acc;
  }, []),
);
const URL_ = args.url || "http://127.0.0.1:5174/";
const OUT = path.resolve(args.out || "./shots");
const WIDTHS = (args.widths || "1440").split(",").map(Number);
const PERSONAS = (args.personas || "P1").split(",");
const AXE_ON = args.axe === "on";
const FULL = args.full !== "off";
const VIEWS = [
  "overview", "workload", "deliverables", "timeline", "dependencies", "activity",
  "builder", "capacity", "inbox", "team-sheet", "deliverable-sheet", "whatif-sheet", "cmdk",
];
const wanted = !args.views || args.views === "all" ? VIEWS : args.views.split(",");
const PERSONA_ID = { P1: "maya", P2: "category", P3: "daniel" };

let AXE = null;
if (AXE_ON) {
  try { AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); }
  catch { console.error("axe-core not installed in ripple-ui; run `npm i -D axe-core` or drop --axe on"); process.exit(1); }
}

const results = { console: {}, overflow: {}, targets: {}, axe: {}, notes: {} };
const pad = (n) => String(n).padStart(3, "0");

// ---- helpers ---------------------------------------------------------------
async function boot(browser, width, personaId) {
  const height = width < 800 ? 812 : 900;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e).slice(0, 300)}`));
  await page.goto(URL_, { waitUntil: "networkidle" });
  // The first render writes ripple.react.v4; set the persona there and reload for a clean state.
  // Stage 3: the app connected to the backend keeps the persona (a user ID) under ripple.api.v1.
  const USER_OF = { maya: "USR-001", category: "USR-011", daniel: "USR-002" };
  await page.evaluate(([pid, uid]) => {
    const s = JSON.parse(localStorage.getItem("ripple.react.v4") || "null");
    if (s) { s.personaId = pid; localStorage.setItem("ripple.react.v4", JSON.stringify(s)); }
    const a = JSON.parse(localStorage.getItem("ripple.api.v1") || "{}");
    a.personaId = uid;
    localStorage.setItem("ripple.api.v1", JSON.stringify(a));
  }, [personaId, USER_OF[personaId] || "USR-001"]);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}
async function shot(page, name, full = FULL) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, name + ".png"), fullPage: full, animations: "disabled" });
}
async function measure(page, key) {
  const m = await page.evaluate(() => {
    const de = document.documentElement;
    const overflow = de.scrollWidth > de.clientWidth ? de.scrollWidth - de.clientWidth : 0;
    const small = [];
    for (const el of document.querySelectorAll("button, a[href], input, select, textarea, [role=button], [tabindex='0']")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      if (r.width < 24 || r.height < 24) {
        const label = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || el.className || el.tagName).toString().trim().replace(/\s+/g, " ").slice(0, 60);
        small.push({ w: Math.round(r.width), h: Math.round(r.height), tag: el.tagName.toLowerCase(), label });
      }
    }
    return { overflow, small };
  });
  results.overflow[key] = m.overflow;
  results.targets[key] = m.small;
}
async function axe(page, key) {
  if (!AXE) return;
  await page.addScriptTag({ content: AXE });
  results.axe[key] = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } });
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, count: v.nodes.length,
      nodes: v.nodes.slice(0, 6).map((n) => ({ target: n.target.join(" ").slice(0, 120), summary: (n.any[0]?.message || n.all[0]?.message || "").slice(0, 200), data: n.any[0]?.data || null })) }));
  });
}
async function openNav(page, width) {
  if (width < 800) { await page.getByRole("button", { name: "Open navigation" }).click(); await page.waitForTimeout(350); }
}
async function navTo(page, width, label) {
  await openNav(page, width);
  const scope = width < 800 ? page.locator(".mobile-sidebar") : page.locator("aside.sidebar");
  await scope.getByRole("button", { name: label, exact: false }).first().click();
  await page.waitForTimeout(350);
}
async function closeSheet(page) { await page.keyboard.press("Escape"); await page.waitForTimeout(350); }
async function tab(page, label) { await page.getByRole("tab", { name: label }).click(); await page.waitForTimeout(350); }
const TAB = { overview: "Overview", workload: "Workload", deliverables: "Deliverables", timeline: "Timeline", dependencies: "Dependencies", activity: "Activity" };

// ---- main ------------------------------------------------------------------
async function run() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let n = 0;
  for (const persona of PERSONAS) {
    for (const width of WIDTHS) {
      const { ctx, page, errors } = await boot(browser, width, PERSONA_ID[persona] || PERSONA_ID.P1);
      const key = `${persona}-${width}`;
      for (const v of wanted) {
        const name = `${pad(++n)}-${key}-${v}`;
        try {
          if (TAB[v]) {
            await navTo(page, width, "Current projects");
            if (v !== "overview") await tab(page, TAB[v]);
            await shot(page, name);
          } else if (v === "builder") {
            await navTo(page, width, "Build new project");
            await page.getByRole("button", { name: "Use launch template" }).click();
            await shot(page, name);
          } else if (v === "capacity") {
            await navTo(page, width, "People & capacity"); await shot(page, name);
          } else if (v === "inbox") {
            await navTo(page, width, "Inbox"); await shot(page, name);
          } else if (v === "team-sheet") {
            await navTo(page, width, "Current projects"); await openNav(page, width);
            const scope = width < 800 ? page.locator(".mobile-sidebar") : page.locator("aside.sidebar");
            await scope.locator(".team-nav .nav-item").filter({ hasText: "Platform" }).first().click();
            await page.waitForTimeout(500); await shot(page, name, false);
            await page.locator(".detail-sheet").evaluate((el) => { const oc = el.querySelector(".org-chart"); if (oc) oc.scrollIntoView({ block: "start" }); });
            await shot(page, name + "-orgchart", false); await axe(page, name); await closeSheet(page);
          } else if (v === "deliverable-sheet") {
            await navTo(page, width, "Current projects"); await tab(page, "Deliverables");
            await page.locator("[data-slot=table-body] [data-slot=table-row]").first().click();
            await page.waitForTimeout(500); await shot(page, name, false);
            await page.locator(".detail-sheet").evaluate((el) => { el.scrollTop = el.scrollHeight; });
            await shot(page, name + "-bottom", false); await axe(page, name); await closeSheet(page);
          } else if (v === "whatif-sheet") {
            await navTo(page, width, "Current projects");
            await page.getByRole("button", { name: "What-if scenario" }).click(); await page.waitForTimeout(400);
            await page.getByRole("button", { name: "Preview impact" }).click(); await page.waitForTimeout(500);
            await shot(page, name, false);
            await page.locator(".detail-sheet").evaluate((el) => { el.scrollTop = el.scrollHeight; });
            await shot(page, name + "-bottom", false);
            results.notes[name] = await page.locator(".detail-sheet").innerText();
            await axe(page, name); await closeSheet(page);
          } else if (v === "cmdk") {
            await navTo(page, width, "Current projects");
            await page.keyboard.press("Control+k"); await page.waitForTimeout(400);
            await shot(page, name, false); await axe(page, name); await closeSheet(page);
          }
          if (!v.endsWith("sheet") && v !== "cmdk") { await measure(page, name); await axe(page, name); }
        } catch (e) {
          results.notes[name] = "ERROR " + String(e).slice(0, 300);
          await shot(page, name + "-ERROR", false).catch(() => {});
        }
      }
      results.console[key] = errors;
      await ctx.close();
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "_results.json"), JSON.stringify(results, null, 2));
  const errs = Object.values(results.console).flat().length;
  const ovf = Object.values(results.overflow).filter((x) => x > 0).length;
  console.log(`saved ${n} views to ${OUT} · console errors: ${errs} · views with horizontal overflow: ${ovf}`);
}
run().catch((e) => { console.error(e); process.exit(1); });
