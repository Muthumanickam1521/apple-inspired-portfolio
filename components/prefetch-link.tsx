"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ComponentProps, type MouseEvent, type PointerEvent, type TouchEvent } from "react";

type PrefetchLinkProps = ComponentProps<typeof Link>;

function resolveHref(href: PrefetchLinkProps["href"]): string {
  if (typeof href === "string") return href;
  return href.pathname ?? "";
}

/**
 * Speculative prefetching Link with smooth native View Transitions on internal route changes.
 */
export function PrefetchLink({
  href,
  prefetch = true,
  onPointerEnter,
  onTouchStart,
  onClick,
  target,
  ...rest
}: PrefetchLinkProps) {
  const router = useRouter();
  const prefetched = useRef(false);
  const targetHref = resolveHref(href);
  const isInternalRoute = targetHref.startsWith("/") && !targetHref.startsWith("/#");

  function triggerPrefetch() {
    if (prefetched.current || !isInternalRoute) return;
    prefetched.current = true;
    router.prefetch(targetHref);
  }

  function handlePointerEnter(event: PointerEvent<HTMLAnchorElement>) {
    triggerPrefetch();
    onPointerEnter?.(event);
  }

  function handleTouchStart(event: TouchEvent<HTMLAnchorElement>) {
    triggerPrefetch();
    onTouchStart?.(event);
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      target === "_blank"
    ) {
      return;
    }

    if (isInternalRoute && !targetHref.includes("#")) {
      const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
      const reducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (typeof doc.startViewTransition === "function" && !reducedMotion) {
        event.preventDefault();
        doc.startViewTransition(() => {
          router.push(targetHref);
        });
      }
    }
  }

  return (
    <Link
      href={href}
      prefetch={prefetch}
      target={target}
      onPointerEnter={handlePointerEnter}
      onTouchStart={handleTouchStart}
      onClick={handleClick}
      {...rest}
    />
  );
}
