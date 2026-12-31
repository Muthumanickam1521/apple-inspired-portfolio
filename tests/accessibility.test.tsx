// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { ReadingProgress } from "@/components/reading-progress";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getPortfolio, siteUrl } from "@/lib/portfolio";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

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

const content = getPortfolio();

describe("accessibility & semantic structure", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      media: "",
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders a skip-to-content link immediately before the sticky header", () => {
    const { container } = render(<SiteHeader content={content} home />);
    const skipLink = container.querySelector("a.skip-link");
    const header = container.querySelector("header.global-nav");

    expect(skipLink).toBeTruthy();
    expect(skipLink?.getAttribute("href")).toBe("#main-content");
    expect(skipLink?.textContent).toBe("Skip to content");
    expect(skipLink?.nextElementSibling).toBe(header);
  });

  it("updates ReadingProgress aria-valuenow dynamically via rAF and cleans up listeners", () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    let nextRafId = 1;
    const rafSpy = vi.fn((cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return nextRafId++;
    });
    const cancelSpy = vi.fn();
    vi.stubGlobal("requestAnimationFrame", rafSpy);
    vi.stubGlobal("cancelAnimationFrame", cancelSpy);

    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 2000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 1000 });
    Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: 0 });

    const { unmount } = render(<ReadingProgress />);
    const bar = screen.getByRole("progressbar", { name: "Reading progress" });
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-valuenow")).toBe("0");

    // Scroll to 50%
    window.scrollY = 500;
    act(() => {
      fireEvent.scroll(window);
      const pending = rafCallbacks.splice(0);
      for (const cb of pending) cb(16);
    });
    expect(bar.getAttribute("aria-valuenow")).toBe("50");

    // Resize / scroll past max clamps at 100
    window.scrollY = 1400;
    act(() => {
      fireEvent.resize(window);
      const pending = rafCallbacks.splice(0);
      for (const cb of pending) cb(32);
    });
    expect(bar.getAttribute("aria-valuenow")).toBe("100");

    // Pending rAF is cancelled and listeners removed on unmount
    window.scrollY = 200;
    fireEvent.scroll(window);
    unmount();

    expect(cancelSpy).toHaveBeenCalled();
    expect(addSpy).toHaveBeenCalledWith("scroll", expect.any(Function), { passive: true });
    expect(addSpy).toHaveBeenCalledWith("resize", expect.any(Function), { passive: true });
    expect(removeSpy).toHaveBeenCalledWith("scroll", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("resize", expect.any(Function));
  });

  it("renders above-the-fold hero without Reveal, marks decorative project-words aria-hidden, and uses landmark layout + SiteFooter + Person JSON-LD", () => {
    const { container } = render(<Home />);

    // Hero content is immediately visible without a .reveal wrapper
    const hero = container.querySelector("section.apple-hero");
    expect(hero).toBeTruthy();
    expect(hero?.querySelector(".reveal")).toBeNull();
    const h1 = hero?.querySelector("h1");
    expect(h1?.closest(".reveal")).toBeNull();
    expect(hero?.querySelector(".hero-lede")?.closest(".reveal")).toBeNull();
    expect(hero?.querySelector(".hero-actions")?.closest(".reveal")).toBeNull();
    expect(hero?.querySelector(".hero-stats")?.closest(".reveal")).toBeNull();

    // All decorative .project-word spans have aria-hidden="true"
    const words = Array.from(container.querySelectorAll(".project-word"));
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) {
      expect(word.getAttribute("aria-hidden")).toBe("true");
    }

    // Proper top-level landmark structure: #top + header outside <main id="main-content" tabIndex={-1}>, footer outside </main>
    const topAnchor = container.querySelector("#top");
    const header = container.querySelector("header.global-nav");
    const main = container.querySelector("main#main-content");
    const footer = container.querySelector("footer#contact");
    expect(topAnchor).toBeTruthy();
    expect(header).toBeTruthy();
    expect(main).toBeTruthy();
    expect(main?.getAttribute("tabindex")).toBe("-1");
    expect(main?.contains(header)).toBe(false);
    expect(footer).toBeTruthy();
    expect(main?.contains(footer)).toBe(false);
    expect(footer?.querySelector(".footer-main")).toBeTruthy();
    expect(footer?.querySelector(".footer-meta")).toBeTruthy();

    // Person JSON-LD is emitted safely
    const jsonLdScript = container.querySelector('script[type="application/ld+json"]');
    expect(jsonLdScript).toBeTruthy();
    const parsed = JSON.parse(jsonLdScript?.textContent ?? "{}");
    expect(parsed["@type"]).toBe("Person");
    expect(parsed.name).toBe(content.profile.name);
    expect(parsed.jobTitle).toBe(content.profile.role);
    expect(parsed.url).toBe(siteUrl);
    expect(parsed.email).toBe(`mailto:${content.profile.email}`);
    expect(parsed.sameAs).toEqual(content.socials.map((s) => s.url));
  });

  it("supports both minimal and slotted SiteFooter usage", () => {
    const { container, rerender } = render(<SiteFooter content={content} />);
    const minimalFooter = container.querySelector("footer");
    expect(minimalFooter?.getAttribute("id")).toBeNull();
    expect(minimalFooter?.querySelector(".footer-meta")).toBeTruthy();
    expect(minimalFooter?.children.length).toBe(1);

    rerender(
      <SiteFooter content={content} id="contact">
        <div className="custom-footer-slot">Get in touch</div>
      </SiteFooter>,
    );
    const slottedFooter = container.querySelector("footer#contact");
    expect(slottedFooter).toBeTruthy();
    expect(slottedFooter?.querySelector(".custom-footer-slot")?.textContent).toBe("Get in touch");
    expect(slottedFooter?.querySelector(".footer-meta")).toBeTruthy();
  });
});
