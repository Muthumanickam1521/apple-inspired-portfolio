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
      <span className="theme-sun" aria-hidden="true">☼</span>
    </button>
  );
}
