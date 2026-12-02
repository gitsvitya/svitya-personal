import { notFound } from "next/navigation";
import AppSettings from "@/src/components/AppSettings/AppSettings";
import AppAboutMe from "@/src/components/AppAboutMe/AppAboutMe";
import AppTerminal from "@/src/components/AppTerminal/AppTerminal";
import PortfolioSection from "@/src/components/PortfolioSection/PortfolioSection";
import { getTranslations } from "@/src/content/ui-text";
import {
  buildLocalizedSectionMetadata,
  getLocalizedSectionStaticParams,
  resolveLocalizedSectionParams,
  type LocalizedSectionPageProps,
} from "@/app/route-helpers";

export function generateStaticParams() {
  return getLocalizedSectionStaticParams();
}

export const dynamicParams = false;

export async function generateMetadata({ params }: LocalizedSectionPageProps) {
  const { language, section } = await resolveLocalizedSectionParams(params);
  return buildLocalizedSectionMetadata(language, section);
}

export default async function LocalizedSectionPage({ params }: LocalizedSectionPageProps) {
  const { language, section, isLanguageValid, isSectionValid } =
    await resolveLocalizedSectionParams(params);

  if (!isLanguageValid || !isSectionValid) {
    notFound();
  }

  const text = getTranslations(language);

  switch (section) {
    case "about":
      return <AppAboutMe text={text} language={language} />;
    case "settings":
      return <AppSettings />;
    case "terminal":
      return <AppTerminal language={language} />;
    default:
      return <PortfolioSection section={section} language={language} text={text} />;
  }
}
