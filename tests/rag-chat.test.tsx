// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RagChat } from "@/components/rag-chat";
import { getPortfolio } from "@/lib/portfolio";

const content = getPortfolio();

describe("rag chatbot launcher", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("opens on click, blurs background on hover/open, closes on backdrop or Escape, and answers grounded portfolio queries", () => {
    const { container } = render(<RagChat content={content} />);

    const fab = screen.getByRole("button", { name: "Open portfolio assistant" });
    const backdrop = container.querySelector(".rag-backdrop") as HTMLElement;
    expect(backdrop).toBeTruthy();
    expect(backdrop.className).not.toContain("is-visible");
    expect(screen.queryByRole("dialog", { name: "Portfolio assistant" })).toBeNull();

    fireEvent.mouseEnter(fab);
    expect(backdrop.className).toContain("is-visible");
    expect(screen.getByRole("tooltip").textContent).toBe("RAG bot is under building");
    fireEvent.mouseLeave(fab);
    expect(backdrop.className).not.toContain("is-visible");
    expect(screen.queryByRole("tooltip")).toBeNull();

    fireEvent.click(fab);
    expect(screen.getByRole("dialog", { name: "Portfolio assistant" })).toBeTruthy();
    expect(backdrop.className).toContain("is-visible");
    expect(backdrop.className).toContain("is-open");
    expect(screen.getByText(/Portfolio RAG · Under building/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Top projects" }));
    expect(screen.getByText(new RegExp(content.projects[0].title))).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Ask a question"), { target: { value: "What is your tech stack?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText(new RegExp(content.skills[0].group))).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Portfolio assistant" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open portfolio assistant" }));
    expect(screen.getByRole("dialog", { name: "Portfolio assistant" })).toBeTruthy();
    fireEvent.click(backdrop);
    expect(screen.queryByRole("dialog", { name: "Portfolio assistant" })).toBeNull();
  });

  it("matches the 40x40px circular outer-ring launcher, 28vw x 70vh panel, and mobile hiding in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toMatch(/\.rag-backdrop\s*\{[^}]*position:fixed;\s*inset:0;[^}]*backdrop-filter:blur\(18px\)/);
    expect(css).toMatch(/\.rag-panel\s*\{[^}]*right:20px;\s*bottom:70px;[^}]*28vw[^}]*70vh/);
    expect(css).toMatch(/\.rag-fab\s*\{[^}]*width:40px;\s*height:40px;\s*border-radius:999px;\s*border:2px solid var\(--ink\)/);
    expect(css).toContain("@media(max-width:768px),(hover:none) and (pointer:coarse){ .rag-fab,.rag-panel,.rag-backdrop,.rag-hint { display:none !important; } }");
    expect(css).not.toMatch(/\.rag-fab::before/);
  });

  it("disables rendering on mobile viewports and coarse touch devices", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width: 768px") || query.includes("pointer: coarse"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

    const { container } = render(<RagChat content={content} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole("button", { name: /portfolio assistant/i })).toBeNull();
  });

  it("sets aria-modal, log live region, conditional aria-controls, restores focus to .rag-fab on close, and auto-scrolls messages", () => {
    const { container } = render(<RagChat content={content} />);
    const fab = screen.getByRole("button", { name: "Open portfolio assistant" });

    // Does not steal focus on initial mount and omits aria-controls while closed
    expect(document.activeElement).not.toBe(fab);
    expect(fab.getAttribute("aria-controls")).toBeNull();

    // Open panel -> aria-controls appears, dialog has aria-modal="true", messages has role="log" & aria-live="polite"
    fireEvent.click(fab);
    expect(fab.getAttribute("aria-controls")).toBe("rag-chat-panel");

    const dialog = screen.getByRole("dialog", { name: "Portfolio assistant" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");

    const log = screen.getByRole("log", { name: "Conversation" });
    expect(log.getAttribute("aria-live")).toBe("polite");
    expect(log.getAttribute("aria-relevant")).toBe("additions");

    // Auto-scroll updates scrollTop to scrollHeight when new messages arrive
    let currentScrollHeight = 420;
    Object.defineProperty(log, "scrollHeight", {
      configurable: true,
      get: () => currentScrollHeight,
    });
    log.scrollTop = 0;

    fireEvent.click(screen.getByRole("button", { name: "Top projects" }));
    expect(log.scrollTop).toBe(420);

    currentScrollHeight = 680;
    fireEvent.change(screen.getByLabelText("Ask a question"), { target: { value: "experience" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(log.scrollTop).toBe(680);

    // Escape closes and returns focus to .rag-fab
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Portfolio assistant" })).toBeNull();
    expect(fab.getAttribute("aria-controls")).toBeNull();
    expect(document.activeElement).toBe(fab);

    // Close button (×) returns focus to .rag-fab
    fireEvent.click(fab);
    fireEvent.click(screen.getByRole("button", { name: "Close assistant" }));
    expect(document.activeElement).toBe(fab);

    // Backdrop click returns focus to .rag-fab
    fireEvent.click(fab);
    const backdrop = container.querySelector(".rag-backdrop") as HTMLElement;
    fireEvent.click(backdrop);
    expect(document.activeElement).toBe(fab);
  });
});
