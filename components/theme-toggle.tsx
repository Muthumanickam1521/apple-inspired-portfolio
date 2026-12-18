"use client";

import { useSyncExternalStore } from "react";
import { type Theme, type ThemeMode, themeStorageKey } from "@/lib/theme";

function currentMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(themeStorageKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage access errors and fall back to system mode.
  }
  return "system";
}

function systemTheme(): Theme {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onStoreChange: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  function onSystemChange(event: MediaQueryListEvent) {
    if (currentMode() !== "system") return;
    document.documentElement.dataset.theme = event.matches ? "dark" : "light";
    onStoreChange();
  }
  media.addEventListener("change", onSystemChange);
  window.addEventListener("theme-change", onStoreChange);
  return () => {
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("theme-change", onStoreChange);
  };
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, currentMode, () => "system" as ThemeMode);

  function toggle() {
    const root = document.documentElement;
    const active = currentMode();
    const nextMode: ThemeMode = active === "system" ? "light" : active === "light" ? "dark" : "system";
    const resolvedTheme: Theme = nextMode === "system" ? systemTheme() : nextMode;

    root.classList.add("theme-switching");
    root.dataset.theme = resolvedTheme;
    root.dataset.themeMode = nextMode;
    if (nextMode === "system") {
      localStorage.removeItem(themeStorageKey);
    } else {
      localStorage.setItem(themeStorageKey, nextMode);
    }
    window.dispatchEvent(new Event("theme-change"));
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.classList.remove("theme-switching");
        });
      });
    } else {
      root.classList.remove("theme-switching");
    }
  }

  const label =
    mode === "system"
      ? "Theme: System (switch to light theme)"
      : mode === "light"
        ? "Theme: Light (switch to dark theme)"
        : "Theme: Dark (switch to system theme)";

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      data-mode={mode}
      title={`Theme: ${mode[0].toUpperCase()}${mode.slice(1)}`}
      aria-label={label}
    >
      {mode === "system" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      ) : mode === "light" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  );
}
