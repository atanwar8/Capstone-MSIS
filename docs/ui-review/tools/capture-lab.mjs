// capture-lab.mjs — one PNG per component family from the Design Lab.
//
// The Design Lab (ripple-ui/src/DesignLab.tsx, opened with ?lab in the URL)
// renders each new component family in two or three styles over the same
// real data. This script serves ripple-ui/dist itself, opens the lab in a
// headless Chromium at the given width, and screenshots every
// <section class="lab-family"> into the output folder, plus the whole page.
// Run from ripple-ui after `npm run build`:
//
//   node ../docs/ui-review/tools/capture-lab.mjs --out ../docs/ui-review/lab/r0
//
// Options: --dist ./dist  --width 1440  --scale 2  --out ../docs/ui-review/lab/r0
//          --families F01,F02   capture only these families (the page hides the rest)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--"))
      acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : "on"]);
    return acc;
  }, []),
);
const DIST = path.resolve(args.dist || "./dist");
const OUT = path.resolve(args.out || "../docs/ui-review/lab/r0");
const WIDTH = Number(args.width || 1440);
const SCALE = Number(args.scale || 2);
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon",
};
// Tiny static server over dist/ with an index.html fallback, so no vite
// preview process has to be started or stopped around the capture.
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  let file = path.join(DIST, decodeURIComponent(url.pathname));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, "index.html");
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/?lab${args.families ? "=" + args.families : ""}`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: SCALE });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on("pageerror", (e) => errors.push(`pageerror: ${String(e).slice(0, 300)}`));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForSelector("section.lab-family", { timeout: 15000 });
await page.waitForTimeout(400);

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const fams = page.locator("section.lab-family");
const n = await fams.count();
const index = [];
for (let i = 0; i < n; i++) {
  const f = fams.nth(i);
  const id = await f.getAttribute("data-family");
  const title = await f.locator("h2").first().innerText();
  const variants = await f.locator(".lab-variant").evaluateAll((els) => els.map((e) => e.getAttribute("data-variant")));
  const file = `${id}-${slug(title)}.png`;
  await f.scrollIntoViewIfNeeded();
  await f.screenshot({ path: path.join(OUT, file) });
  index.push({ id, title, variants, file });
  console.log(`${id}  ${title}  [${variants.join("/")}]  → ${file}`);
}
await page.screenshot({ path: path.join(OUT, "_full-page.png"), fullPage: true });
fs.writeFileSync(path.join(OUT, "_index.json"), JSON.stringify({ width: WIDTH, scale: SCALE, families: index, errors }, null, 2));
console.log(`${n} families captured to ${OUT}; console errors: ${errors.length}`);
errors.forEach((e) => console.log("  " + e));
await browser.close();
server.close();
