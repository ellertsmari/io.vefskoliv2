// Log in via the sign-in form with Playwright, then run Lighthouse on the LMS
// pages using the resulting session cookie. Credentials come from env:
//   LH_EMAIL=... LH_PASSWORD=... node scripts/lighthouseLms.mjs [outDir]
// Assumes a server on http://localhost:3000 (npm start with AUTH_TRUST_HOST=true).
import { spawnSync, execSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.LH_BASE ?? "http://localhost:3000";
const OUT = process.argv[2] ?? "docs/lighthouse-lms";
const ROUTES = [
  "/LMS/dashboard", "/LMS/calendar", "/LMS/docs", "/LMS/edit-guides",
  "/LMS/groups", "/LMS/live", "/LMS/people", "/LMS/reports", "/LMS/resources",
  "/halloffame", "/guides",
];
const { LH_EMAIL, LH_PASSWORD } = process.env;
if (!LH_EMAIL || !LH_PASSWORD) { console.error("Set LH_EMAIL and LH_PASSWORD"); process.exit(1); }

// playwright is installed globally, not in the project; resolve it by absolute path
const globalRoot = execSync("npm root -g", { encoding: "utf8" }).trim();
const { chromium } = await import(pathToFileURL(join(globalRoot, "playwright/index.mjs")).href);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/signin`);
await page.fill('input[name="email"]', LH_EMAIL);
await page.fill('input[name="password"]', LH_PASSWORD);
await Promise.all([
  page.waitForURL((u) => !u.pathname.startsWith("/signin"), { timeout: 30000 }),
  page.click('button[type="submit"]'),
]);
console.log("logged in, landed on", page.url());
const cookies = await page.context().cookies(BASE);
await browser.close();
const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

mkdirSync(OUT, { recursive: true });
const summary = [];
for (const route of ROUTES) {
  const name = route.replace(/\//g, "_");
  const outPath = join(OUT, name);
  const r = spawnSync("lighthouse", [
    `${BASE}${route}`,
    "--chrome-flags=--headless=new",
    `--extra-headers=${JSON.stringify({ Cookie: cookieHeader })}`,
    "--output=json", "--output=html", `--output-path=${outPath}`, "--quiet",
  ], { encoding: "utf8" });
  try {
    const rep = JSON.parse(readFileSync(`${outPath}.report.json`, "utf8"));
    const s = Object.fromEntries(Object.entries(rep.categories).map(([k, v]) => [k, Math.round((v.score ?? 0) * 100)]));
    const a = rep.audits;
    const dv = (k) => a[k]?.displayValue ?? "-";
    summary.push({ route, final: rep.finalDisplayedUrl, ...s, lcp: dv("largest-contentful-paint"), tbt: dv("total-blocking-time"), cls: dv("cumulative-layout-shift") });
    console.log(route, s, "LCP", dv("largest-contentful-paint"), "final:", rep.finalDisplayedUrl);
  } catch (e) {
    console.log(route, "FAILED", (r.stderr || "").split("\n").filter((l) => !/^\s+at /.test(l)).slice(-3).join(" | "));
  }
}
console.table(summary);
