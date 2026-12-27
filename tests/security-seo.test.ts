// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BlogIndex, { metadata as blogIndexMetadata } from "@/app/blog/page";
import BlogPost, { generateMetadata as blogPostMetadata } from "@/app/blog/[slug]/page";
import GlobalError from "@/app/global-error";
import NotFound from "@/app/not-found";
import CaseStudyPage, { generateMetadata as caseStudyMetadata } from "@/app/work/[slug]/page";
import { getCaseStudies } from "@/lib/case-studies";
import { themeStorageKey } from "@/lib/theme";
import { getPosts } from "@/lib/writing";
import nextConfig from "@/next.config";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

describe("Content-Security-Policy in next.config.ts", () => {
  it("sets strict CSP directives with analytics, Sentry, fonts, and no upgrade-insecure-requests", async () => {
    const headerGroups = await nextConfig.headers?.();
    const rootHeaders = headerGroups?.find((g) => g.source === "/:path*")?.headers ?? [];
    const csp = rootHeaders.find((h) => h.key === "Content-Security-Policy")?.value ?? "";

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("https://va.vercel-scripts.com");
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("https://vitals.vercel-insights.com");
    expect(csp).toContain("https://*.ingest.sentry.io");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("upgrade-insecure-requests");

    const configSource = readFileSync(join(process.cwd(), "next.config.ts"), "utf8");
    expect(configSource).toContain('const isDev = process.env.NODE_ENV === "development"');
    expect(configSource).toContain('${isDev ? " \'unsafe-eval\'" : ""}');

    vi.stubEnv("NODE_ENV", "development");
    vi.resetModules();
    const { default: devConfig } = await import("@/next.config");
    const devHeaders = await devConfig.headers?.();
    const devCsp =
      devHeaders?.find((g) => g.source === "/:path*")?.headers.find((h) => h.key === "Content-Security-Policy")?.value ??
      "";
    expect(devCsp).toContain("'unsafe-eval'");

    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { default: prodConfig } = await import("@/next.config");
    const prodHeaders = await prodConfig.headers?.();
    const prodCsp =
      prodHeaders?.find((g) => g.source === "/:path*")?.headers.find((h) => h.key === "Content-Security-Policy")?.value ??
      "";
    expect(prodCsp).not.toContain("'unsafe-eval'");

    vi.unstubAllEnvs();
  });
});

