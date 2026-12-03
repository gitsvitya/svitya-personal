import Image from "next/image";
import { BASE_URL } from "@/app/site.mjs";
import { LINKEDIN_URL, TELEGRAM_URL } from "../../content/contact-links";
import type { AppTranslations } from "../../content/ui-text";
import type { Language } from "../../types/domain";
import { buildLocalizedPath } from "../../utils/routing";
import portrait from "../../images/pages/about/portrait.png";
import TransitionLink from "../SiteShell/TransitionLink";
import Section from "../Section/Section";
import styles from "./AppAboutMe.module.css";

type AppAboutMeProps = { text: AppTranslations; language: Language };

function AppAboutMe({ text, language }: AppAboutMeProps) {
  const url = new URL(buildLocalizedPath(language, "/about"), BASE_URL).href;
  const profile = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    inLanguage: language,
    mainEntity: {
      "@type": "Person",
      "@id": `${BASE_URL}/#person`,
      name: text.about.title,
      description: text.about.description,
      image: new URL(portrait.src, BASE_URL).href,
      sameAs: [TELEGRAM_URL, LINKEDIN_URL],
    },
  };

  return (
    <Section id="about" contentClassName={styles.container}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, "\\u003c") }}
      />
      <div className={styles.hero}>
        <div className={styles.identity}>
          <Image
            className={styles.photo}
            src={portrait}
            alt={text.about.portraitAlt}
            sizes="(max-width: 768px) 144px, (max-width: 1024px) 220px, 300px"
            preload
          />
        </div>
        <div className={styles.overview}>
          <div className={styles.heading}>
            <h1 className={styles.header}>{text.about.title}</h1>
            <p className={styles.subheader}>{text.about.subtitle}</p>
          </div>
          <p className={styles.paragraph}>{text.about.description}</p>
          <div className={styles.actions}>
            <TransitionLink
              className="button-control arrow-link"
              href={buildLocalizedPath(language, "/work")}
              prefetchWhen="idle"
            >
              {text.about.work}{" "}
              <span className="link-arrow" aria-hidden="true">
                →
              </span>
            </TransitionLink>
            <TransitionLink
              className="button-control arrow-link"
              href={buildLocalizedPath(language, "/projects")}
              prefetchWhen="idle"
            >
              {text.about.projects}{" "}
              <span className="link-arrow" aria-hidden="true">
                →
              </span>
            </TransitionLink>
          </div>
        </div>
      </div>
      <div className={styles.contact}>
        <p className={styles.contactBody}>
          <span className={styles.invitation}>{text.about.invitation}</span>{" "}
          <span>{text.about.invitationDetail}</span>
        </p>
        <a
          className={`button-control button-primary arrow-link ${styles.contactLink}`}
          href={TELEGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.about.contact}{" "}
          <span className="link-arrow" aria-hidden="true">
            →
          </span>
        </a>
      </div>
    </Section>
  );
}

export default AppAboutMe;
