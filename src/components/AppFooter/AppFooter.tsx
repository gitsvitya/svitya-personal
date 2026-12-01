import { useSyncExternalStore } from "react";
import { LINKEDIN_URL, TELEGRAM_URL } from "../../content/contact-links";
import type { Language } from "../../types/domain";
import type { AppTranslations } from "../../content/ui-text";
import AppIcon from "../AppIcon/AppIcon";
import styles from "./AppFooter.module.css";

type AppFooterProps = {
  text: AppTranslations;
  language: Language;
  initialYear: number;
};

const subscribeToHydration = () => () => undefined;
const getCurrentYear = () => new Date().getFullYear();

function AppFooter({ text, language, initialYear }: AppFooterProps) {
  // Hydrate with the year serialized by the server, then use the visitor's current year.
  const currentYear = useSyncExternalStore(subscribeToHydration, getCurrentYear, () => initialYear);

  return (
    <footer className={styles.footer} id="footer">
      <div key={language} className={`layout-container ${styles.container} route-reveal`}>
        <div className={styles.disclaimerBlock}>
          <div className={styles.contactsBlock}>
            <span className={styles.text}>{text.footer.contacts}:</span>
            <div className={styles.navigation}>
              <ul className={styles.navigationList}>
                <li className={styles.navigationListItem}>
                  <a
                    className={styles.link}
                    href={TELEGRAM_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <AppIcon name="telegram" className={styles.linkPic} />
                    <span className={styles.linkText}>Telegram</span>
                  </a>
                </li>
                <li className={styles.navigationListItem}>
                  <a className={styles.link} href="mailto:strokov.victor@gmail.com">
                    <AppIcon name="email" className={styles.linkPic} />
                    <span className={styles.linkText}>E-mail</span>
                  </a>
                </li>
                <li className={styles.navigationListItem}>
                  <a
                    className={styles.link}
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <AppIcon name="linkedin" className={styles.linkPic} />
                    <span className={styles.linkText}>LinkedIn</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <span className={styles.year}>{currentYear}</span>
      </div>
    </footer>
  );
}

export default AppFooter;
