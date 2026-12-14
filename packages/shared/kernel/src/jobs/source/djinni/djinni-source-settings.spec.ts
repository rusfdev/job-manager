import { describe, expect, it } from "vitest";
import type { Keyword } from "../keyword.js";
import {
  DjinniSourceSettingsSchema,
  type DjinniSourceSettings,
  type DjinniSourceSettingsInput,
} from "./djinni-source-settings.js";

const input: DjinniSourceSettingsInput = {
  keywords: ["kotlin", "go", "Go", "javascript", "go"],
  excludeKeywords: ["php", "assembly", "php"],
};

const output: DjinniSourceSettings = {
  keywords: ["Go", "go", "javascript", "kotlin"] as Keyword[],
  excludeKeywords: ["assembly", "php"] as Keyword[],
};

describe("DjinniSourceSettings", () => {
  it("parses settings into the canonical form", () => {
    expect(DjinniSourceSettingsSchema.parse(input)).toEqual(output);
  });

  it("parses its own output to the same value", () => {
    const first = DjinniSourceSettingsSchema.parse(input);
    const second = DjinniSourceSettingsSchema.parse(first);
    expect(second).toEqual(first);
  });
});
