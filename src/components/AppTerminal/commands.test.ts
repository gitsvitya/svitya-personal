import { describe, expect, it } from "vitest";
import type { Language } from "../../types/domain";
import { executeCommand } from "./commands";

describe("terminal commands", () => {
  it.each(["ru", "en"] as const)("documents each registered command in %s", (language) => {
    const result = executeCommand("/help", language);
    expect(result.kind).toBe("help");
    if (result.kind !== "help") return;
    expect(result.entries.map(({ name }) => name)).toEqual([
      "/help",
      "/cv",
      "/experemental_theme_rusmodern",
      "/clear",
    ]);
    for (const entry of result.entries) {
      expect(executeCommand(`/help ${entry.name}`, language)).toEqual({
        kind: "help",
        entries: [entry],
      });
      for (const example of entry.examples) {
        expect(executeCommand(example, language).kind).not.toBe("error");
      }
    }
    expect(executeCommand("  /HELP  CV  ", language)).toEqual(
      executeCommand("/help /cv", language)
    );
  });

  it("enables Russian Art Nouveau or resets to the system theme", () => {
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
    for (const input of ["clear", "/unknown", "/help unknown"]) {
      expect(executeCommand(input, "ru")).toMatchObject({
        kind: "error",
        text: expect.stringContaining("/help"),
      });
    }
  });
});
