import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { TelegramSettings } from "./telegram-settings.js";

const FROM = {
  foo: "foo",
  bar: "bar",
} satisfies z.input<typeof TelegramSettings>;

const TO = {
  foo: "foo",
  bar: "bar",
} satisfies z.input<typeof TelegramSettings>;

describe("TelegramSettings", () => {
  it("parses raw settings into the canonical form", () => {
    expect(TelegramSettings.parse(FROM)).toEqual(TO);
  });

  it("parses the canonical form to itself", () => {
    expect(TelegramSettings.parse(TO)).toEqual(TO);
  });
});
