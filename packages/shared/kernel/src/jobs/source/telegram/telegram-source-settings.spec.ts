import { describe, expect, it } from "vitest";
import type { Keyword } from "../keyword.js";
import {
  TelegramSourceSettingsSchema,
  type TelegramSourceSettings,
  type TelegramSourceSettingsInput,
} from "./telegram-source-settings.js";

const input: TelegramSourceSettingsInput = {
  keywords: ["kotlin", "go", "Go", "javascript", "go"],
};

const output: TelegramSourceSettings = {
  keywords: ["Go", "go", "javascript", "kotlin"] as Keyword[],
};

describe("TelegramSourceSettings", () => {
  it("parses settings into the canonical form", () => {
    expect(TelegramSourceSettingsSchema.parse(input)).toEqual(output);
  });

  it("parses its own output to the same value", () => {
    const first = TelegramSourceSettingsSchema.parse(input);
    const second = TelegramSourceSettingsSchema.parse(first);
    expect(second).toEqual(first);
  });
});
