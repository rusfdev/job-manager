import { describe, expect, it } from "vitest";
import type { Keyword } from "../keyword.js";
import {
  TelegramSourceSettings,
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
    expect(TelegramSourceSettings.parse(input)).toEqual(output);
  });

  it("parses its own output to the same value", () => {
    const first = TelegramSourceSettings.parse(input);
    const second = TelegramSourceSettings.parse(first);
    expect(second).toEqual(first);
  });
});
