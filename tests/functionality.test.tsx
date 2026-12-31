// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));
import BlogIndex from "@/app/blog/page";
import BlogPost, { generateMetadata as blogMetadata, generateStaticParams as blogStaticParams } from "@/app/blog/[slug]/page";
import NotFound from "@/app/not-found";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import CaseStudyPage, { generateMetadata as caseMetadata, generateStaticParams as caseStaticParams } from "@/app/work/[slug]/page";
import { Reveal } from "@/components/reveal";
import { getCaseStudies } from "@/lib/case-studies";
import { getPortfolio } from "@/lib/portfolio";
import { getPosts } from "@/lib/writing";

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

function stubBrowserAPIs(reducedMotion = false) {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reducedMotion && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

describe("homepage functionality", () => {
  beforeEach(() => stubBrowserAPIs(false));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders all core sections, migrated projects, experience, education, and links", () => {
    const content = getPortfolio();
    const { container } = render(<Home />);

    // Required in-page section anchors
    for (const id of ["top", "work", "about", "experience", "writing", "contact"]) {
      expect(container.querySelector(`#${id}`), `section #${id}`).toBeTruthy();
    }

    // Update banner renders prominently with message and looping SVG animation
    const banner = container.querySelector(".update-banner");
    expect(banner).toBeTruthy();
    expect(banner?.textContent).toContain("I am updating my website.");
    expect(banner?.textContent).toContain("Thanks for visiting :)");
    expect(banner?.querySelector("svg.update-art")).toBeTruthy();

    // Hero content & contact CTA
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(content.profile.role);
    expect(container.textContent).toContain(content.profile.intro);
    const mailLinks = container.querySelectorAll(`a[href="mailto:${content.profile.email}"]`);
    expect(mailLinks.length).toBeGreaterThanOrEqual(2);
    const resumeLinks = container.querySelectorAll(`a[href="${content.profile.resume}"]`);
    expect(resumeLinks.length).toBeGreaterThanOrEqual(2);

    // Every project tile links to its case study page and shows tech-stack tags
    for (const project of content.projects) {
      const link = container.querySelector(`a[href="/work/${project.slug}"]`);
      expect(link, `project link /work/${project.slug}`).toBeTruthy();
      expect(link?.textContent).toContain(project.title);
      if (project.tags.length > 0) {
        expect(link?.textContent).toContain(project.tags[0]);
      }
    }

    // Experience & education entries are rendered
    for (const exp of content.experience) {
      expect(container.textContent).toContain(exp.company);
      expect(container.textContent).toContain(exp.role);
    }
    for (const edu of content.education) {
      expect(container.textContent).toContain(edu.institution);
    }

    // Open source contributions render with PR links
    if (content.openSource && content.openSource.length > 0) {
      expect(container.querySelector("#open-source")).toBeTruthy();
      for (const item of content.openSource) {
        expect(container.textContent).toContain(item.repo);
        expect(container.querySelector(`a[href="${item.prUrl}"]`)).toBeTruthy();
      }
    }

    // Writing section links to /blog and up to 3 latest posts as cards
    expect(container.querySelector('a[href="/blog"]')).toBeTruthy();
    expect(container.querySelectorAll(".writing-card").length).toBeGreaterThan(0);
    for (const post of getPosts().slice(0, 3)) {
      expect(container.querySelector(`a[href="/blog/${post.slug}"]`)).toBeTruthy();
    }

    // Minimal low-cognitive-load homepage omits Capabilities, Certifications & beyond, dates, numbers, and arrows on cards
    expect(container.querySelector(".capabilities")).toBeNull();
    expect(container.querySelector(".interests")).toBeNull();
    expect(container.querySelectorAll("time").length).toBe(0);
    expect(container.querySelector(".project-index")).toBeNull();
    expect(container.querySelector(".project-mark")).toBeNull();
  });
});

