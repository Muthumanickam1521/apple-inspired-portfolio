"use client";

import { useEffect } from "react";
import { themeStorageKey } from "@/lib/theme";

const globalErrorStyles = `
  :root {
    color-scheme: light dark;
    --ge-bg: #ffffff;
    --ge-ink: #1d1d1f;
    --ge-muted: #6e6e73;
    --ge-blue: #0071e3;
    --ge-line: #d2d2d7;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --ge-bg: #000000;
      --ge-ink: #f5f5f7;
      --ge-muted: #a1a1a6;
      --ge-blue: #2997ff;
      --ge-line: #38383a;
    }
  }
  [data-theme="dark"] {
    --ge-bg: #000000;
    --ge-ink: #f5f5f7;
    --ge-muted: #a1a1a6;
    --ge-blue: #2997ff;
    --ge-line: #38383a;
  }
  body {
    margin: 0;
    background: var(--ge-bg);
    color: var(--ge-ink);
    font-family: "Ubuntu", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .global-error-main {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 32px 16px;
    box-sizing: border-box;
  }
  .global-error-main h1 {
    margin: 0 0 12px;
    font-size: clamp(28px, 4vw, 40px);
    line-height: 1.15;
  }
  .global-error-main p {
    margin: 0;
    color: var(--ge-muted);
    font-size: 17px;
  }
  .global-error-btn {
    margin-top: 24px;
    padding: 12px 24px;
    border-radius: 999px;
    border: 1px solid var(--ge-line);
    background: var(--ge-blue);
    color: #fff;
    font-family: inherit;
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
  }
  .global-error-btn:focus-visible {
    outline: 2px solid var(--ge-blue);
    outline-offset: 3px;
  }
`;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(themeStorageKey);
      if (saved === "light" || saved === "dark") {
        document.documentElement.dataset.theme = saved;
      }
    } catch {
      // Ignore storage access errors.
    }
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
    }
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Something went wrong</title>
        <style>{globalErrorStyles}</style>
      </head>
      <body>
        <main className="global-error-main">
          <h1>Something went wrong.</h1>
          <p>Please try again or refresh the page.</p>
          <button type="button" className="global-error-btn" onClick={() => reset()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
