"use client";

import { useSyncExternalStore } from "react";
import { type Theme, themeStorageKey } from "@/lib/theme";

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function systemTheme(): Theme {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onStoreChange: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  function onSystemChange(event: MediaQueryListEvent) {
    if (localStorage.getItem(themeStorageKey)) return;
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
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light" as Theme);

  function toggle() {
    const root = document.documentElement;
    const nextTheme = currentTheme() === "light" ? "dark" : "light";
    root.classList.add("theme-switching");
    root.dataset.theme = nextTheme;
    if (nextTheme === systemTheme()) {
      localStorage.removeItem(themeStorageKey);
    } else {
      localStorage.setItem(themeStorageKey, nextTheme);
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

  return (
    <button className="theme-toggle" type="button" onClick={toggle} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
      {theme === "light" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      )}
    </button>
  );
}
