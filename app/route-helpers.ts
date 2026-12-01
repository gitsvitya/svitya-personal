import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Language, Section } from "../src/types/domain";
import type { LocalizedCompany } from "../src/content/portfolio";
import { buildPageMetadata, getSiteName } from "./seo";
import {
  getPageCopy,
  isSupportedLanguage,
  isSupportedSection,
  resolveLanguage,
  resolveSection,
  SUPPORTED_LANGUAGES,
  SUPPORTED_SECTIONS,
} from "./sections";
import { getPreferredLanguage } from "./redirectByLocale";

type AwaitableParams<T> = Promise<T | undefined> | undefined;

type LocalizedSectionParams = {
  lang?: string;
  section?: string;
};

export type LocalizedSectionPageProps = {
  params?: AwaitableParams<LocalizedSectionParams>;
};

type ResolvedLocalizedSectionParams = {
  rawLanguage?: string;
  language: Language;
  rawSection?: string;
  section: Section;
  isLanguageValid: boolean;
  isSectionValid: boolean;
};

export function getLocalizedSectionStaticParams(): Array<{ lang: Language; section: Section }> {
  return SUPPORTED_LANGUAGES.flatMap((lang) =>
    SUPPORTED_SECTIONS.map((section) => ({ lang, section }))
  );
}

export async function resolveLocalizedSectionParams(
  params?: AwaitableParams<LocalizedSectionParams>
): Promise<ResolvedLocalizedSectionParams> {
  const resolvedParams = await params;
  const rawLanguage = resolvedParams?.lang;
  const rawSection = resolvedParams?.section;

  return {
    rawLanguage,
    rawSection,
    language: resolveLanguage(rawLanguage),
    section: resolveSection(rawSection),
    isLanguageValid: isSupportedLanguage(rawLanguage),
    isSectionValid: isSupportedSection(rawSection),
  };
}

export function buildLocalizedSectionMetadata(language: Language, section: Section): Metadata {
  const copy = getPageCopy(language, section);

  return buildPageMetadata({
    title: copy.title,
    description: copy.description,
    section,
    language,
  });
}

export function buildLocalizedCompanyMetadata(
  language: Language,
  section: Section,
  company: LocalizedCompany
): Metadata {
  return buildPageMetadata({
    title: getCompanyPageTitle(language, company),
    description: `${company.title}. ${company.about}`,
    section,
    language,
    slug: company.slug,
  });
}

export function getCompanyPageTitle(language: Language, company: LocalizedCompany): string {
  return `${company.name} | ${getSiteName(language)}`;
}

export type RedirectPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function redirectToPreferredSection(
  section: Section,
  searchParams: RedirectPageProps["searchParams"]
): Promise<never> {
  const [language, params] = await Promise.all([getPreferredLanguage(), searchParams]);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const entry of value) query.append(key, entry);
    } else if (value !== undefined) {
      query.append(key, value);
    }
  }
  const path = `/${language}/${section}`;
  redirect(query.size ? `${path}?${query}` : path);
}
