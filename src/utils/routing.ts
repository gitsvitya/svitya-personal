import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  SECTION_PATHS,
  type Language,
  type LocalizedDetailPath,
  type LocalizedPath,
  type SectionPath,
} from "../types/domain";

type ParsedLocalizedPath = {
  hasLocale: boolean;
  language: Language | null;
  sectionPath: string;
  detailSlug: string | null;
  isSectionValid: boolean;
};

export function trimPath(path?: string | null): string {
  if (!path) return "/";
  return path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
}

export function isSupportedLanguage(value?: string | null): value is Language {
  return value !== null && value !== undefined && LANGUAGES.includes(value as Language);
}

export function isAllowedSectionPath(path?: string | null): path is SectionPath {
  return path !== null && path !== undefined && SECTION_PATHS.includes(path as SectionPath);
}

export function normalizeSectionPath(path?: string | null): SectionPath {
  const trimmed = trimPath(path);
  if (isAllowedSectionPath(trimmed)) return trimmed;
  return "/about";
}

export function parseLocalizedPath(path?: string | null): ParsedLocalizedPath {
  const trimmed = trimPath(path);
  const chunks = trimmed.split("/").filter(Boolean);
  const [firstChunk, secondChunk, thirdChunk] = chunks;

  if (firstChunk && isSupportedLanguage(firstChunk)) {
    const sectionPath = secondChunk ? `/${secondChunk}` : "/about";
    return {
      hasLocale: true,
      language: firstChunk,
      sectionPath,
      detailSlug: thirdChunk || null,
      isSectionValid: isAllowedSectionPath(sectionPath),
    };
  }

  return {
    hasLocale: false,
    language: null,
    sectionPath: trimmed,
    detailSlug: null,
    isSectionValid: isAllowedSectionPath(trimmed),
  };
}

export function buildLocalizedPath(
  language?: string | null,
  sectionPath?: string | null
): LocalizedPath {
  const normalizedLanguage = isSupportedLanguage(language) ? language : DEFAULT_LANGUAGE;
  const normalizedSectionPath = normalizeSectionPath(sectionPath);
  return `/${normalizedLanguage}${normalizedSectionPath}` as LocalizedPath;
}

export function buildLocalizedDetailPath(
  language?: string | null,
  sectionPath?: string | null,
  slug?: string | null
): LocalizedDetailPath {
  const normalizedLanguage = isSupportedLanguage(language) ? language : DEFAULT_LANGUAGE;
  const normalizedSectionPath = normalizeSectionPath(sectionPath);
  const normalizedSlug = slug || "";
  return `/${normalizedLanguage}${normalizedSectionPath}/${normalizedSlug}` as LocalizedDetailPath;
}

export function getLegacyHashPath(): SectionPath | null {
  if (typeof window === "undefined") return null;
  const { hash } = window.location;
  switch (hash) {
    case "#workExp":
      return "/work";
    case "#projectsExp":
      return "/projects";
    case "#otherExp":
      return "/activities";
  }
  if (!hash.startsWith("#/")) return null;
  const candidate = trimPath(hash.slice(1));
  return isAllowedSectionPath(candidate) ? candidate : null;
}

// Keep locale links and their client-side navigation identical, including 404 URLs.
export function buildLanguageSwitchPath(language: Language, pathname: string): string {
  const path = trimPath(pathname);
  return /^\/(ru|en)(?:\/|$)/.test(path)
    ? path.replace(/^\/(ru|en)(?=\/|$)/, `/${language}`)
    : `/${language}${path === "/" ? "/about" : path}`;
}
