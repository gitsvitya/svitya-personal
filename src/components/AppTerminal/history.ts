import { useSyncExternalStore } from "react";
import type { Language } from "../../types/domain";
import { executeCommand, type CommandResult } from "./commands";

type Reply = Exclude<CommandResult, { kind: "empty" | "clear" }>;
export type HistoryEntry = { id: number; input: string; language: Language; result: Reply };
export const MAX_INPUT = 256;
const LIMIT = 50;
const STORAGE_KEY = "svitya:terminal:history:v1";
const empty: HistoryEntry[] = [];
let history: HistoryEntry[] | undefined;
const listeners = new Set<() => void>();

function readHistory(): HistoryEntry[] {
  if (history) return history;
  history = [];
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    if (Array.isArray(saved)) {
      for (const item of saved.slice(-LIMIT)) {
        if (!item || typeof item.input !== "string" || item.input.length > MAX_INPUT) continue;
        if (item.language !== "ru" && item.language !== "en") continue;
        const result = executeCommand(item.input, item.language);
        if (result.kind === "empty" || result.kind === "clear") continue;
        history.push({ id: history.length, input: item.input, language: item.language, result });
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

export function saveCommand(
  input: string,
  language: Language,
  result: Exclude<CommandResult, { kind: "empty" }>
) {
  const current = readHistory();
  if (result.kind === "clear") {
    history = [];
  } else {
    const id = (current.at(-1)?.id ?? -1) + 1;
    history = [...current, { id, input, language, result }].slice(-LIMIT);
  }
  try {
    if (history.length) {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(history.map(({ input, language }) => ({ input, language })))
      );
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Retain the current page's in-memory history.
  }
  for (const listener of listeners) listener();
}
