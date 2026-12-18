"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { PrefetchLink } from "@/components/prefetch-link";
import type { Portfolio } from "@/lib/portfolio";

export type NavMenuItem = { label: string; sub?: string; href: string; external?: boolean };
export type NavMenu = { caption: string; items: NavMenuItem[] };
export type NavMenus = Record<string, NavMenu>;

function routeSection(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname === "/blog" || pathname.startsWith("/blog/")) return "#writing";
  if (pathname === "/work" || pathname.startsWith("/work/")) return "#work";
  return null;
}

export function MainNav({ items, menus = {}, home = false }: { items: Portfolio["navigation"]; menus?: NavMenus; home?: boolean }) {
  const pathname = usePathname();
  const base = home ? "" : "/";
  const [scrollSection, setScrollSection] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPointerType = useRef<string>("mouse");
  const clickLockUntil = useRef(0);
  const [open, setOpen] = useState<{ href: string; left: number } | null>(null);
  const [navHovered, setNavHovered] = useState(false);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(null), 120);
  }, [cancelClose]);
  useEffect(() => cancelClose, [cancelClose]);

  const cancelBlurClose = useCallback(() => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = null;
  }, []);
  const scheduleBlurClose = useCallback(() => {
    cancelBlurClose();
    blurTimer.current = setTimeout(() => setNavHovered(false), 120);
  }, [cancelBlurClose]);
  useEffect(() => cancelBlurClose, [cancelBlurClose]);

  function openFor(link: HTMLElement | null) {
    const href = link?.dataset.menuHref;
    if (!link || !href || !menus[href]) return;
    cancelClose();
    const index = Number(link.dataset.navIndex ?? 0);
    const t = items.length > 1 ? index / (items.length - 1) : 0;
    const fraction = 0.5 * t;
    const boxWidth = 248;
    const header = link.closest<HTMLElement>(".global-nav");
    const headerRect = header?.getBoundingClientRect();
    const headerLeft = headerRect?.left ?? 0;
    const containerWidth = header?.clientWidth || headerRect?.width || window.innerWidth;
    const rect = link.getBoundingClientRect();
    const tabLeft = rect.left - headerLeft;
    const rawLeft = tabLeft + rect.width * fraction - boxWidth * fraction;
    const maxLeft = Math.max(8, containerWidth - boxWidth - 8);
    setOpen({ href, left: Math.min(Math.max(8, rawLeft), maxLeft) });
  }

  function handleNavPointerOver(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const link = (event.target as HTMLElement).closest<HTMLElement>("a");
    if (link?.dataset.menuHref) openFor(link);
    else scheduleClose();
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && (navRef.current?.contains(next) || menuRef.current?.contains(next))) return;
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
        setNavHovered(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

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

        if (Date.now() < clickLockUntil.current) return;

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

    const unlockScroll = () => {
      clickLockUntil.current = 0;
    };
    window.addEventListener("wheel", unlockScroll, { passive: true });
    window.addEventListener("touchmove", unlockScroll, { passive: true });
    window.addEventListener("scrollend", unlockScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("wheel", unlockScroll);
      window.removeEventListener("touchmove", unlockScroll);
      window.removeEventListener("scrollend", unlockScroll);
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

  const menu = open ? menus[open.href] : undefined;
  const isMenuOpen = Boolean(open && menu);
  const isBlurred = navHovered || isMenuOpen;

  useEffect(() => {
    const backdrop = navRef.current?.closest(".global-nav")?.nextElementSibling;
    if (!backdrop?.classList.contains("nav-menu-backdrop")) return;
    backdrop.classList.toggle("is-visible", isBlurred);
    return () => {
      backdrop.classList.remove("is-visible");
    };
  }, [isBlurred]);

  return (
    <>
      <nav
        ref={navRef}
        aria-label="Main navigation"
        onPointerEnter={(event) => {
          lastPointerType.current = event.pointerType;
          if (event.pointerType === "touch") return;
          cancelBlurClose();
          setNavHovered(true);
        }}
        onMouseEnter={() => {
          if (lastPointerType.current === "touch") return;
          cancelBlurClose();
          setNavHovered(true);
        }}
        onPointerOver={handleNavPointerOver}
        onPointerLeave={(event) => {
          lastPointerType.current = event.pointerType;
          if (event.pointerType === "touch") return;
          scheduleClose();
          scheduleBlurClose();
        }}
        onMouseLeave={() => {
          if (lastPointerType.current === "touch") return;
          scheduleClose();
          scheduleBlurClose();
        }}
        onFocus={(event) => openFor((event.target as HTMLElement).closest("a"))}
        onBlur={handleBlur}
      >
        {items.map((item, index) => {
          const isActive = activeHref === item.href;
          return (
            <PrefetchLink
              key={item.label}
              href={`${base}${item.href}`}
              className={isActive ? "is-active" : undefined}
              data-active={isActive ? "true" : undefined}
              data-menu-href={menus[item.href] ? item.href : undefined}
              data-nav-index={index}
              aria-current={isActive ? (home ? "location" : "page") : undefined}
              onClick={() => {
                setOpen(null);
                if (home) {
                  clickLockUntil.current = Date.now() + 900;
                  setScrollSection(item.href);
                }
              }}
            >
              {item.label}
            </PrefetchLink>
          );
        })}
      </nav>
      {open && menu && (
        <div
          ref={menuRef}
          className="nav-menu"
          style={{ left: open.left }}
          onPointerEnter={(event) => {
            lastPointerType.current = event.pointerType;
            if (event.pointerType === "touch") return;
            cancelClose();
            cancelBlurClose();
            setNavHovered(true);
          }}
          onMouseEnter={() => {
            if (lastPointerType.current === "touch") return;
            cancelClose();
            cancelBlurClose();
            setNavHovered(true);
          }}
          onPointerOver={(event) => {
            if (event.pointerType === "touch") return;
            cancelClose();
            cancelBlurClose();
            setNavHovered(true);
          }}
          onPointerLeave={(event) => {
            lastPointerType.current = event.pointerType;
            if (event.pointerType === "touch") return;
            scheduleClose();
            scheduleBlurClose();
          }}
          onMouseLeave={() => {
            if (lastPointerType.current === "touch") return;
            scheduleClose();
            scheduleBlurClose();
          }}
          onBlur={handleBlur}
        >
          <div className="nav-menu-card" role="group" aria-label={menu.caption}>
            <p className="nav-menu-caption">{menu.caption}</p>
            {menu.items.map((entry) => {
              const href = entry.href.startsWith("#") ? `${base}${entry.href}` : entry.href;
              const content = <>{entry.label}{entry.sub && <small>{entry.sub}</small>}</>;
              return entry.external ? (
                <a key={entry.label} href={href} target="_blank" rel="noreferrer" onClick={() => setOpen(null)}>{content}</a>
              ) : (
                <PrefetchLink key={entry.label} href={href} onClick={() => setOpen(null)}>{content}</PrefetchLink>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