describe("case study and blog routes", () => {
  beforeEach(() => stubBrowserAPIs(false));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("generates static params and renders every case study page", async () => {
    const studies = getCaseStudies();
    expect(caseStaticParams()).toEqual(studies.map((s) => ({ slug: s.slug })));

    for (const study of studies) {
      const meta = await caseMetadata({ params: Promise.resolve({ slug: study.slug }) });
      expect(meta.title).toBe(study.project.title);

      const { container } = render(await CaseStudyPage({ params: Promise.resolve({ slug: study.slug }) }));
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(study.project.title);
      expect(container.querySelector('a[href="/#work"]')).toBeTruthy();
      cleanup();
    }
  });

  it("renders the blog index and every blog post page", async () => {
    const posts = getPosts();
    expect(blogStaticParams()).toEqual(posts.map((p) => ({ slug: p.slug })));

    const { container: indexContainer } = render(<BlogIndex />);
    for (const post of posts) {
      expect(indexContainer.querySelector(`a[href="/blog/${post.slug}"]`)).toBeTruthy();
    }
    cleanup();

    for (const post of posts) {
      const meta = await blogMetadata({ params: Promise.resolve({ slug: post.slug }) });
      expect(meta.title).toBe(post.title);

      const { container } = render(await BlogPost({ params: Promise.resolve({ slug: post.slug }) }));
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(post.title);
      expect(container.querySelector('a[href="/blog"]')).toBeTruthy();
      cleanup();
    }
  });
});

describe("responsive design, smoothness, and zoom accessibility", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("Reveal renders children immediately when prefers-reduced-motion is enabled", () => {
    stubBrowserAPIs(true);
    render(
      <Reveal>
        <p>Smooth section content</p>
      </Reveal>,
    );
    expect(screen.getByText("Smooth section content")).toBeTruthy();
  });

  it("does not disable browser or pinch zoom in layout viewport config", () => {
    const layout = readFileSync(join(process.cwd(), "app", "layout.tsx"), "utf8");
    expect(layout).toContain('width: "device-width"');
    expect(layout).not.toMatch(/userScalable\s*:\s*false/);
    expect(layout).not.toMatch(/maximumScale\s*:\s*1\b/);
  });

  it("defines responsive breakpoints and smooth scroll rules in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain("@media(max-width:1000px)");
    expect(css).toContain("@media(max-width:860px)");
    expect(css).toContain("@media(max-width:720px)");
    expect(css).toContain("scroll-padding-top");
  });

  it("styles a thin theme-aware neutral gray scrollbar in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain("scrollbar-width:thin");
    expect(css).toContain("::-webkit-scrollbar-thumb");
    expect(css).toContain("scrollbar-color:var(--line) transparent");
  });

  it("uses Ubuntu font, root canonical '/', noscript reveal fallback, skip-link styles, and design.accent hover", () => {
    const layout = readFileSync(join(process.cwd(), "app", "layout.tsx"), "utf8");
    expect(layout).toContain('import { Ubuntu } from "next/font/google"');
    expect(layout).toContain('weight: ["300", "400", "500", "700"]');
    expect(layout).toContain('variable: "--font-ubuntu"');
    expect(layout).toContain("className={ubuntu.variable}");
    expect(layout).toContain('alternates: { canonical: "/" }');
    expect(layout).toContain("<noscript>");
    expect(layout).toContain(".reveal{opacity:1!important;transform:none!important}");

    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain("--font-ubuntu");
    expect(css).toContain(".skip-link");
    expect(css).toContain(".skip-link:focus,.skip-link:focus-visible");
    expect(css).toContain("@media(max-width:980px)");
    expect(css).toMatch(/\.primary:hover\s*\{[^}]*var\(--blue\)/);
    expect(css).not.toContain("#0077ed");
  });
});

describe("production routes: robots, sitemap, and 404", () => {
  beforeEach(() => stubBrowserAPIs(false));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("exposes robots.txt and sitemap.xml covering all work and blog routes", () => {
    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);

    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    for (const project of getPortfolio().projects) {
      expect(urls.some((u) => u.endsWith(`/work/${project.slug}`))).toBe(true);
    }
    for (const post of getPosts()) {
      expect(urls.some((u) => u.endsWith(`/blog/${post.slug}`))).toBe(true);
    }
  });

  it("renders branded 404 page with a link back home", () => {
    const { container } = render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Page not found");
    expect(container.querySelector('a[href="/"]')).toBeTruthy();
  });
});
