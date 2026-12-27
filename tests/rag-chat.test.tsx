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
});
