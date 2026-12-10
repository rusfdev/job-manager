import { describe, expect, it } from "vitest";
import type { Keyword } from "../keyword.js";
import {
  WebsiteSourceSettings,
  type WebsiteSourceSettingsInput,
} from "./website-source-settings.js";

const input: WebsiteSourceSettingsInput = {
  keywords: ["kotlin", "go", "Go", "javascript", "go"],
};

const output: WebsiteSourceSettings = {
  keywords: ["Go", "go", "javascript", "kotlin"] as Keyword[],
};

describe("WebsiteSourceSettings", () => {
  it("parses settings into the canonical form", () => {
    expect(WebsiteSourceSettings.parse(input)).toEqual(output);
  });

  it("parses its own output to the same value", () => {
    const first = WebsiteSourceSettings.parse(input);
    const second = WebsiteSourceSettings.parse(first);
    expect(second).toEqual(first);
  });
});
