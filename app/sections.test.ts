import { describe, expect, it } from "vitest";
import { resolveLanguageFromHeader } from "./sections";

describe("language negotiation", () => {
  it("respects quality values and regional language tags", () => {
    expect(resolveLanguageFromHeader("en-US;q=0.6, ru-RU;q=0.9")).toBe("ru");
    expect(resolveLanguageFromHeader("en-GB")).toBe("en");
  });

  it("only applies a wildcard to languages without an explicit preference", () => {
    expect(resolveLanguageFromHeader("*;q=1, en;q=0")).toBe("ru");
    expect(resolveLanguageFromHeader("ru;q=0.1, *;q=0.9")).toBe("en");
    expect(resolveLanguageFromHeader("ru-RU, *;q=0")).toBe("ru");
    expect(resolveLanguageFromHeader("*")).toBe("en");
  });

  it("respects the order of equally weighted explicit preferences", () => {
    expect(resolveLanguageFromHeader("ru, en")).toBe("ru");
    expect(resolveLanguageFromHeader("en, ru")).toBe("en");
    expect(resolveLanguageFromHeader("*, ru")).toBe("ru");
  });

  it("prefers an exact range to a regional fallback for the available language", () => {
    expect(resolveLanguageFromHeader("en-US, en;q=0, ru;q=0.5")).toBe("ru");
    expect(resolveLanguageFromHeader("en-GB;q=0, en, ru;q=0.5")).toBe("en");
  });

  it("honors exclusions when falling back to an unlisted language", () => {
    expect(resolveLanguageFromHeader("fr, en;q=0")).toBe("ru");
    expect(resolveLanguageFromHeader("*;q=0")).toBe("en");
  });

  it("falls back when supported languages are absent", () => {
    expect(resolveLanguageFromHeader("de-DE, fr;q=0.8")).toBe("en");
    expect(resolveLanguageFromHeader()).toBe("en");
  });
});
