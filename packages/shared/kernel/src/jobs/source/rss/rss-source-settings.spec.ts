import { describe, expect, it } from "vitest";
import type { Keyword } from "../keyword.js";
import {
  RssSourceSettingsSchema,
  type RssSourceSettings,
  type RssSourceSettingsInput,
} from "./rss-source-settings.js";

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
    expect(RssSourceSettingsSchema.parse(input)).toEqual(output);
  });

  it("parses its own output to the same value", () => {
    const first = RssSourceSettingsSchema.parse(input);
    const second = RssSourceSettingsSchema.parse(first);
    expect(second).toEqual(first);
  });
});
