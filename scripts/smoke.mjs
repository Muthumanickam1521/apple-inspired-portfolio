// Smoke test for a running server: `npm run smoke` (after `npm run build && npm start`).
// Usage: node scripts/smoke.mjs [baseUrl]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const portfolio = parse(readFileSync(join(process.cwd(), "content", "portfolio.yml"), "utf8"));
const blogSlugs = readdirSync(join(process.cwd(), "content", "blog"))
  .filter((file) => file.endsWith(".md"))
  .map((file) => file.replace(/\.md$/, ""));

const checks = [
  { path: "/", status: 200, contains: "<h1" },
  { path: "/blog", status: 200, contains: "<html" },
  { path: "/resume", status: 307, location: portfolio.profile.resume, redirect: "manual" },
  { path: "/resume.pdf", status: 307, location: portfolio.profile.resume, redirect: "manual" },
  { path: "/robots.txt", status: 200, contains: "Sitemap:" },
  { path: "/sitemap.xml", status: 200, contains: "<urlset" },
  { path: "/opengraph-image", status: 200, type: "image/png" },
  { path: "/blog/opengraph-image", status: 200, type: "image/png" },
  ...portfolio.projects.map((project) => ({
    path: `/work/${project.slug}`,
    status: 200,
    contains: project.title,
  })),
  ...blogSlugs.map((slug) => ({
    path: `/blog/${slug}`,
    status: 200,
    contains: "<article",
  })),
  { path: "/this-page-does-not-exist", status: 404 },
];

let failed = 0;
for (const check of checks) {
  try {
    const res = await fetch(base + check.path, { redirect: check.redirect ?? "follow", signal: AbortSignal.timeout(20_000) });
    const body = check.contains ? await res.text() : "";
    const problems = [];
    if (res.status !== check.status) problems.push(`status ${res.status}, expected ${check.status}`);
    if (check.location && res.headers.get("location") !== check.location) {
      problems.push(`location ${res.headers.get("location")}, expected ${check.location}`);
    }
    if (check.contains && !body.includes(check.contains)) problems.push(`body missing "${check.contains}"`);
    if (check.type && !(res.headers.get("content-type") ?? "").includes(check.type)) {
      problems.push(`content-type ${res.headers.get("content-type")}`);
    }
    console.log(`${problems.length ? "FAIL" : "ok  "} ${check.path}${problems.length ? ` - ${problems.join("; ")}` : ""}`);
    failed += problems.length ? 1 : 0;
  } catch (error) {
    console.log(`FAIL ${check.path} - ${error.message}`);
    failed += 1;
  }
}
process.exit(failed ? 1 : 0);
