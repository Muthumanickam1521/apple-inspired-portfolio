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
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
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

  it("opens a quick-view dropdown when a tab is focused or hovered and closes on Escape", () => {
    render(<SiteHeader content={content} home />);
    expect(screen.queryByRole("group", { name: "Selected work" })).toBeNull();
    expect(document.querySelector(".nav-menu-backdrop")).not.toBeNull();
    expect(document.querySelector(".nav-menu-backdrop.is-visible")).toBeNull();

    fireEvent.focus(screen.getByRole("link", { name: "Work" }));
    const group = screen.getByRole("group", { name: "Selected work" });
    expect(document.querySelector(".nav-menu-backdrop.is-visible")).not.toBeNull();
    for (const project of content.projects) {
      expect(group.querySelector(`a[href="/work/${project.slug}"]`)).not.toBeNull();
    }

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("group", { name: "Selected work" })).toBeNull();
    expect(document.querySelector(".nav-menu-backdrop.is-visible")).toBeNull();

    fireEvent.pointerOver(screen.getByRole("link", { name: "Work" }), { pointerType: "mouse" });
    expect(screen.getByRole("group", { name: "Selected work" })).toBeTruthy();
    expect(document.querySelector(".nav-menu-backdrop.is-visible")).not.toBeNull();
  });

  it("has no dropdown for tabs without a menu", () => {
    render(<SiteHeader content={content} home />);
    fireEvent.focus(screen.getByRole("link", { name: "About" }));
    expect(document.querySelector(".nav-menu")).toBeNull();
  });

  it("blurs the screen when hovering anywhere in the nav rectangle and clears on leave", () => {
    vi.useFakeTimers();
    try {
      render(<SiteHeader content={content} home />);
      const nav = screen.getByRole("navigation", { name: "Main navigation" });
      expect(document.querySelector(".nav-menu-backdrop.is-visible")).toBeNull();

      // Hovering a tab without a dropdown ("About") still blurs the screen
      fireEvent.mouseEnter(nav);
      fireEvent.pointerOver(screen.getByRole("link", { name: "About" }), { pointerType: "mouse" });
      expect(document.querySelector(".nav-menu-backdrop.is-visible")).not.toBeNull();
      expect(document.querySelector(".nav-menu")).toBeNull();

      fireEvent.mouseLeave(nav);
      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(document.querySelector(".nav-menu-backdrop.is-visible")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("links the nav back to the homepage sections on other pages", () => {
    render(<SiteHeader content={content} />);
    for (const item of content.navigation) {
      expect(screen.getByRole("link", { name: item.label }).getAttribute("href")).toBe(`/${item.href}`);
    }
  });

  it("highlights the active section on scroll on the homepage", async () => {
    const hero = document.createElement("section");
    hero.className = "apple-hero";
    document.body.appendChild(hero);

    const sections = ["work", "about", "experience", "writing", "contact"].map((id) => {
      const el = document.createElement("section");
      el.id = id;
      document.body.appendChild(el);
      return el;
    });

    let observerCallback: IntersectionObserverCallback | null = null;
    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds: ReadonlyArray<number> = [];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    const emit = (entries: Array<{ target: Element; isIntersecting: boolean; intersectionRatio?: number }>) => {
      observerCallback?.(
        entries.map((entry) => ({
          target: entry.target,
          isIntersecting: entry.isIntersecting,
          intersectionRatio: entry.intersectionRatio ?? (entry.isIntersecting ? 1 : 0),
        })) as IntersectionObserverEntry[],
        {} as IntersectionObserver,
      );
    };

    try {
      render(<SiteHeader content={content} home />);
      await act(async () => {
        emit([{ target: hero, isIntersecting: true }]);
      });
      expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBeNull();

      await act(async () => {
        emit([
          { target: hero, isIntersecting: false },
          { target: sections[0], isIntersecting: true },
        ]);
      });
      expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBe("location");
      expect(screen.getByRole("link", { name: "About" }).getAttribute("aria-current")).toBeNull();

      await act(async () => {
        emit([
          { target: sections[0], isIntersecting: false },
          { target: sections[1], isIntersecting: true },
        ]);
      });
      expect(screen.getByRole("link", { name: "About" }).getAttribute("aria-current")).toBe("location");
      expect(screen.getByRole("link", { name: "Work" }).getAttribute("aria-current")).toBeNull();

      await act(async () => {
        emit([
          { target: sections[1], isIntersecting: false },
          { target: sections[4], isIntersecting: true, intersectionRatio: 0.9 },
        ]);
      });
      expect(screen.getByRole("link", { name: "Contact" }).getAttribute("aria-current")).toBe("location");
    } finally {
      hero.remove();
      for (const el of sections) el.remove();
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

  it("renders the theme toggle at the right end of the header and not in the footer", () => {
    render(
      <>
        <SiteHeader content={content} home />
        <SiteFooter content={content} />
      </>,
    );
    const headerActions = document.querySelector("header.global-nav .nav-actions");
    expect(headerActions).not.toBeNull();
    const toggle = screen.getByRole("button", { name: /switch to (dark|light|system) theme/i });
    expect(headerActions?.contains(toggle)).toBe(true);
    expect(headerActions?.lastElementChild).toBe(toggle);
    expect(document.querySelector("footer .theme-toggle")).toBeNull();
  });

  it("suppresses intermediate scroll-spy highlight transitions right after clicking a section link", async () => {
    const hero = document.createElement("section");
    hero.className = "apple-hero";
    document.body.appendChild(hero);
    const sections = ["work", "about", "experience", "writing", "contact"].map((id) => {
      const el = document.createElement("section");
      el.id = id;
      document.body.appendChild(el);
      return el;
    });

    let observerCallback: IntersectionObserverCallback | null = null;
    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds: ReadonlyArray<number> = [];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    try {
      render(<SiteHeader content={content} home />);
      fireEvent.click(screen.getByRole("link", { name: "Writing" }));
      expect(screen.getByRole("link", { name: "Writing" }).getAttribute("aria-current")).toBe("location");

      await act(async () => {
        observerCallback?.(
          [{ target: sections[1], isIntersecting: true, intersectionRatio: 1 }] as unknown as IntersectionObserverEntry[],
          {} as IntersectionObserver,
        );
      });
      expect(screen.getByRole("link", { name: "Writing" }).getAttribute("aria-current")).toBe("location");
      expect(screen.getByRole("link", { name: "About" }).getAttribute("aria-current")).toBeNull();
    } finally {
      hero.remove();
      for (const el of sections) el.remove();
    }
  });

  it("uses matching blur strength, zero nav transition, compact quick view, and card whitening on hover", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain(".nav-menu { position:absolute; top:100%; width:248px;");
    expect(css).toContain("backdrop-filter:blur(18px) saturate(140%)");
    expect(css).toContain("nav a { display:inline-flex; align-items:center; height:100%; padding:0 18px; font-size:15px; opacity:1; color:var(--muted); font-weight:400; transition:none; }");
    expect(css).toContain(".project-link:hover,.writing-card:hover { background:#fff;");
    expect(css).not.toMatch(/\.writing-card:hover\s+\.tile-copy\s+h3/);
  });

  it("aligns quick-view box left edge at leftmost tab and center at rightmost tab", () => {
    render(<SiteHeader content={content} home />);
    const header = document.querySelector(".global-nav") as HTMLElement;
    Object.defineProperty(header, "clientWidth", { configurable: true, value: 1200 });
    header.getBoundingClientRect = () => ({ left: 0, width: 1200, right: 1200, top: 0, bottom: 64, height: 64, x: 0, y: 0, toJSON: () => ({}) });

    const work = screen.getByRole("link", { name: "Work" });
    const experience = screen.getByRole("link", { name: "Experience" });
    const contact = screen.getByRole("link", { name: "Contact" });

    work.getBoundingClientRect = () => ({ left: 400, width: 70, right: 470, top: 0, bottom: 64, height: 64, x: 400, y: 0, toJSON: () => ({}) });
    experience.getBoundingClientRect = () => ({ left: 550, width: 100, right: 650, top: 0, bottom: 64, height: 64, x: 550, y: 0, toJSON: () => ({}) });
    contact.getBoundingClientRect = () => ({ left: 750, width: 80, right: 830, top: 0, bottom: 64, height: 64, x: 750, y: 0, toJSON: () => ({}) });

    // Leftmost tab (Work): box left edge aligns with Work left edge (400px)
    fireEvent.focus(work);
    const menuWork = document.querySelector(".nav-menu") as HTMLElement;
    expect(menuWork.style.left).toBe("400px");

    // Middle tab (Experience, fraction=0.25): 550 + 100*0.25 - 248*0.25 = 513px
    fireEvent.focus(experience);
    const menuExp = document.querySelector(".nav-menu") as HTMLElement;
    expect(menuExp.style.left).toBe("513px");

    // Rightmost tab (Contact, fraction=0.5): center of 248px box aligns with Contact center (750 + 40 = 790 -> left = 790 - 124 = 666px)
    fireEvent.focus(contact);
    const menuContact = document.querySelector(".nav-menu") as HTMLElement;
    expect(menuContact.style.left).toBe("666px");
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
