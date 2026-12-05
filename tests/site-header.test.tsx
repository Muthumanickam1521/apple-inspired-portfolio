// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getPortfolio } from "@/lib/portfolio";

let mockPathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

const content = getPortfolio();

describe("site header and footer", () => {
  beforeEach(() => {
    mockPathname = "/";
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("links the nav to in-page sections on the homepage", () => {
    render(<SiteHeader content={content} home />);
    for (const item of content.navigation) {
      expect(screen.getByRole("link", { name: item.label }).getAttribute("href")).toBe(item.href);
    }
  });

  it("links the nav back to the homepage sections on other pages", () => {
    render(<SiteHeader content={content} />);
    for (const item of content.navigation) {
      expect(screen.getByRole("link", { name: item.label }).getAttribute("href")).toBe(`/${item.href}`);
    }
  });

  it("highlights the active section on scroll on the homepage", async () => {
    const sections = [
      { id: "work", top: 500 },
      { id: "about", top: 1400 },
      { id: "experience", top: 2300 },
      { id: "writing", top: 3200 },
      { id: "contact", top: 4100 },
    ];
    const created = sections.map(({ id, top }) => {
      const el = document.createElement("section");
      el.id = id;
      el.getBoundingClientRect = () => ({ top: top - window.scrollY } as DOMRect);
      document.body.appendChild(el);
      return el;
    });

    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    Object.defineProperty(document.documentElement, "scrollHeight", { value: 5000, configurable: true });
    Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      queueMicrotask(() => cb(0));
      return 1;
    });

    try {
      render(<SiteHeader content={content} home />);
      await act(async () => {});
      expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBeNull();

      await act(async () => {
        window.scrollY = 450;
        fireEvent.scroll(window);
      });
      expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBe("location");
      expect(screen.getByRole("link", { name: "About" }).getAttribute("aria-current")).toBeNull();

      await act(async () => {
        window.scrollY = 1300;
        fireEvent.scroll(window);
      });
      expect(screen.getByRole("link", { name: "About" }).getAttribute("aria-current")).toBe("location");
      expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBeNull();

      await act(async () => {
        window.scrollY = 4200;
        fireEvent.scroll(window);
      });
      expect(screen.getByRole("link", { name: "Contact" }).getAttribute("aria-current")).toBe("location");
    } finally {
      for (const el of created) el.remove();
    }
  });

  it("highlights Work on case study routes and Writing on blog routes", () => {
    mockPathname = "/work/automl-drug-discovery";
    render(<SiteHeader content={content} />);
    expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Writing" }).getAttribute("aria-current")).toBeNull();
    cleanup();

    mockPathname = "/blog/demystifying-ensemble-learning";
    render(<SiteHeader content={content} />);
    expect(screen.getByRole("link", { name: "Writing" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBeNull();
  });

  it("keeps active nav styling minimal and bold-only without box or dot", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain("nav a.is-active { color:var(--ink); font-weight:600; }");
    expect(css).not.toMatch(/nav a\.is-active::before/);
  });

  it("centers nav links while anchoring brand left and résumé right", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain("grid-template-columns:1fr auto 1fr");
    expect(css).toContain("justify-self:start");
    expect(css).toContain("justify-self:center");
    expect(css).toContain("justify-self:end");
  });

  it("exposes accessible landmarks and the résumé link", () => {
    render(<SiteHeader content={content} home />);
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeTruthy();
    const resume = screen.getByRole("link", { name: /sum/i });
    expect(resume.getAttribute("href")).toBe(content.profile.resume);
    expect(resume.getAttribute("rel")).toContain("noreferrer");
  });

  it("shows the reading progress bar on sub-pages only", () => {
    render(<SiteHeader content={content} home />);
    expect(screen.queryByRole("progressbar", { name: "Reading progress" })).toBeNull();
    cleanup();

    render(<SiteHeader content={content} />);
    expect(screen.getByRole("progressbar", { name: "Reading progress" })).toBeTruthy();
  });

  it("renders every social link in the footer, opened safely", () => {
    render(<SiteFooter content={content} />);
    for (const social of content.socials) {
      const link = screen.getByRole("link", { name: social.label });
      expect(link.getAttribute("href")).toBe(social.url);
      expect(link.getAttribute("rel")).toContain("noreferrer");
    }
  });
});
