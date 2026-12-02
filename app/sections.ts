import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  SECTIONS,
  type Language,
  type Section,
} from "../src/types/domain";

export const SUPPORTED_LANGUAGES = LANGUAGES;
export const SUPPORTED_SECTIONS = SECTIONS;

type PageCopy = {
  title: string;
  description: string;
};

type PageCopyMap = Record<Language, Record<Section, PageCopy>>;

export function resolveLanguage(value?: string | null): Language {
  if (SUPPORTED_LANGUAGES.includes(value as Language)) return value as Language;
  return DEFAULT_LANGUAGE;
}

export function isSupportedLanguage(value?: string | null): value is Language {
  return value !== null && value !== undefined && SUPPORTED_LANGUAGES.includes(value as Language);
}

export function resolveLanguageFromHeader(acceptLanguage?: string | null): Language {
  if (!acceptLanguage || typeof acceptLanguage !== "string") {
    return DEFAULT_LANGUAGE;
  }

  const preferences = acceptLanguage
    .toLowerCase()
    .split(",")
    .flatMap((item) => {
      const [tag, ...params] = item.split(";").map((part) => part.trim());
      const weight = params.find((param) => param.startsWith("q="));
      const q = weight ? Number(weight.slice(2)) : 1;
      return tag && q >= 0 && q <= 1 ? [{ tag, q }] : [];
    })
    .sort((a, b) => b.q - a.q || Number(a.tag === "*") - Number(b.tag === "*"));

  const wildcard = preferences.find(({ tag }) => tag === "*");
  const choices = SUPPORTED_LANGUAGES.flatMap((language) => {
    // An exact language range overrides a regional fallback, and both override "*".
    const preference =
      preferences.find(({ tag }) => tag === language) ??
      preferences.find(({ tag }) => tag.startsWith(`${language}-`)) ??
      wildcard;
    if (preference?.q === 0) return [];
    return [{ language, rank: preference ? preferences.indexOf(preference) : preferences.length }];
  });
  choices.sort(
    (a, b) =>
      a.rank - b.rank ||
      Number(b.language === DEFAULT_LANGUAGE) - Number(a.language === DEFAULT_LANGUAGE)
  );
  return choices[0]?.language ?? DEFAULT_LANGUAGE;
}

export function resolveSection(value?: string | null): Section {
  if (SUPPORTED_SECTIONS.includes(value as Section)) return value as Section;
  return "about";
}

export function isSupportedSection(value?: string | null): value is Section {
  return value !== null && value !== undefined && SUPPORTED_SECTIONS.includes(value as Section);
}

const PAGE_COPY: PageCopyMap = {
  ru: {
    terminal: {
      title: "Терминал | Виктор Строков",
      description:
        "Терминал сайта Виктора Строкова. Введите /help, чтобы посмотреть список команд.",
    },
    settings: {
      title: "Настройки | Виктор Строков",
      description: "Настройки темы, языка и cookie сайта.",
    },
    about: {
      title: "Обо мне | Виктор Строков",
      description:
        "Виктор Строков развивает продукты для бизнеса и занимается рыночной аналитикой. Здесь — опыт работы, собственные проекты и увлечения.",
    },
    work: {
      title: "Опыт работы | Виктор Строков",
      description:
        "Работа Виктора Строкова в ХимИнсайт, на Национальной товарной бирже, в Лукойле, Калашникове и Thomson Reuters: задачи, вклад и результаты.",
    },
    projects: {
      title: "Проекты | Виктор Строков",
      description:
        "Собственные проекты Виктора Строкова: одежда и текстиль Mad Burglar Cat, приложение для прогулок MappNgo и конкурсная площадка Venivi.",
    },
    activities: {
      title: "Увлечения | Виктор Строков",
      description:
        "Перцы чили и развитие Svitya.com — увлечения Виктора Строкова, о которых он рассказывает на своём сайте.",
    },
  },
  en: {
    terminal: {
      title: "Terminal | Victor Strokov",
      description:
        "The terminal for Victor Strokov’s website. Type /help to see the available commands.",
    },
    settings: {
      title: "Settings | Victor Strokov",
      description: "Site appearance, language and cookie notice.",
    },
    about: {
      title: "About | Victor Strokov",
      description:
        "Victor Strokov develops products for businesses and works in market analysis. Explore his work, personal projects and interests.",
    },
    work: {
      title: "Work Experience | Victor Strokov",
      description:
        "Victor Strokov’s work at ChemInsight, the National Mercantile Exchange, Lukoil, Kalashnikov and Thomson Reuters: the challenges, his contribution and the results.",
    },
    projects: {
      title: "Projects | Victor Strokov",
      description:
        "Victor Strokov’s projects: Mad Burglar Cat clothing and home textiles, the MappNgo city walks app project and the Venivi contest platform.",
    },
    activities: {
      title: "Interests | Victor Strokov",
      description:
        "Growing chili peppers and building Svitya.com: Victor Strokov’s interests beyond his professional work.",
    },
  },
};

export function getPageCopy(language?: string | null, section?: string | null): PageCopy {
  const lang = resolveLanguage(language);
  const page = resolveSection(section);
  return PAGE_COPY[lang][page];
}

export { DEFAULT_LANGUAGE };
