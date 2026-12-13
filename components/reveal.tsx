"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
  }
  return sharedObserver;
}

/**
 * GPU-composited scroll-reveal wrapper using a single shared IntersectionObserver.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = prefersReduced ? null : getSharedObserver();

    if (!observer) {
      el.classList.add("is-visible");
      return;
    }

    observer.observe(el);
    return () => {
      observer.unobserve(el);
    };
  }, []);

  const style =
    delay > 0 ? ({ "--reveal-delay": `${Math.round(delay * 1000)}ms` } as CSSProperties) : undefined;
  const classes = className ? `reveal ${className}` : "reveal";

  return (
    <div ref={ref} className={classes} style={style}>
      {children}
    </div>
  );
}
