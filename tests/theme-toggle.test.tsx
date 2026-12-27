// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/theme-toggle";
import { themeScript, themeStorageKey } from "@/lib/theme";

function mockSystemTheme(dark: boolean) {
  let isDark = dark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return isDark && query === "(prefers-color-scheme: dark)";
    },
    addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener);
    },
  }));
  return (nextDark: boolean) => {
    isDark = nextDark;
    for (const listener of listeners) {
      listener({ matches: nextDark } as MediaQueryListEvent);
    }
  };
}

describe("theme", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    mockSystemTheme(false);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("head script follows the system theme when nothing is saved", () => {
    mockSystemTheme(true);
    new Function(themeScript)();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("head script prefers the saved theme over the system theme", () => {
    mockSystemTheme(true);
    localStorage.setItem(themeStorageKey, "light");
    new Function(themeScript)();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("defaults to system mode and reflects a saved theme on mount", () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle />);
    const btn = screen.getByRole("button", { name: /Theme: System \(switch to light theme\)/i });
    expect(btn.getAttribute("data-mode")).toBe("system");
    cleanup();

    localStorage.setItem(themeStorageKey, "dark");
    render(<ThemeToggle />);
    const darkBtn = screen.getByRole("button", { name: /Theme: Dark \(switch to system theme\)/i });
    expect(darkBtn.getAttribute("data-mode")).toBe("dark");
  });

  it("cycles system -> light -> dark -> system and persists manual overrides", () => {
    const emitChange = mockSystemTheme(false);
    document.documentElement.dataset.theme = "light";
    render(<ThemeToggle />);

    const btn = screen.getByRole("button", { name: /Theme: System/i });
    expect(btn.getAttribute("data-mode")).toBe("system");
    expect(localStorage.getItem(themeStorageKey)).toBeNull();

    // 1. system -> light
    fireEvent.click(btn);
    expect(btn.getAttribute("data-mode")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(themeStorageKey)).toBe("light");

    // 2. light -> dark
    fireEvent.click(btn);
    expect(btn.getAttribute("data-mode")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(themeStorageKey)).toBe("dark");

    // 3. dark -> system (clears override and follows system)
    fireEvent.click(btn);
    expect(btn.getAttribute("data-mode")).toBe("system");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(themeStorageKey)).toBeNull();

    act(() => emitChange(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("follows live device theme changes when in system mode", () => {
    const emitChange = mockSystemTheme(false);
    document.documentElement.dataset.theme = "light";
    render(<ThemeToggle />);

    act(() => emitChange(true));
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => emitChange(false));
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
