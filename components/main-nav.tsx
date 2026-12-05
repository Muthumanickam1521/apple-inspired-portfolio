"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
    if (!home) return;

    const sectionIds = items
      .map((item) => (item.href.startsWith("#") ? item.href.slice(1) : ""))
      .filter(Boolean);
    if (!sectionIds.length) return;

    let rafId = 0;

    const computeActive = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const viewportH = window.innerHeight;
      const docH = document.documentElement.scrollHeight;

      if (scrollY < 100) {
        setScrollSection((prev) => (prev === null ? prev : null));
        return;
      }

      if (viewportH + scrollY >= docH - 32) {
        const last = `#${sectionIds[sectionIds.length - 1]}`;
        setScrollSection((prev) => (prev === last ? prev : last));
        return;
      }

      const probeLine = scrollY + Math.min(viewportH * 0.34, 260);
      let current: string | null = null;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + scrollY;
        if (top <= probeLine) {
          current = `#${id}`;
        }
      }

      setScrollSection((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(computeActive);
    };

    computeActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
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
          <Link
            key={item.label}
            href={`${base}${item.href}`}
            className={isActive ? "is-active" : undefined}
            data-active={isActive ? "true" : undefined}
            aria-current={isActive ? (home ? "location" : "page") : undefined}
            onClick={home ? () => setScrollSection(item.href) : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
