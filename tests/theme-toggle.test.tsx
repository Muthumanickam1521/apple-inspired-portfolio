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

  it("toggle reflects the theme already on the page", () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeTruthy();
  });

  it("toggle switches theme and remembers the choice", () => {
    document.documentElement.dataset.theme = "light";
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(themeStorageKey)).toBe("dark");
  });

  it("follows live device theme changes when no manual override is saved", () => {
    const emitChange = mockSystemTheme(false);
    document.documentElement.dataset.theme = "light";
    render(<ThemeToggle />);

    act(() => emitChange(true));
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => emitChange(false));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("resumes following device theme when toggled back to match the device", () => {
    const emitChange = mockSystemTheme(false);
    document.documentElement.dataset.theme = "light";
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(localStorage.getItem(themeStorageKey)).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(localStorage.getItem(themeStorageKey)).toBeNull();

    act(() => emitChange(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
