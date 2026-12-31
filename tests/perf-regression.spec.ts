// Playwright performance & layout stability regression suite.
// Usage: node --experimental-strip-types tests/perf-regression.spec.ts [baseUrl]

import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

interface PlaywrightPage {
  goto(url: string, opts?: { waitUntil?: "load" | "domcontentloaded" | "networkidle" }): Promise<{ status(): number } | null>;
  reload(opts?: { waitUntil?: "load" | "domcontentloaded" | "networkidle" }): Promise<unknown>;
  addInitScript(fn: () => void): Promise<void>;
  on(event: "pageerror", cb: (err: Error) => void): void;
  on(event: "console", cb: (msg: { type(): string; text(): string }) => void): void;
  locator(selector: string): {
    count(): Promise<number>;
    first(): {
      textContent(): Promise<string | null>;
      getAttribute(name: string): Promise<string | null>;
      click(): Promise<void>;
    };
    click(): Promise<void>;
    getAttribute(name: string): Promise<string | null>;
    textContent(): Promise<string | null>;
  };
  evaluate<T, A = void>(fn: (arg: A) => T | Promise<T>, arg?: A): Promise<T>;
  waitForTimeout(ms: number): Promise<void>;
  waitForURL(url: string | RegExp): Promise<void>;
}

interface PlaywrightBrowser {
  newContext(opts?: { viewport?: { width: number; height: number } }): Promise<{
    newPage(): Promise<PlaywrightPage>;
    close(): Promise<void>;
  }>;
  close(): Promise<void>;
}

interface PlaywrightModule {
  chromium: {
    launch(opts?: { executablePath?: string }): Promise<PlaywrightBrowser>;
  };
}

function loadPlaywright(): PlaywrightModule {
  const require = createRequire(import.meta.url);
  const candidate = process.env.PLAYWRIGHT_PACKAGE || "playwright";
  return require(candidate) as PlaywrightModule;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const base = (process.argv[2] ?? process.env.E2E_URL ?? "http://localhost:3000").replace(/\/$/, "");
const blogSlugs = readdirSync(join(process.cwd(), "content", "blog"))
  .filter((file) => file.endsWith(".md"))
  .map((file) => file.replace(/\.md$/, ""));

const primaryRoutes = [
  "/",
  "/work/automl-drug-discovery",
  "/work/rag-qa-assistant",
  "/work/graph-matching-classifier",
  "/blog",
  ...blogSlugs.map((slug) => `/blog/${slug}`),
];

const viewports = [
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "mobile-390x844", width: 390, height: 844 },
];

let passed = 0;
let failed = 0;

async function runCheck(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    const message = error instanceof Error ? error.message : String(error);
    console.error(`FAIL ${name} - ${message}`);
  }
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();

