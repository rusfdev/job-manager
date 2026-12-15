import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { DjinniSettings } from "./djinni-settings.js";

const CASES = [
  {
    from: {
      keywords: ["kotlin", "go", "Go", "javascript", "go"],
      excludeKeywords: ["php", "assembly", "php"],
    },
    to: {
      keywords: ["Go", "go", "javascript", "kotlin"],
      excludeKeywords: ["assembly", "php"],
    },
  },
  {
    from: {
      keywords: ["go"],
    },
    to: {
      keywords: ["go"],
      excludeKeywords: [],
    },
  },
] satisfies {
  from: z.input<typeof DjinniSettings>;
  to: z.input<typeof DjinniSettings>;
}[];

describe("DjinniSettings", () => {
  it.each(CASES)("parses raw settings %# into the canonical form", ({ from, to }) => {
    expect(DjinniSettings.parse(from)).toEqual(to);
  });

  it.each(CASES)("parses the canonical form %# to itself", ({ to }) => {
    expect(DjinniSettings.parse(to)).toEqual(to);
  });
});
