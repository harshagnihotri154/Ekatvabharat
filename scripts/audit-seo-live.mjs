import { mkdir, writeFile } from "node:fs/promises";
import { seoPages, siteUrl } from "../src/seo/pages.js";

// Read-only deployment check. No browser analytics, forms, payments or credentials.
const origin = new URL(process.argv[2] || siteUrl).origin;
const checks = [];
function record(path, check, pass, actual) {
  checks.push({ path, check, pass, ...(actual === undefined ? {} : { actual }) });
}
async function get(path, options = {}) {
  return fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(20000), ...options });
}
async function inspect(path, seo) {
  try {
    const response = await get(path);
    record(path, "HTTP 200 without redirect", response.status === 200, response.status);
    const html = await response.text();
    record(path, "Prerendered main heading", /<h1[\s>]/.test(html));
    if (seo.noindex) {
      record(path, "Excluded from indexing", /name="robots"[^>]*content="noindex/.test(html));
    } else {
      const canonical = html.match(/rel="canonical"\s+href="([^"]+)"/)?.[1];
      record(path, "Canonical matches production hostname", canonical === siteUrl + path, canonical || "missing");
      record(path, "Structured data present", html.includes('type="application/ld+json"'));
    }
  } catch (error) { record(path, "Reachable", false, error.message); }
}
// Bounded concurrency to keep the audit gentle on the public site.
const pages = Object.entries(seoPages);
for (let i = 0; i < pages.length; i += 3) await Promise.all(pages.slice(i, i + 3).map(([path, seo]) => inspect(path, seo)));
for (const path of ["/robots.txt", "/sitemap.xml"]) {
  try {
    const response = await get(path);
    const body = await response.text();
    record(path, "HTTP 200", response.status === 200, response.status);
    if (path === "/robots.txt") {
      record(path, "Canonical sitemap declared", body.includes(`Sitemap: ${siteUrl}/sitemap.xml`));
    } else {
      const urls = [...body.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
      const expected = pages.filter(([, seo]) => !seo.noindex).map(([page]) => siteUrl + page);
      record(path, "Exactly the public canonical pages", urls.length === expected.length && expected.every(url => urls.includes(url)));
    }
  } catch (error) { record(path, "Reachable", false, error.message); }
}
for (const [path, target] of [["/about/", "/about"], ["/about/index.html", "/about"], ["/index.html", "/"]]) {
  try {
    const response = await get(path + "?source=seo-audit");
    const location = new URL(response.headers.get("location") || path, origin);
    record(path, "Permanent redirect preserving query", [301, 308].includes(response.status) && location.pathname === target && location.search === "?source=seo-audit", { status: response.status, location: response.headers.get("location") });
  } catch (error) { record(path, "Reachable", false, error.message); }
}
try {
  const response = await get("/seo-audit-missing-page");
  const html = await response.text();
  record("/seo-audit-missing-page", "True 404 and noindex", response.status === 404 && /name="robots"[^>]*content="noindex/.test(html), response.status);
} catch (error) { record("/seo-audit-missing-page", "Reachable", false, error.message); }
const report = { checkedAt: new Date().toISOString(), origin, passed: checks.filter(check => check.pass).length, failed: checks.filter(check => !check.pass).length, checks };
await mkdir("artifacts", { recursive: true });
await writeFile("artifacts/seo-live-audit.json", JSON.stringify(report, null, 2) + "\n");
console.log(`${report.passed} passed, ${report.failed} failed. Report: artifacts/seo-live-audit.json`);
for (const check of checks.filter(check => !check.pass)) console.log(`FAIL ${check.path}: ${check.check}`);
if (report.failed) process.exitCode = 1;
