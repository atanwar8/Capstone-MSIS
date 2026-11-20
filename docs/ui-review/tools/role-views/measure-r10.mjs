// Measurements for the visual-polish proposals (branch on :5188, read-only).
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const BASE = "http://127.0.0.1:5188/";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" })).newPage();
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(BASE + "#/team", { waitUntil: "networkidle" });
await wait(800);
await page.getByRole("radio", { name: /^Merchandising/ }).click();
await page.getByPlaceholder("Enter your password").fill("M");
await page.getByRole("button", { name: /^Sign in/ }).click();
await wait(2400);
const box = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return b ? `${Math.round(b.width)}×${Math.round(b.height)} @${Math.round(b.x)},${Math.round(b.y)}` : "none"; };
const css = (sel, props) => page.locator(sel).first().evaluate((el, props) => Object.fromEntries(props.map((p) => [p, getComputedStyle(el)[p]])), props);
console.log("tile hours-assigned", await box(".td-grid .rv-tile:nth-child(1)"), "value", await box(".td-grid .rv-tile:nth-child(1) .rv-tile-value"), "bars", await box(".rv-weekbars"));
console.log("tile free", await box(".td-grid .rv-tile:nth-child(2)"), "spark", await box(".td-grid .rv-tile:nth-child(2) svg"));
console.log("member card", await box(".rv-member"), "id", await box(".rv-member-id"), "title small", await box(".rv-member-id small"), await css(".rv-member-id small", ["fontSize", "textOverflow", "overflow"]), "text:", await page.locator(".rv-member-id small").first().innerText());
console.log("daystrip", await box(".rv-daystrip"), "bar", await box(".rv-daystrip span b"), "fill heights", await page.locator(".rv-daystrip").first().locator("b i").evaluateAll((els) => els.map((e) => e.style.height)));
// Reporting structure dialog.
await page.locator(".rv-me").click(); await wait(400);
await page.getByRole("button", { name: /Reporting structure/ }).click(); await wait(700);
console.log("org dialog", await box("[role=dialog]"), "chain", await box(".rv-org-chain"), "side", await box(".rv-org-side"), "node", await box(".rv-org-node"), "line", await box(".rv-org-line"), "peer", await box(".rv-org-peer"), "fineprint", await box(".rv-fineprint"));
console.log("focus node", await css(".rv-org-node.focus", ["borderColor", "boxShadow"]), "side border", await css(".rv-org-side", ["borderStyle", "borderColor"]));
const sideText = await page.locator(".rv-org-side").innerText();
console.log("side text:", sideText.replace(/\s+/g, " "));
await page.keyboard.press("Escape"); await wait(400);
// Person profile: calendar tab height vs viewport.
await page.locator(".rv-member", { hasText: "Tara Iyer" }).getByRole("button", { name: "Calendar" }).click(); await wait(800);
console.log("profile dialog (calendar)", await box("[role=dialog]"), await css("[role=dialog]", ["maxHeight", "overflowY", "height"]), "log button", await box(".rv-cal-foot button"), "foot", await box(".rv-cal-foot"));
console.log("dialog scrollHeight", await page.locator("[role=dialog]").first().evaluate((el) => `${el.scrollHeight} / client ${el.clientHeight}`));
console.log("header block", await box("[role=dialog] .rv-profile-head, [role=dialog] > div:first-child"), "monogram", await box("[role=dialog] .rv-mono"));
await page.getByRole("tab", { name: "Overview" }).first().click().catch(() => page.locator("[role=dialog] button", { hasText: "Overview" }).first().click()); await wait(500);
console.log("overview cards heads", await page.locator("[role=dialog] .rv-ov h3, [role=dialog] .rv-ov header, [role=dialog] .rv-ov-card > *:first-child").allInnerTexts());
console.log("overview dialog", await box("[role=dialog]"));
// Workspace org chart for reference.
await browser.close();