describe("canonical URLs, JSON-LD, decorative spans, and landmark ordering", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      media: "",
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("defines canonical URLs on /blog, /blog/[slug], and /work/[slug]", async () => {
    expect(blogIndexMetadata.alternates?.canonical).toBe("/blog");

    const post = getPosts()[0];
    const postMeta = await blogPostMetadata({ params: Promise.resolve({ slug: post.slug }) });
    expect(postMeta.alternates?.canonical).toBe(`/blog/${post.slug}`);
    expect(postMeta.openGraph).toMatchObject({ url: `/blog/${post.slug}` });

    const study = getCaseStudies()[0];
    const studyMeta = await caseStudyMetadata({ params: Promise.resolve({ slug: study.slug }) });
    expect(studyMeta.alternates?.canonical).toBe(`/work/${study.slug}`);
    expect(studyMeta.openGraph).toMatchObject({ url: `/work/${study.slug}` });
  });

  it("renders JSON-LD with escaped '<' and proper landmark hierarchy on blog and case study routes", async () => {
    const post = getPosts()[0];
    const { container: postContainer } = render(await BlogPost({ params: Promise.resolve({ slug: post.slug }) }));
    const postJsonLd = postContainer.querySelector('script[type="application/ld+json"]');
    expect(postJsonLd).toBeTruthy();
    expect(JSON.parse(postJsonLd!.textContent ?? "{}")).toMatchObject({
      "@type": "BlogPosting",
      headline: post.title,
    });

    const postMain = postContainer.querySelector("main#main-content");
    const postHeader = postContainer.querySelector("header.global-nav");
    const postFooter = postContainer.querySelector("footer");
    expect(postMain?.getAttribute("tabindex")).toBe("-1");
    expect(postHeader).toBeTruthy();
    expect(postFooter).toBeTruthy();
    expect(postMain?.contains(postHeader!)).toBe(false);
    expect(postMain?.contains(postFooter!)).toBe(false);
    cleanup();

    const study = getCaseStudies()[0];
    const { container: studyContainer } = render(await CaseStudyPage({ params: Promise.resolve({ slug: study.slug }) }));
    const studyJsonLd = studyContainer.querySelector('script[type="application/ld+json"]');
    expect(studyJsonLd).toBeTruthy();
    expect(JSON.parse(studyJsonLd!.textContent ?? "{}")).toMatchObject({
      "@type": "CreativeWork",
      name: study.project.title,
    });

    const studyMain = studyContainer.querySelector("main#main-content");
    const studyHeader = studyContainer.querySelector("header.global-nav");
    const studyFooter = studyContainer.querySelector("footer");
    expect(studyMain?.getAttribute("tabindex")).toBe("-1");
    expect(studyMain?.contains(studyHeader!)).toBe(false);
    expect(studyMain?.contains(studyFooter!)).toBe(false);

    for (const word of studyContainer.querySelectorAll(".project-word")) {
      expect(word.getAttribute("aria-hidden")).toBe("true");
    }
    cleanup();

    const blogSlugSource = readFileSync(join(process.cwd(), "app", "blog", "[slug]", "page.tsx"), "utf8");
    const workSlugSource = readFileSync(join(process.cwd(), "app", "work", "[slug]", "page.tsx"), "utf8");
    expect(blogSlugSource).toContain('.replace(/</g, "\\\\u003c")');
    expect(workSlugSource).toContain('.replace(/</g, "\\\\u003c")');
    expect(blogSlugSource).toContain("sanitizeHtml(post.html)");
    expect(workSlugSource).toContain("sanitizeHtml(study.html)");
  });

  it("marks decorative .project-word spans aria-hidden and keeps header/footer outside main on /blog and 404", () => {
    const { container: blogContainer } = render(createElement(BlogIndex));
    const words = blogContainer.querySelectorAll(".project-word");
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) {
      expect(word.getAttribute("aria-hidden")).toBe("true");
    }
    const blogMain = blogContainer.querySelector("main#main-content");
    expect(blogMain?.getAttribute("tabindex")).toBe("-1");
    expect(blogMain?.contains(blogContainer.querySelector("header.global-nav")!)).toBe(false);
    expect(blogMain?.contains(blogContainer.querySelector("footer")!)).toBe(false);
    cleanup();

    const { container: notFoundContainer } = render(createElement(NotFound));
    const nfMain = notFoundContainer.querySelector("main#main-content");
    expect(nfMain?.getAttribute("tabindex")).toBe("-1");
    expect(nfMain?.contains(notFoundContainer.querySelector("header.global-nav")!)).toBe(false);
    expect(nfMain?.contains(notFoundContainer.querySelector("footer")!)).toBe(false);
  });
});

describe("global-error.tsx and .githooks/pre-commit cleanup", () => {
  it("uses theme-aware CSS variables and Ubuntu fallback without hardcoded light-mode inline styles", () => {
    const source = readFileSync(join(process.cwd(), "app", "global-error.tsx"), "utf8");
    expect(source).not.toMatch(/style=\{\{/);
    expect(source).toContain("prefers-color-scheme: dark");
    expect(source).toContain('[data-theme="dark"]');
    expect(source).toContain("Ubuntu");
    expect(source).toContain(themeStorageKey === "portfolio-theme" ? "themeStorageKey" : themeStorageKey);

    const html = renderToStaticMarkup(createElement(GlobalError, { error: new Error("boom"), reset: () => {} }));
    expect(html).toContain("Something went wrong.");
    expect(html).toContain("global-error-btn");
    expect(html).not.toContain('style="');
  });

  it("removes hardcoded local user path from .githooks/pre-commit", () => {
    const hook = readFileSync(join(process.cwd(), ".githooks", "pre-commit"), "utf8");
    expect(hook).not.toContain("MUTHUVU");
  });
});
