"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type ComponentProps } from "react";

type RoutePrefetchLinkProps = Omit<ComponentProps<typeof Link>, "href" | "prefetch" | "ref"> & {
  href: string;
  prefetchWhen?: "idle" | "touch-viewport" | "intent" | "never";
};

function savesData() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}

export default function RoutePrefetchLink({
  href,
  prefetchWhen = "intent",
  onFocus,
  onPointerEnter,
  onPointerLeave,
  onTouchStart,
  ...props
}: RoutePrefetchLinkProps) {
  const router = useRouter();
  const anchor = useRef<HTMLAnchorElement>(null);
  const hoverTimer = useRef<number>(undefined);
  const warm = useCallback(() => {
    if (prefetchWhen !== "never" && href !== window.location.pathname && !savesData()) {
      router.prefetch(href);
    }
  }, [href, prefetchWhen, router]);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), [warm]);

  useEffect(() => {
    if (savesData()) return;
    if (prefetchWhen === "idle") {
      if (typeof window.requestIdleCallback === "function") {
        const idle = window.requestIdleCallback(warm, { timeout: 1200 });
        return () => window.cancelIdleCallback(idle);
      }
      const timer = window.setTimeout(warm, 100);
      return () => window.clearTimeout(timer);
    }
    if (
      prefetchWhen === "touch-viewport" &&
      window.matchMedia("(pointer: coarse)").matches &&
      anchor.current &&
      typeof IntersectionObserver !== "undefined"
    ) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          warm();
        }
      });
      observer.observe(anchor.current);
      return () => observer.disconnect();
    }
  }, [prefetchWhen, warm]);

  return (
    <Link
      {...props}
      href={href}
      ref={anchor}
      prefetch={false}
      onFocus={(event) => {
        onFocus?.(event);
        warm();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType !== "touch") hoverTimer.current = window.setTimeout(warm, 80);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        window.clearTimeout(hoverTimer.current);
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        warm();
      }}
    />
  );
}
