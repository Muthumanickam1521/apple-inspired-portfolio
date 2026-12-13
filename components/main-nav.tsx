"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PrefetchLink } from "@/components/prefetch-link";
import type { Portfolio } from "@/lib/portfolio";

function routeSection(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname === "/blog" || pathname.startsWith("/blog/")) return "#writing";
  if (pathname === "/work" || pathname.startsWith("/work/")) return "#work";
  return null;
}

export function MainNav({ items, home = false }: { items: Portfolio["navigation"]; home?: boolean }) {
  const pathname = usePathname();
  const base = home ? "" : "/";
  const [scrollSection, setScrollSection] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!home || typeof IntersectionObserver === "undefined") return;

    const sectionIds = items
      .map((item) => (item.href.startsWith("#") ? item.href.slice(1) : ""))
      .filter(Boolean);
    if (!sectionIds.length) return;

    const heroEl = document.querySelector(".apple-hero");
    const targets: Element[] = [];
    if (heroEl) targets.push(heroEl);
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) targets.push(el);
    }
    if (!targets.length) return;

    const intersecting = new Map<Element, { ratio: number; height: number }>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersecting.set(entry.target, {
              ratio: entry.intersectionRatio,
              height: entry.intersectionRect?.height ?? entry.intersectionRatio,
            });
          } else {
            intersecting.delete(entry.target);
          }
        }

        if (heroEl && intersecting.has(heroEl)) {
          setScrollSection((prev) => (prev === null ? prev : null));
          return;
        }

        const lastId = sectionIds[sectionIds.length - 1];
        const lastEl = document.getElementById(lastId);
        if (lastEl && (intersecting.get(lastEl)?.ratio ?? 0) >= 0.7) {
          const next = `#${lastId}`;
          setScrollSection((prev) => (prev === next ? prev : next));
          return;
        }

        let current: string | null = null;
        let bestHeight = -1;
        for (const id of sectionIds) {
          const el = document.getElementById(id);
          const metrics = el ? intersecting.get(el) : undefined;
          if (metrics && metrics.height > bestHeight) {
            bestHeight = metrics.height;
            current = `#${id}`;
          }
        }

        if (current !== null) {
          setScrollSection((prev) => (prev === current ? prev : current));
        }
      },
      { rootMargin: "-20% 0px -35% 0px", threshold: [0, 0.25, 0.5, 0.7] },
    );

    for (const el of targets) {
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [home, items]);

  const activeHref = home ? scrollSection : routeSection(pathname);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !activeHref || nav.scrollWidth <= nav.clientWidth) return;
    const activeEl = nav.querySelector<HTMLElement>('[data-active="true"]');
    if (!activeEl) return;
    const targetLeft = activeEl.offsetLeft - (nav.clientWidth - activeEl.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [activeHref]);

  return (
    <nav ref={navRef} aria-label="Main navigation">
      {items.map((item) => {
        const isActive = activeHref === item.href;
        return (
          <PrefetchLink
            key={item.label}
            href={`${base}${item.href}`}
            className={isActive ? "is-active" : undefined}
            data-active={isActive ? "true" : undefined}
            aria-current={isActive ? (home ? "location" : "page") : undefined}
            onClick={home ? () => setScrollSection(item.href) : undefined}
          >
            {item.label}
          </PrefetchLink>
        );
      })}
    </nav>
  );
}
