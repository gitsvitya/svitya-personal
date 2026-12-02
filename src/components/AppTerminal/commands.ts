import type { Language, ThemePreference } from "../../types/domain";
import { getDownloadFilename } from "../../utils/downloads";

type CvFormat = "pdf" | "docx";

export type HelpEntry = {
  name: string;
  usage: string;
  options?: string[];
  description: string;
  examples: string[];
};

export type CommandResult =
  | { kind: "empty" }
  | { kind: "clear" }
  | { kind: "error"; text: string }
  | { kind: "help"; entries: HelpEntry[] }
  | { kind: "theme"; preference: ThemePreference }
  | { kind: "download"; href: string; filename: string; language: Language; format: CvFormat };

type CommandName = `/${string}`;

type Command = {
  name: CommandName;
  aliases?: CommandName[];
  hidden?: boolean;
  options?: (language: Language) => string[];
  syntax?: Record<Language, string>;
  description: Record<Language, string>;
  examples: string[];
  run: (args: string[], language: Language) => CommandResult | undefined;
};

const themeOptions = [
  { value: "0", preference: "system", ru: "Системная тема", en: "System theme" },
  { value: "1", preference: "light", ru: "Светлая тема", en: "Light theme" },
  { value: "2", preference: "dark", ru: "Тёмная тема", en: "Dark theme" },
  {
    value: "3",
    preference: "rusmodern",
    ru: "Русский модерн (экспериментальная)",
    en: "Russian Art Nouveau (experimental)",
  },
] as const;

const rusmodernCommand = "/experemental_theme_rusmodern";

const commands: Command[] = [
  {
    name: "/help",
    syntax: { ru: "[команда]", en: "[command]" },
    description: {
      ru: "Показать список команд или справку по одной команде.",
      en: "List commands or show help for one command.",
    },
    examples: ["/help", "/help /cv"],
    run: showHelp,
  },
  {
    name: "/cv",
    syntax: { ru: "[ru|en] [pdf|docx]", en: "[ru|en] [pdf|docx]" },
    description: {
      ru: "Скачать мое резюме. По умолчанию — PDF на языке страницы.",
      en: "Download my CV. The default is a PDF in the page language.",
    },
    examples: ["/cv", "/cv en docx", "/cv pdf"],
    run: downloadCv,
  },
  {
    name: "/set_theme",
    syntax: { ru: "<0|1|2|3>", en: "<0|1|2|3>" },
    description: { ru: "Установить тему оформления.", en: "Set the site theme." },
    options: (language) => themeOptions.map((option) => `${option.value} — ${option[language]}`),
    examples: ["/set_theme 3", "/set_theme 0"],
    run: (args) => {
      const option = themeOptions.find(({ value }) => value === args[0]);
      return args.length === 1 && option
        ? { kind: "theme", preference: option.preference }
        : undefined;
    },
  },
  {
    // Keep old commands and saved terminal sessions readable.
    name: rusmodernCommand,
    hidden: true,
    syntax: { ru: "<1|0>", en: "<1|0>" },
    description: {
      ru: "Включить тему «Русский модерн» (1) или вернуться к системной теме (0).",
      en: "Enable the Russian Art Nouveau theme (1) or return to the system theme (0).",
    },
    examples: [`${rusmodernCommand} 1`, `${rusmodernCommand} 0`],
    run: (args) => {
      const [value] = args;
      if (args.length !== 1 || (value !== "1" && value !== "0")) return undefined;
      return { kind: "theme", preference: value === "1" ? "rusmodern" : "system" };
    },
  },
  {
    name: "/clear",
    aliases: ["/clean"],
    description: {
      ru: "Очистить экран терминала. Также можно ввести /clean.",
      en: "Clear the terminal screen. You can also use /clean.",
    },
    examples: ["/clear", "/clean"],
    run: (args) => (args.length === 0 ? { kind: "clear" } : undefined),
  },
];

const listedCommands = commands.filter((command) => !command.hidden);
const completionNames = listedCommands.flatMap(({ name, aliases = [] }) => [name, ...aliases]);

function findCommand(name: string) {
  return commands.find(
    (command) => command.name === name || command.aliases?.some((alias) => alias === name)
  );
}

export function completeCommand(input: string): string | null {
  const prefix = input.trimStart().toLowerCase();
  if (!prefix || prefix === "/" || /\s/.test(prefix)) return null;
  const matches = completionNames.filter((name) => name.startsWith(prefix));
  const [name] = matches;
  if (matches.length !== 1 || !name || name === prefix) return null;
  return input.slice(0, -prefix.length) + name;
}

function usage(command: Command, language: Language): string {
  return command.syntax ? `${command.name} ${command.syntax[language]}` : command.name;
}

function helpEntry(command: Command, language: Language): HelpEntry {
  return {
    name: command.name,
    usage: usage(command, language),
    options: command.options?.(language),
    description: command.description[language],
    examples: command.examples,
  };
}

export function unknownCommand(language: Language): Extract<CommandResult, { kind: "error" }> {
  return {
    kind: "error",
    text:
      language === "ru"
        ? "Неизвестная команда. Введите /help для списка команд."
        : "Unknown command. Type /help to list commands.",
  };
}

function showHelp(args: string[], language: Language): CommandResult | undefined {
  const [target] = args;
  if (!target) {
    return { kind: "help", entries: listedCommands.map((command) => helpEntry(command, language)) };
  }
  if (args.length > 1) return undefined;
  const command = findCommand(target) ?? findCommand(`/${target}`);
  return command
    ? { kind: "help", entries: [helpEntry(command, language)] }
    : unknownCommand(language);
}

const cvPath = {
  ru: "/cv/ru/CV_Строков_Виктор",
  en: "/cv/en/CV_Strokov_Victor",
} satisfies Record<Language, string>;

function downloadCv(args: string[], pageLanguage: Language): CommandResult | undefined {
  const [first, second] = args;
  const hasLanguage = first === "ru" || first === "en";
  if (args.length > (hasLanguage ? 2 : 1)) return undefined;
  const language = hasLanguage ? first : pageLanguage;
  const format = (hasLanguage ? second : first) ?? "pdf";
  if (format !== "pdf" && format !== "docx") return undefined;
  const href = `${cvPath[language]}.${format}`;
  return { kind: "download", href, filename: getDownloadFilename(href), language, format };
}

export function executeCommand(input: string, language: Language): CommandResult {
  const [name, ...args] = input.trim().toLowerCase().split(/\s+/);
  if (!name) return { kind: "empty" };
  const command = findCommand(name);
  if (!command) return unknownCommand(language);
  return (
    command.run(args, language) ?? {
      kind: "error",
      text:
        language === "ru"
          ? `Формат команды: ${usage(command, language)}`
          : `Usage: ${usage(command, language)}`,
    }
  );
}
