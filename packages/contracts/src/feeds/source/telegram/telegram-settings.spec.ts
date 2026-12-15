import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { TelegramSettings } from "./telegram-settings.js";

const FROM = {
  keywords: ["kotlin", "go", "Go", "javascript", "go"],
} satisfies z.input<typeof TelegramSettings>;

const TO = {
  keywords: ["Go", "go", "javascript", "kotlin"],
} satisfies z.input<typeof TelegramSettings>;

describe("TelegramSettings", () => {
  it("parses raw settings into the canonical form", () => {
    expect(TelegramSettings.parse(FROM)).toEqual(TO);
  });

  it("parses the canonical form to itself", () => {
    expect(TelegramSettings.parse(TO)).toEqual(TO);
  });
});
