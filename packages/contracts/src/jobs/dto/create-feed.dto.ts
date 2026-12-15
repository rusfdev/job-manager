import { z } from "zod";
import { SOURCE_SETTINGS_BY_KEY } from "../source/source-settings.js";

export const CreateFeedDto = z
  .discriminatedUnion("sourceKey", [
    z.object({
      sourceKey: z.literal("djinni"),
      settings: SOURCE_SETTINGS_BY_KEY.djinni,
    }),
    z.object({
      sourceKey: z.literal("telegram"),
      settings: SOURCE_SETTINGS_BY_KEY.telegram,
    }),
  ])
  .meta({
    id: "CreateFeedDto",
  });

export type CreateFeedDto = z.infer<typeof CreateFeedDto>;
