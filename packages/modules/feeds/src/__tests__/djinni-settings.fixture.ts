import type { z } from "zod";
import { DjinniSettings, RawDjinniSettings } from "@job-manager/contracts/feeds";

export function createRawDjinniSettings(
  overrides: Partial<z.input<typeof RawDjinniSettings>> = {},
): RawDjinniSettings {
  return RawDjinniSettings.parse({
    keywords: ["go", "rust"],
    excludeKeywords: ["foo"],
    ...overrides,
  } satisfies z.input<typeof RawDjinniSettings>);
}

export function createDjinniSettings(
  overrides: Partial<z.input<typeof DjinniSettings>> = {},
): DjinniSettings {
  return DjinniSettings.parse({
    keywords: ["go", "rust"],
    excludeKeywords: ["foo"],
    ...overrides,
  } satisfies z.input<typeof DjinniSettings>);
}
