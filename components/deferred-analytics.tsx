"use client";

import { Analytics } from "@vercel/analytics/next";
import { useEffect, useState } from "react";

/**
 * Defers Vercel Analytics hydration until idle / post-boot so main-thread TBT stays untouched.
 * Skips mounting on local dev/preview hosts where `/_vercel/insights/script.js` is not served.
 */
export function DeferredAnalytics() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") return;

    const idleApi = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof idleApi.requestIdleCallback === "function") {
      const id = idleApi.requestIdleCallback(() => setReady(true), { timeout: 3000 });
      return () => idleApi.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => setReady(true), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  return ready ? <Analytics /> : null;
}
