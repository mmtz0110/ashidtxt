import { describe, expect, it } from "vitest";
import {
  getExcerpt,
  getReadingTimeMinutes,
  formatRelativeTime,
  slugify,
} from "../src/lib/posts";

describe("post text helpers", () => {
  it("creates a URL-safe slug from a title", () => {
    expect(slugify("  Catatan Pagi & Kopi!  ")).toBe("catatan-pagi-kopi");
  });

  it("keeps readable Markdown text and removes formatting from excerpts", () => {
    expect(
      getExcerpt(
        "# Catatan Pagi\n\nA [useful guide](https://example.com) with **clear** ideas.",
      ),
    ).toBe("Catatan Pagi A useful guide with clear ideas.");
  });

  it("limits an excerpt without splitting a word", () => {
    expect(getExcerpt("alpha beta gamma", 10)).toBe("alpha beta");
  });

  it("estimates at least one minute and scales with word count", () => {
    expect(getReadingTimeMinutes("just a few words")).toBe(1);
    expect(getReadingTimeMinutes(Array(201).fill("word").join(" "))).toBe(2);
  });

  it("formats recent timestamps in Indonesian", () => {
    const now = new Date("2026-12-16T12:00:00Z").getTime();
    expect(formatRelativeTime("2026-12-16T11:48:00Z", now)).toBe("12 mnt lalu");
    expect(formatRelativeTime("2026-12-16T08:00:00Z", now)).toBe("4j");
  });
});