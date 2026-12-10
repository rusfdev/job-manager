import { describe, expect, it } from "vitest";
import type { Keyword } from "../keyword.js";
import type { RssSourceSettingsInput } from "./rss-source-settings.js";
import { RssSourceSettings } from "./rss-source-settings.js";

const input: RssSourceSettingsInput = {
  keywords: ["kotlin", "go", "Go", "javascript", "go"],
  excludeKeywords: ["php", "assembly", "php"],
};

const output: RssSourceSettings = {
  keywords: ["Go", "go", "javascript", "kotlin"] as Keyword[],
  excludeKeywords: ["assembly", "php"] as Keyword[],
};

describe("RssSourceSettings", () => {
  it("parses settings into the canonical form", () => {
    expect(RssSourceSettings.parse(input)).toEqual(output);
  });

  it("parses its own output to the same value", () => {
    const first = RssSourceSettings.parse(input);
    const second = RssSourceSettings.parse(first);
    expect(second).toEqual(first);
  });
});
