// Smoke test: opens each public page at a phone and a desktop size, in light and dark and fails on any uncaught error or console error.
// Usage: npm run build && npx vite preview --port 5555 (in another shell), then: node scripts/smoke-pages.cjs [baseUrl]
// Uses the Chromium that Playwright ships in this environment; set CHROME_PATH to override.
const { chromium } = require("playwright");

async function main() {
const base = (process.argv[2] ?? "http://localhost:5555/chess/").replace(/\/?$/, "/");
const pages = ["", "settings/", "status/", "changelog/", "brand/"];
const viewports = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];
const schemes = ["light", "dark"];

const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const browser = await chromium.launch({ ...launchOptions, args: ["--no-sandbox"] });
const failures = [];
try {
  for (const vp of viewports) {
    for (const scheme of schemes) for (const path of pages) {
      const url = base + path;
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: scheme });
      const page = await context.newPage();
      const problems = [];
      page.on("pageerror", (e) => problems.push(`uncaught: ${e.message}`));
      // The remote-control host endpoint is served by the Cloudflare Worker (worker/bridge.ts), not by `vite preview`,
      // so the home page logs a 404 and a JSON parse error for it there. Ignore only that known preview-only pair.
      const previewOnly = (text) => text.includes("status of 404") || text.includes("Unexpected token '<'");
      // The home page also asks api.github.com for the CI badge; anonymous calls get rate-limited (403) and that is not our bug.
      const thirdParty = (url) => url.includes("api.github.com");
      page.on("response", (r) => { if (r.status() >= 400 && !r.url().includes("/remote/host/") && !thirdParty(r.url())) problems.push(`HTTP ${r.status()} ${r.url()}`); });
      page.on("console", (m) => { if (m.type() === "error" && !previewOnly(m.text()) && !thirdParty(m.location().url || "")) problems.push(`console: ${m.text()}`); });
      try {
        const response = await page.goto(url, { waitUntil: "load", timeout: 30000 });
        if (!response || !response.ok()) problems.push(`HTTP ${response?.status() ?? "no response"}`);
        await page.waitForTimeout(500);
      } catch (e) {
        problems.push(`navigation: ${e.message.split("\n")[0]}`);
      }
      await context.close();
      const label = `${vp.name} ${scheme} ${url}`;
      if (problems.length) failures.push({ label, problems });
      console.log(`${problems.length ? "FAIL" : "ok  "} ${label}`);
    }
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error("\nSmoke test failed:");
  for (const f of failures) for (const p of f.problems) console.error(`  ${f.label}: ${p}`);
  process.exit(1);
}
console.log(`\nAll ${viewports.length * schemes.length * pages.length} page loads are clean.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
