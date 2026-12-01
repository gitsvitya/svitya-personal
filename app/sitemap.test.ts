import { expect, it, vi } from "vitest";
import sitemap from "./sitemap";

it("keeps sitemap entries stable when unchanged content is rebuilt later", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const firstBuild = sitemap();
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"));
    expect(sitemap()).toEqual(firstBuild);
  } finally {
    vi.useRealTimers();
  }
});
