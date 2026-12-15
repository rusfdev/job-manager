import type { z } from "zod";
import { TelegramSettings } from "@job-manager/contracts/feeds";

export function createTelegramSettings(
  overrides: Partial<z.input<typeof TelegramSettings>> = {},
): TelegramSettings {
  return TelegramSettings.parse({
    keywords: ["go", "rust"],
    ...overrides,
  } satisfies z.input<typeof TelegramSettings>);
}
