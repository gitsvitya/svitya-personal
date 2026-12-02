import { describe, expect, it } from "vitest";
import type { Language } from "../../types/domain";
import { completeCommand, executeCommand } from "./commands";

describe("terminal commands", () => {
  it.each(["ru", "en"] as const)("documents each registered command in %s", (language) => {
    const result = executeCommand("/help", language);
    expect(result.kind).toBe("help");
    if (result.kind !== "help") return;
    expect(result.entries.map(({ name }) => name)).toEqual([
      "/help",
      "/cv",
      "/set_theme",
      "/clear",
    ]);
    for (const entry of result.entries) {
      expect(executeCommand(`/help ${entry.name}`, language)).toEqual({
        kind: "help",
        entries: [entry],
      });
      for (const example of entry.examples) {
        expect(example).toMatch(/^\//);
        expect(executeCommand(example, language).kind).not.toBe("error");
      }
    }
    expect(result.entries.find(({ name }) => name === "/clear")?.description).toContain("/clean");
    expect(executeCommand("  /HELP  CV  ", language)).toEqual(
      executeCommand("/help /cv", language)
    );
  });

  it.each(["ru", "en"] as const)("shows all four numbered theme choices in %s help", (language) => {
    const result = executeCommand("/help", language);
    if (result.kind !== "help") throw new Error("Expected the command list");
    const entry = result.entries.find(({ name }) => name === "/set_theme");
    expect(entry?.options).toEqual(
      language === "ru"
        ? [
            "0 — Системная тема",
            "1 — Светлая тема",
            "2 — Тёмная тема",
            "3 — Русский модерн (экспериментальная)",
          ]
        : [
            "0 — System theme",
            "1 — Light theme",
            "2 — Dark theme",
            "3 — Russian Art Nouveau (experimental)",
          ]
    );
    expect(executeCommand("/help /set_theme", language)).toEqual({
      kind: "help",
      entries: [entry],
    });
  });

  it.each([
    [0, "system"],
    [1, "light"],
    [2, "dark"],
    [3, "rusmodern"],
  ])("uses theme %i for %s", (value, preference) => {
    expect(executeCommand(`/set_theme ${value}`, "ru")).toEqual({ kind: "theme", preference });
  });

  it.each(["", "4", "-1", "01", "1.5", "2 3", "light"])(
    "rejects unsupported theme argument %j",
    (value) => {
      expect(executeCommand(`/set_theme ${value}`, "en")).toEqual({
        kind: "error",
        text: "Usage: /set_theme <0|1|2|3>",
      });
    }
  );

  it("keeps earlier Russian Art Nouveau commands working with their original values", () => {
    const command = "/experemental_theme_rusmodern";
    expect(executeCommand(`${command} 1`, "ru")).toEqual({
      kind: "theme",
      preference: "rusmodern",
    });
    expect(executeCommand(`${command} 0`, "en")).toEqual({ kind: "theme", preference: "system" });
    for (const args of ["", "2", "true", "1 0"]) {
      expect(executeCommand(`${command} ${args}`, "ru")).toEqual({
        kind: "error",
        text: `Формат команды: ${command} <1|0>`,
      });
    }
  });

  it.each([
    ["/cv", "ru", "/cv/ru/CV_Строков_Виктор.pdf"],
    ["/cv", "en", "/cv/en/CV_Strokov_Victor.pdf"],
    ["/cv en", "ru", "/cv/en/CV_Strokov_Victor.pdf"],
    ["/cv docx", "ru", "/cv/ru/CV_Строков_Виктор.docx"],
    [" /CV   EN  DOCX ", "ru", "/cv/en/CV_Strokov_Victor.docx"],
  ] satisfies [string, Language, string][])("resolves %s on %s", (input, language, href) => {
    expect(executeCommand(input, language)).toMatchObject({
      kind: "download",
      href,
      filename: expect.stringContaining("Резюме"),
    });
  });

  it.each(["/clear now", "/help cv en", "/cv docx en", "/cv de", "/cv ru exe", "/cv ru pdf x"])(
    "returns syntax help for invalid arguments in %s",
    (input) => {
      expect(executeCommand(input, "en")).toMatchObject({
        kind: "error",
        text: expect.stringContaining(`Usage: ${input.split(" ")[0]}`),
      });
    }
  );

  it("only clears on explicit request and reports unknown commands", () => {
    expect(executeCommand("  ", "ru")).toEqual({ kind: "empty" });
    expect(executeCommand("/CLEAR", "ru")).toEqual({ kind: "clear" });
    expect(executeCommand("/clean", "ru")).toEqual({ kind: "clear" });
    expect(executeCommand("/clean now", "en").kind).toBe("error");
    expect(executeCommand("/help /clean", "ru")).toEqual(executeCommand("/help /clear", "ru"));
    for (const input of ["clear", "clean", "set_theme 3", "/unknown", "/help unknown"]) {
      expect(executeCommand(input, "ru")).toMatchObject({
        kind: "error",
        text: expect.stringContaining("/help"),
      });
    }
  });
});

describe("terminal command completion", () => {
  it.each([
    ["/SET_T", "/set_theme"],
    [" /he", " /help"],
  ])("completes %j to %j", (prefix, expected) => {
    expect(completeCommand(prefix)).toBe(expected);
  });

  it.each([
    "",
    "/",
    "/c",
    "/cl",
    "/clea",
    "set_t",
    "/set_theme",
    "/unknown",
    "set_theme",
    "SET_THEME",
    "set_theme ",
    "set_theme 2",
    "/cv en",
    "/expe",
  ])("leaves %j unchanged", (prefix) => {
    expect(completeCommand(prefix)).toBeNull();
  });
});
