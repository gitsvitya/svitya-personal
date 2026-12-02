"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import { usePathname } from "next/navigation";
import type { Theme, ThemePreference } from "../types/domain";

const THEME_EVENT = "svitya:theme-change";
let themeTransitionVersion = 0;
let sessionPreference: ThemePreference | null = null;

function readCookiePreference(): ThemePreference | null {
  try {
    const match = document.cookie.match(/(?:^|;\s*)theme=(light|dark|system|rusmodern)(?:;|$)/);
    return (match?.[1] as ThemePreference | undefined) ?? null;
  } catch {
    return null;
  }
}
function readPreference(): ThemePreference {
  return sessionPreference ?? readCookiePreference() ?? "system";
}
function savePreference(preference: ThemePreference): void {
  // Keep the choice usable for this visit even when cookie writes are refused.
  sessionPreference = preference;
  try {
    document.cookie = `theme=${preference}; path=/; max-age=31536000; samesite=lax`;
    if (readCookiePreference() === preference) sessionPreference = null;
  } catch {
    // A browser can reject storage with an exception or ignore the write silently.
  }
}
function resolveTheme(preference: ThemePreference): Theme {
  if (preference === "rusmodern") return "light";
  if (preference === "light" || preference === "dark") return preference;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function applyTheme(preference: ThemePreference, theme = resolveTheme(preference)): void {
  const { dataset } = document.documentElement;
  dataset.theme = theme;
  if (preference === "rusmodern") dataset.themeStyle = preference;
  else delete dataset.themeStyle;
}
function synchronizeTheme(preference: ThemePreference): void {
  const root = document.documentElement;
  const theme = resolveTheme(preference);
  const style = preference === "rusmodern" ? preference : undefined;
  if (root.dataset.theme === theme && root.dataset.themeStyle === style) return;
  if (typeof CSS.registerProperty !== "function") {
    applyTheme(preference, theme);
    return;
  }
  const version = ++themeTransitionVersion;
  root.style.setProperty("--transition-theme", "0s");
  applyTheme(preference, theme);
  void Promise.allSettled(root.getAnimations().map((animation) => animation.finished)).then(() => {
    if (version === themeTransitionVersion) root.style.removeProperty("--transition-theme");
  });
}
function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(THEME_EVENT, onStoreChange);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  function onSystemChange() {
    synchronizeTheme(readPreference());
    onStoreChange();
  }
  media.addEventListener("change", onSystemChange);
  // The system may change after the initial layout effect but before subscribing.
  // Reconcile even if the new snapshot equals React's server snapshot.
  synchronizeTheme(readPreference());
  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    media.removeEventListener("change", onSystemChange);
  };
}
export function useThemePreference(initialTheme: Theme) {
  const pathname = usePathname();
  useEffect(() => {
    function refresh() {
      synchronizeTheme(readPreference());
      window.dispatchEvent(new Event(THEME_EVENT));
    }
    function onVisibilityChange() {
      if (document.visibilityState === "visible") refresh();
    }
    function onCookieChange(event: CookieChangeEvent) {
      if ([...event.changed, ...event.deleted].some((cookie) => cookie.name === "theme")) refresh();
    }
    let store: CookieStore | undefined;
    try {
      // Firefox can receive a broadcast before another tab's cookie write is visible.
      // The cookie event fires after the receiving document has the new value.
      store = window.cookieStore;
      store?.addEventListener("change", onCookieChange);
    } catch {
      // Sandboxed documents can reject access to the cookie store.
    }
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", onVisibilityChange);
    refresh();
    return () => {
      store?.removeEventListener("change", onCookieChange);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);
  useLayoutEffect(() => {
    // Root layouts can update during locale navigation; restore the persisted choice before paint.
    applyTheme(readPreference());
    window.dispatchEvent(new Event(THEME_EVENT));
  }, [pathname]);
  // Static HTML cannot know the visitor's preference. Leave all choices unpressed until hydration.
  const themePreference = useSyncExternalStore<ThemePreference | null>(
    subscribe,
    readPreference,
    () => null
  );
  const theme = useSyncExternalStore(
    subscribe,
    () => resolveTheme(readPreference()),
    () => initialTheme
  );
  const setTheme = useCallback<Dispatch<SetStateAction<ThemePreference>>>((next) => {
    const preference = typeof next === "function" ? next(readPreference()) : next;
    savePreference(preference);
    synchronizeTheme(preference);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);
  return { theme, themePreference, setTheme };
}
