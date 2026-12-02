"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Language } from "../../types/domain";
import Section from "../Section/Section";
import { useSitePreferences } from "../SiteShell/SitePreferencesContext";
import { executeCommand } from "./commands";
import { MAX_INPUT, saveCommand, useTerminalHistory, type HistoryEntry } from "./history";
import styles from "./AppTerminal.module.css";

const copy = {
  ru: {
    title: "Терминал",
    intro: "Это место для приколов и экспериментов с сайтом.",
    beforeHelp: "Введите",
    afterHelp: ", чтобы увидеть список всех доступных команд.",
    command: "Команда",
    run: "Выполнить",
    log: "История команд",
    empty: "Здесь появятся ваши команды и ответы.",
    retry: "Скачать ещё раз",
    cv: "Резюме",
    cleared: "История очищена.",
    rusmodern: "Тема «Русский модерн» включена.",
    system: "Включена системная тема.",
    examples: "Примеры",
  },
  en: {
    title: "Terminal",
    intro: "This is where I keep jokes and experiments for the site.",
    beforeHelp: "Type",
    afterHelp: " to see all available commands.",
    command: "Command",
    run: "Run",
    log: "Command history",
    empty: "Your commands and their replies will appear here.",
    retry: "Download again",
    cv: "CV",
    cleared: "History cleared.",
    rusmodern: "Russian Art Nouveau theme enabled.",
    system: "System theme enabled.",
    examples: "Examples",
  },
};

function TerminalReply({
  entry,
  onSelect,
}: {
  entry: HistoryEntry;
  onSelect: (command: string) => void;
}) {
  const { result, language } = entry;
  const text = copy[language];
  if (result.kind === "error") return <p>{result.text}</p>;
  if (result.kind === "theme") return <p>{text[result.preference]}</p>;
  if (result.kind === "download") {
    return (
      <p>
        {text.cv} ({result.language.toUpperCase()}, {result.format.toUpperCase()}).{" "}
        <a className={styles.action} href={result.href} download={result.filename}>
          {text.retry}
        </a>
      </p>
    );
  }
  const detailed = result.entries.length === 1;
  return (
    <ul className={styles.help}>
      {result.entries.map((command) => (
        <li key={command.name}>
          <button className={styles.action} type="button" onClick={() => onSelect(command.name)}>
            <code>{command.name}</code>
          </button>
          {" — "}
          {command.description}
          {detailed && (
            <div className={styles.detail}>
              <code>{command.usage}</code>
              <div>
                {text.examples}
                {" · "}
                {command.examples.map((example) => (
                  <button
                    key={example}
                    type="button"
                    className={styles.example}
                    onClick={() => onSelect(example)}
                  >
                    <code>{example}</code>
                  </button>
                ))}
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function AppTerminal({ language }: { language: Language }) {
  const text = copy[language];
  const { setTheme } = useSitePreferences();
  const history = useTerminalHistory();
  const [input, setInput] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history]);

  function selectCommand(command: string) {
    setInput(command);
    field.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = input.trim();
    const result = executeCommand(command, language);
    if (result.kind === "empty") return;
    if (result.kind === "theme") setTheme(result.preference);
    if (result.kind === "download") {
      const link = document.createElement("a");
      link.href = result.href;
      link.download = result.filename;
      link.click();
    }
    saveCommand(command, language, result);
    setAnnouncement(result.kind === "clear" ? text.cleared : "");
    selectCommand("");
  }

  return (
    <Section id="terminal" title={text.title} contentClassName={styles.layout}>
      <p className={styles.intro}>
        {text.intro} {text.beforeHelp}{" "}
        <button className={styles.action} type="button" onClick={() => selectCommand("/help")}>
          <code>/help</code>
        </button>
        {text.afterHelp}
      </p>
      <div className={styles.console}>
        <div className={styles.screen}>
          {!history.length && (
            <p className={styles.empty} aria-hidden="true">
              {text.empty}
            </p>
          )}
          <div className={styles.log} ref={log} role="log" aria-label={text.log} tabIndex={0}>
            {history.map((entry) => (
              <div key={entry.id} lang={entry.language} className={styles.entry}>
                <p className={styles.command}>
                  <span aria-hidden="true">› </span>
                  <code>{entry.input}</code>
                </p>
                <TerminalReply entry={entry} onSelect={selectCommand} />
              </div>
            ))}
          </div>
        </div>
        <form className={styles.form} onSubmit={submit}>
          <div className={styles.inputWrap}>
            <span aria-hidden="true">›</span>
            <input
              type="text"
              ref={field}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              aria-label={text.command}
              placeholder={text.command}
              maxLength={MAX_INPUT}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
            />
          </div>
          <button type="submit" className="button-control">
            {text.run}
          </button>
        </form>
      </div>
      <span className={styles.srOnly} role="status">
        {announcement}
      </span>
    </Section>
  );
}
