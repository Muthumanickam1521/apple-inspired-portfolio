"use client";

import { useEffect } from "react";

export function CodeCopy() {
  useEffect(() => {
    const timers = new WeakMap<HTMLButtonElement, number>();

    function onClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const button = target?.closest<HTMLButtonElement>(".carbon-copy");
      if (!button) return;

      const code = button.closest(".carbon-window")?.querySelector("pre code")?.textContent ?? "";
      if (!code) return;

      void navigator.clipboard?.writeText(code).then(() => {
        const prev = timers.get(button);
        if (prev) window.clearTimeout(prev);
        button.textContent = "Copied";
        button.dataset.copied = "true";
        timers.set(
          button,
          window.setTimeout(() => {
            button.textContent = "Copy";
            delete button.dataset.copied;
          }, 1600),
        );
      });
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
