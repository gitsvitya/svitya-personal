import { useSyncExternalStore } from "react";
import type { Language } from "../../types/domain";
import { executeCommand, unknownCommand, type CommandResult } from "./commands";

type SubmittedResult = Exclude<CommandResult, { kind: "empty" }>;
type SubmittedCommand = { input: string; language: Language; clearedScreen?: true };
export type HistoryEntry = {
  id: number;
  input: string;
  language: Language;
  result: Exclude<SubmittedResult, { kind: "clear" }>;
};
type TerminalHistory = { commands: SubmittedCommand[]; entries: HistoryEntry[] };

export const MAX_INPUT = 256;
const LIMIT = 50;
const STORAGE_KEY = "svitya:terminal:history:v2";
const PREVIOUS_STORAGE_KEY = "svitya:terminal:history:v1";
const empty: TerminalHistory = { commands: [], entries: [] };
let history: TerminalHistory | undefined;
const listeners = new Set<() => void>();

function appendCommand(
  current: TerminalHistory,
  input: string,
  language: Language,
  result: SubmittedResult
): TerminalHistory {
  const command: SubmittedCommand = { input, language };
  if (result.kind === "clear") command.clearedScreen = true;
  const commands = [...current.commands, command].slice(-LIMIT);
  if (result.kind === "clear") return { commands, entries: [] };
  const id = (current.entries.at(-1)?.id ?? -1) + 1;
  const entries = [...current.entries, { id, input, language, result }].slice(-LIMIT);
  return { commands, entries };
}

function readHistory(): TerminalHistory {
  if (history) return history;
  history = empty;
  try {
    const current = sessionStorage.getItem(STORAGE_KEY);
    const saved: unknown = JSON.parse(
      current ?? sessionStorage.getItem(PREVIOUS_STORAGE_KEY) ?? "[]"
    );
    if (Array.isArray(saved)) {
      for (const item of saved.slice(-LIMIT)) {
        if (!item || typeof item.input !== "string" || item.input.length > MAX_INPUT) continue;
        if (item.language !== "ru" && item.language !== "en") continue;
        let input: string = item.input;
        if (current === null) input = input.replace(/^set_theme(?=\s|$)/i, "/set_theme");
        // Keep an old successful clear usable from the keyboard history.
        if (item.clearedScreen === true && input.toLowerCase() === "/clean") input = "/clear";
        let result = executeCommand(input, item.language);
        if (result.kind === "empty") continue;
        // Only restore a cleared screen when its original submission recorded it.
        if (result.kind === "clear" && item.clearedScreen !== true)
          result = unknownCommand(item.language);
        history = appendCommand(history, input, item.language, result);
      }
    }
  } catch {
    // The journal also works in memory when browser storage is unavailable.
  }
  return history;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTerminalHistory() {
  return useSyncExternalStore(subscribe, readHistory, () => empty);
}

export function saveCommand(input: string, language: Language, result: SubmittedResult) {
  history = appendCommand(readHistory(), input, language, result);
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.commands));
    sessionStorage.removeItem(PREVIOUS_STORAGE_KEY);
  } catch {
    // Retain the current page's in-memory history.
  }
  for (const listener of listeners) listener();
}
