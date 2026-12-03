import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import type { Language, SectionPath } from "../../types/domain";
import type { AppTranslations } from "../../content/ui-text";
import { shouldHandleClientNavigation } from "../../utils/navigation";
import { buildLanguageSwitchPath, buildLocalizedPath } from "../../utils/routing";
import AppIcon from "../AppIcon/AppIcon";
import RoutePrefetchLink from "../SiteShell/RoutePrefetchLink";
import { useRouteTransition } from "../SiteShell/RouteTransitionContext";
import { useSitePreferences } from "../SiteShell/SitePreferencesContext";
import styles from "./AppHeader.module.css";

const DESKTOP_MEDIA_QUERY = "(min-width: 769px)";
type AppHeaderProps = {
  text: AppTranslations;
  language: Language;
  activePath: SectionPath | null;
  onNavigate: (path: SectionPath) => void;
};

function AppHeader({ text, language, activePath, onNavigate }: AppHeaderProps) {
  const pathname = usePathname();
  const { changeLanguage } = useSitePreferences();
  const { pendingHref } = useRouteTransition();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const menuButtonRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const navigationItems: Array<{
    path: SectionPath;
    label: string;
    icon?: "terminal" | "settings";
  }> = [
    { path: "/about", label: text.sections.about },
    { path: "/work", label: text.navigation.work },
    { path: "/projects", label: text.sections.projects },
    { path: "/activities", label: text.sections.activities },
    { path: "/terminal", label: text.sections.terminal, icon: "terminal" },
    { path: "/settings", label: text.sections.settings, icon: "settings" },
  ];

  useLayoutEffect(() => {
    if (previousPath.current !== pathname && menuRef.current) menuRef.current.open = false;
    previousPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    function handleDesktopChange(event: MediaQueryListEvent) {
      if (event.matches && menu) menu.open = false;
    }
    const desktopMedia = window.matchMedia(DESKTOP_MEDIA_QUERY);
    desktopMedia.addEventListener("change", handleDesktopChange);
    return () => desktopMedia.removeEventListener("change", handleDesktopChange);
  }, []);

  function handleNavigation(event: MouseEvent<HTMLAnchorElement>, path: SectionPath) {
    if (!shouldHandleClientNavigation(event)) return;
    event.preventDefault();
    onNavigate(path);
    if (path === activePath && menuRef.current) menuRef.current.open = false;
  }

  return (
    <header className={styles.header}>
      <a className="skip-link" href="#main-content">
        {text.navigation.skipToContent}
      </a>
      <div className={`layout-container ${styles.container}`}>
        <nav aria-label={text.navigation.menuLabel} className={styles.navigationBlock}>
          <details
            ref={menuRef}
            className={styles.menu}
            suppressHydrationWarning
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (next instanceof Node && !event.currentTarget.contains(next)) {
                event.currentTarget.open = false;
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.preventDefault();
                event.currentTarget.open = false;
                menuButtonRef.current?.focus();
              }
            }}
          >
            <summary
              ref={menuButtonRef}
              role="button"
              className={`button-control ${styles.menuToggle}`}
              aria-controls="app-nav-list"
            >
              <span className={`button-label ${styles.openLabel}`}>
                {text.navigation.menuLabel}
              </span>
              <span className={`button-label ${styles.closeLabel}`}>
                {language === "ru" ? "Закрыть" : "Close"}
              </span>
              <span className={styles.menuIcon} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </summary>
            <ul id="app-nav-list" className={styles.listItems}>
              {navigationItems.map(({ path, label, icon }) => {
                const isActive = activePath === path;
                const href = buildLocalizedPath(language, path);
                return (
                  <li
                    key={path}
                    className={`${styles.listItem} ${isActive ? styles.listItemActive : ""}`}
                  >
                    <RoutePrefetchLink
                      className={`${styles.listItemLink} ${icon ? styles.iconLink : ""} ${isActive ? styles.listItemLinkActive : ""}`}
                      href={href}
                      data-navigation-pending={pendingHref === href || undefined}
                      aria-current={
                        isActive ? (pathname === href ? "page" : "location") : undefined
                      }
                      aria-label={icon ? label : undefined}
                      title={icon ? label : undefined}
                      onClick={(event) => handleNavigation(event, path)}
                    >
                      {icon ? (
                        <>
                          <AppIcon name={icon} className={styles.linkIcon} />
                          <span className={styles.iconLabel}>{label}</span>
                        </>
                      ) : (
                        <span key={language} className="route-reveal">
                          {label}
                        </span>
                      )}
                    </RoutePrefetchLink>
                  </li>
                );
              })}
            </ul>
          </details>
        </nav>
        <div className={styles.languages} role="group" aria-label={text.settings.language}>
          {(["ru", "en"] as const).map((locale) => {
            const href = buildLanguageSwitchPath(locale, pathname);
            return (
              <span
                key={locale}
                className={`${styles.languageItem} ${language === locale ? styles.languageItemActive : ""}`}
              >
                <RoutePrefetchLink
                  prefetchWhen={activePath === null ? "never" : "intent"}
                  lang={locale}
                  href={href}
                  data-navigation-pending={pendingHref === href || undefined}
                  className={styles.language}
                  aria-current={language === locale ? "true" : undefined}
                  onClick={(event) => {
                    if (!shouldHandleClientNavigation(event)) return;
                    event.preventDefault();
                    changeLanguage(locale);
                  }}
                >
                  {locale.toUpperCase()}
                </RoutePrefetchLink>
              </span>
            );
          })}
        </div>
      </div>
    </header>
  );
}
export default AppHeader;
