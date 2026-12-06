// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RagChat } from "@/components/rag-chat";
import { getPortfolio } from "@/lib/portfolio";

const content = getPortfolio();

describe("rag chatbot launcher", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens on click, closes on Escape, and answers grounded portfolio queries", () => {
    render(<RagChat content={content} />);

    const fab = screen.getByRole("button", { name: "Open portfolio assistant" });
    expect(screen.queryByRole("dialog", { name: "Portfolio assistant" })).toBeNull();

    fireEvent.click(fab);
    expect(screen.getByRole("dialog", { name: "Portfolio assistant" })).toBeTruthy();
    expect(screen.getByText(/Portfolio RAG · Under building/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Top projects" }));
    expect(screen.getByText(new RegExp(content.projects[0].title))).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Ask a question"), { target: { value: "What is your tech stack?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText(new RegExp(content.skills[0].group))).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Portfolio assistant" })).toBeNull();
  });

  it("matches the 40x40px circular launcher footprint and hover blur in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toMatch(/\.rag-fab\s*\{[^}]*width:40px;\s*height:40px;\s*border-radius:999px/);
    expect(css).toMatch(/\.rag-fab::before\s*\{[^}]*filter:blur\(/);
    expect(css).toMatch(/\.rag-fab:hover\s*\{[^}]*backdrop-filter:blur\(/);
  });
});