try {
  await runCheck("routes: HTTP 200 and non-empty semantic headings across /, /work/*, /blog/*", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    for (const route of primaryRoutes) {
      const response = await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
      assert(response && response.status() === 200, `${route}: expected HTTP 200, got ${response?.status()}`);
      const h1Text = await page.locator("h1").first().textContent();
      assert(h1Text && h1Text.trim().length > 0, `${route}: missing non-empty <h1>`);
    }

    await context.close();
  });

  await runCheck("theme & links: theme toggles without flash, persists reload, and resume/external links are valid", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(base, { waitUntil: "networkidle" });

    const beforeTheme = await page.evaluate(() => document.documentElement.dataset.theme ?? "light");
    await page.locator("footer .theme-toggle").click();
    const afterTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    assert(afterTheme && afterTheme !== beforeTheme, `Theme failed to toggle (remained ${beforeTheme})`);

    await page.reload({ waitUntil: "domcontentloaded" });
    const immediateTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    assert(immediateTheme === afterTheme, `Theme flashed or lost on reload (got ${immediateTheme}, expected ${afterTheme})`);

    const resumeHref = await page.locator(".nav-resume").getAttribute("href");
    assert(
      resumeHref && resumeHref.startsWith("https://") && !/example\.com|placeholder|todo/i.test(resumeHref),
      `Invalid resume href: ${resumeHref}`,
    );
    for (const redirectPath of ["/resume", "/resume.pdf"]) {
      const res = await fetch(`${base}${redirectPath}`, { redirect: "manual" });
      const location = res.headers.get("location");
      assert(
        res.status === 307 && location === resumeHref,
        `Resume redirect ${redirectPath} failed: status=${res.status}, location=${location}, expected=${resumeHref}`,
      );
    }

    for (const label of ["GitHub", "LinkedIn", "Medium"]) {
      const href = await page.locator(`footer a:has-text("${label}")`).first().getAttribute("href");
      assert(
        href && href.startsWith("https://") && !/example\.com|placeholder|todo/i.test(href),
        `Invalid external link for ${label}: ${href}`,
      );
    }

    await context.close();
  });

  for (const vp of viewports) {
    await runCheck(`perf (${vp.name}): CLS === 0, zero post-load long tasks, INP < 50ms, zero errors`, async () => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number; __longTasks: number[]; __loadedAt: number };
        w.__cls = 0;
        w.__longTasks = [];
        w.__loadedAt = 0;
        window.addEventListener("load", () => {
          w.__loadedAt = performance.now();
        });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
            if (!entry.hadRecentInput) w.__cls += entry.value ?? 0;
          }
        }).observe({ type: "layout-shift", buffered: true });
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (w.__loadedAt > 0 && entry.startTime >= w.__loadedAt && entry.duration > 50) {
                w.__longTasks.push(entry.duration);
              }
            }
          }).observe({ type: "longtask", buffered: true });
        } catch {
          // longtask observer unavailable
        }
      });

      await page.goto(base, { waitUntil: "networkidle" });

      // Full-page scroll + sample metrics
      const scrollMetrics = await page.evaluate(async () => {
        const total = document.body.scrollHeight - window.innerHeight;
        for (let i = 1; i <= 5; i += 1) {
          window.scrollTo({ top: Math.round((total * i) / 5), behavior: "instant" as ScrollBehavior });
          await new Promise((r) => setTimeout(r, 120));
        }
        const w = window as unknown as { __cls: number; __longTasks: number[] };
        return { totalCLS: w.__cls, longTasks: w.__longTasks };
      });

      assert(scrollMetrics.totalCLS === 0, `${vp.name}: expected CLS === 0, got ${scrollMetrics.totalCLS}`);
      assert(
        scrollMetrics.longTasks.length === 0,
        `${vp.name}: expected 0 post-load long tasks > 50ms, got ${JSON.stringify(scrollMetrics.longTasks)}`,
      );

      // Measure click-to-paint latency on theme toggle
      const toggleLatency = await page.evaluate(async () => {
        const btn = document.querySelector<HTMLButtonElement>("footer .theme-toggle");
        if (!btn) return -1;
        const t0 = performance.now();
        btn.click();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return performance.now() - t0;
      });
      assert(toggleLatency >= 0 && toggleLatency < 50, `${vp.name}: theme toggle latency ${toggleLatency.toFixed(2)}ms >= 50ms`);

      // Measure click-to-paint latency on nav link
      const navLatency = await page.evaluate(async () => {
        const link = document.querySelector<HTMLAnchorElement>('nav a[href="#work"]');
        if (!link) return -1;
        const t0 = performance.now();
        link.click();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return performance.now() - t0;
      });
      assert(navLatency >= 0 && navLatency < 50, `${vp.name}: nav link click-to-paint latency ${navLatency.toFixed(2)}ms >= 50ms`);

      // Navigate to a case study route via click and ensure zero errors
      await page.locator(".project-link").first().click();
      await page.waitForURL(/\/work\//);
      await page.waitForTimeout(150);

      assert(errors.length === 0, `${vp.name}: console/page errors: ${errors.join(" | ")}`);
      console.log(
        `     metrics (${vp.name}): cls=${scrollMetrics.totalCLS}, longTasks=${scrollMetrics.longTasks.length}, toggleLatency=${toggleLatency.toFixed(2)}ms, navLatency=${navLatency.toFixed(2)}ms`,
      );
      await context.close();
    });
  }
} finally {
  await browser.close();
}

console.log(`\nPerf regression summary: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
