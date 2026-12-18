// Browser E2E suite: functionality, responsive layouts, scroll/animation smoothness, and zoom-in view.
// Usage: node scripts/e2e.mjs [baseUrl]
// Requires Playwright Chromium (in CI: `npm install --no-save playwright && npx playwright install --with-deps chromium`).

const base = (process.argv[2] ?? process.env.E2E_URL ?? "http://localhost:3000").replace(/\/$/, "");
const { chromium } = await import("playwright");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function runTest(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name} - ${error.message}`);
  }
}

async function checkNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert(
    metrics.scrollWidth <= metrics.innerWidth + 1,
    `${label}: horizontal overflow detected (scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth})`,
  );
}

const browser = await chromium.launch();

try {
  // 1. Core Functionality: zero runtime errors, navigation, theme toggle + persistence, routes
  await runTest("functionality: homepage loads cleanly, theme persists, and routes navigate", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto(base, { waitUntil: "networkidle" });

    // Viewport meta must not block user zoom / pinch-zoom
    const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute("content");
    assert(viewportMeta && !/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(viewportMeta), `Viewport blocks zoom: ${viewportMeta}`);

    // Theme toggle cycles system -> light -> dark -> system and persists manual choice across reload
    const toggleBtn = page.locator("header .theme-toggle");
    assert((await toggleBtn.getAttribute("data-mode")) === "system", "Expected default theme mode to be system");
    await toggleBtn.click();
    assert((await toggleBtn.getAttribute("data-mode")) === "light", "Expected first click to select light mode");
    await toggleBtn.click();
    assert((await toggleBtn.getAttribute("data-mode")) === "dark", "Expected second click to select dark mode");
    assert((await page.evaluate(() => document.documentElement.dataset.theme)) === "dark", "Expected dark theme active");
    await page.reload({ waitUntil: "networkidle" });
    assert((await page.evaluate(() => document.documentElement.dataset.theme)) === "dark", "Dark theme did not persist after reload");
    assert((await page.locator("header .theme-toggle").getAttribute("data-mode")) === "dark", "Dark mode did not persist after reload");
    await page.locator("header .theme-toggle").click();
    assert((await page.locator("header .theme-toggle").getAttribute("data-mode")) === "system", "Expected third click to return to system mode");

    // Case study navigation & next-project link
    const firstProjectHref = await page.locator(".project-link").first().getAttribute("href");
    assert(firstProjectHref && firstProjectHref.startsWith("/work/"), `Invalid project link: ${firstProjectHref}`);
    await page.locator(".project-link").first().click();
    await page.waitForURL(`**${firstProjectHref}`);
    await page.locator("article.case-study h1").waitFor({ state: "visible" });
    assert((await page.locator("article.case-study h1").count()) === 1, "Case study missing h1");
    assert((await page.locator(".case-facts dt").count()) >= 3, "Case study missing facts");
    const nextHref = await page.locator(".next-case").getAttribute("href");
    assert(nextHref && nextHref.startsWith("/work/"), `Invalid next project link: ${nextHref}`);
    await page.locator(".next-case").click();
    await page.waitForURL(`**${nextHref}`);

    // Blog index and post navigation
    await page.goto(`${base}/blog`, { waitUntil: "networkidle" });
    const postCount = await page.locator(".entry-row").count();
    assert(postCount >= 1, `Expected blog posts on /blog, found ${postCount}`);
    const firstPostHref = await page.locator(".entry-row").first().getAttribute("href");
    assert(firstPostHref && firstPostHref.startsWith("/blog/"), `Invalid blog post link: ${firstPostHref}`);
    await page.locator(".entry-row").first().click();
    await page.waitForURL(`**${firstPostHref}`);
    await page.locator("article.post h1").waitFor({ state: "visible" });
    assert((await page.locator("article.post h1").count()) === 1, "Blog post missing h1");

    assert(errors.length === 0, `Runtime console/page errors: ${errors.join(" | ")}`);
    await context.close();
  });

  // 2. Responsive Layout across Mobile, Tablet, Laptop, and Ultrawide viewports
  const viewports = [
    { name: "small-mobile-320", width: 320, height: 568, expectedCols: 1 },
    { name: "mobile-375", width: 375, height: 812, expectedCols: 1 },
    { name: "tablet-768", width: 768, height: 1024, expectedCols: 2 },
    { name: "laptop-1280", width: 1280, height: 800, expectedCols: 3 },
    { name: "desktop-1920", width: 1920, height: 1080, expectedCols: 3 },
  ];

  for (const vp of viewports) {
    await runTest(`responsive (${vp.name}): no overflow, sticky header, and ${vp.expectedCols}-col grid`, async () => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();

      await page.goto(base, { waitUntil: "networkidle" });
      await checkNoHorizontalOverflow(page, `${vp.name} /`);

      // Check sticky header visibility and height
      const headerBox = await page.locator("header.global-nav").boundingBox();
      assert(headerBox && headerBox.height >= 44 && headerBox.height <= 90, `${vp.name}: unexpected header height ${headerBox?.height}`);

      // Verify project grid column count matches responsive CSS breakpoints
      const cols = await page.evaluate(() => {
        const rail = document.querySelector(".project-rail");
        if (!rail) return 0;
        return getComputedStyle(rail).gridTemplateColumns.trim().split(/\s+/).length;
      });
      assert(cols === vp.expectedCols, `${vp.name}: expected ${vp.expectedCols} project columns, got ${cols}`);

      // Check case study and blog pages at this viewport too
      const projectHref = await page.locator(".project-link").first().getAttribute("href");
      await page.goto(`${base}${projectHref}`, { waitUntil: "networkidle" });
      await checkNoHorizontalOverflow(page, `${vp.name} ${projectHref}`);

      await page.goto(`${base}/blog`, { waitUntil: "networkidle" });
      await checkNoHorizontalOverflow(page, `${vp.name} /blog`);

      await context.close();
    });
  }

  // 3. Smoothness, Scroll Stability (CLS), Reveal Animations, and Reduced Motion
  await runTest("smoothness: low CLS, smooth scroll frames, and reveal animations complete", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.goto(base, { waitUntil: "networkidle" });

    // Smoothly scroll through the entire page while sampling requestAnimationFrame deltas
    const scrollStats = await page.evaluate(async () => {
      const totalHeight = document.body.scrollHeight - window.innerHeight;
      const steps = 10;
      const frameDeltas = [];
      let last = performance.now();
      let running = true;

      function sample(now) {
        frameDeltas.push(now - last);
        last = now;
        if (running) requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);

      for (let i = 1; i <= steps; i += 1) {
        window.scrollTo({ top: Math.round((totalHeight * i) / steps), behavior: "smooth" });
        await new Promise((r) => setTimeout(r, 220));
      }
      await new Promise((r) => setTimeout(r, 850));
      running = false;

      const sorted = [...frameDeltas].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
      const stuckInvisible = [...document.querySelectorAll("section")].filter(
        (el) => Number.parseFloat(getComputedStyle(el).opacity) < 0.9,
      ).length;

      return {
        cls: window.__cls ?? 0,
        frameCount: frameDeltas.length,
        medianFrameMs: median,
        stuckInvisible,
      };
    });

    assert(scrollStats.cls < 0.1, `CLS too high: ${scrollStats.cls.toFixed(4)} (expected < 0.1)`);
    assert(scrollStats.frameCount >= 20, `Too few animation frames sampled: ${scrollStats.frameCount}`);
    assert(scrollStats.medianFrameMs < 50, `Scroll animation frame pacing sluggish: median ${scrollStats.medianFrameMs.toFixed(1)}ms`);
    assert(scrollStats.stuckInvisible === 0, `${scrollStats.stuckInvisible} sections remained invisible after scroll`);

    await context.close();
  });

  await runTest("smoothness (reduced motion): sections render immediately without animation lock", async () => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto(base, { waitUntil: "networkidle" });

    const heroOpacity = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.querySelector(".apple-hero")).opacity));
    assert(heroOpacity >= 0.99, `Hero not immediately visible under reduced motion (opacity=${heroOpacity})`);
    await context.close();
  });

  await runTest("navigation: active section highlights on scroll and sub-routes with bold-only style", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.goto(base, { waitUntil: "networkidle" });
    assert((await page.locator("nav a.is-active").count()) === 0, "Expected no active nav link at top of homepage");

    const layout = await page.evaluate(() => {
      const header = document.querySelector(".nav-inner")?.getBoundingClientRect();
      const mark = document.querySelector(".mark")?.getBoundingClientRect();
      const nav = document.querySelector("nav")?.getBoundingClientRect();
      const actions = document.querySelector(".nav-actions")?.getBoundingClientRect();
      if (!header || !mark || !nav || !actions) return null;
      return {
        headerMid: header.left + header.width / 2,
        navMid: nav.left + nav.width / 2,
        markMid: mark.left + mark.width / 2,
        actionsMid: actions.left + actions.width / 2,
        headerWidth: header.width,
      };
    });
    assert(layout, "Header layout elements missing");
    assert(layout.markMid < layout.headerWidth / 3, `Expected brand logo on left, got mid=${layout.markMid}`);
    assert(layout.actionsMid > (layout.headerWidth * 2) / 3, `Expected résumé on right, got mid=${layout.actionsMid}`);
    assert(Math.abs(layout.navMid - layout.headerMid) <= 12, `Expected nav centered (navMid=${layout.navMid}, headerMid=${layout.headerMid})`);

    await page.evaluate(() => document.getElementById("about").scrollIntoView());
    await page.waitForTimeout(400);

    const activeState = await page.evaluate(() => {
      const el = document.querySelector("nav a.is-active");
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        text: el.textContent?.trim(),
        ariaCurrent: el.getAttribute("aria-current"),
        fontWeight: Number.parseInt(style.fontWeight, 10),
        backgroundColor: style.backgroundColor,
      };
    });

    assert(activeState && activeState.text === "About", `Expected active nav link to be "About", got ${activeState?.text}`);
    assert(activeState.ariaCurrent === "location", `Expected aria-current="location", got ${activeState.ariaCurrent}`);
    assert(activeState.fontWeight >= 600, `Expected bold fontWeight >= 600, got ${activeState.fontWeight}`);
    assert(
      activeState.backgroundColor === "transparent" || activeState.backgroundColor === "rgba(0, 0, 0, 0)",
      `Expected transparent background on active nav link, got ${activeState.backgroundColor}`,
    );

    await page.goto(`${base}/blog`, { waitUntil: "networkidle" });
    const blogActive = await page.locator("nav a.is-active").textContent();
    assert(blogActive?.trim() === "Writing", `Expected active nav link on /blog to be "Writing", got ${blogActive}`);

    await context.close();
  });

  // 4. Zoom-In View (125%, 150%, 200% browser zoom + 400% WCAG reflow)
  const zoomLevels = [
    { label: "125% zoom", zoom: 1.25, width: 1280, height: 800, scale: 1.25 },
    { label: "150% zoom", zoom: 1.5, width: 1280, height: 800, scale: 1.5 },
    { label: "200% zoom", zoom: 2.0, width: 1280, height: 800, scale: 2 },
    { label: "400% WCAG reflow (320px CSS width)", zoom: 1.0, width: 320, height: 640, scale: 4 },
  ];

  for (const level of zoomLevels) {
    await runTest(`zoom-in view (${level.label}): clean reflow, no overflow, readable CTAs`, async () => {
      const effectiveWidth = Math.round(level.width / level.zoom);
      const effectiveHeight = Math.round(level.height / level.zoom);
      const context = await browser.newContext({
        viewport: { width: effectiveWidth, height: effectiveHeight },
        deviceScaleFactor: level.scale,
      });
      const page = await context.newPage();

      await page.goto(base, { waitUntil: "networkidle" });
      await checkNoHorizontalOverflow(page, `${level.label} /`);

      // Hero heading & primary CTA must remain visible within viewport width
      const heroCheck = await page.evaluate(() => {
        const h1 = document.querySelector(".apple-hero h1")?.getBoundingClientRect();
        const cta = document.querySelector(".hero-actions .button.primary")?.getBoundingClientRect();
        const resume = document.querySelector(".nav-resume")?.getBoundingClientRect();
        return {
          innerWidth: window.innerWidth,
          h1Ok: Boolean(h1 && h1.width > 0 && h1.right <= window.innerWidth + 2),
          ctaOk: Boolean(cta && cta.width > 0 && cta.right <= window.innerWidth + 2),
          resumeOk: Boolean(resume && resume.width > 0 && resume.right <= window.innerWidth + 2),
        };
      });

      assert(heroCheck.h1Ok, `${level.label}: hero heading clipped or overflows viewport`);
      assert(heroCheck.ctaOk, `${level.label}: primary CTA button clipped or overflows viewport`);
      assert(heroCheck.resumeOk, `${level.label}: résumé header action clipped or overflows viewport`);

      await context.close();
    });
  }
} finally {
  await browser.close();
}

console.log(`\nE2E summary: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
