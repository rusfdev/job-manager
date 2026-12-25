import { LOG_LEVELS } from "@nestjs/common";
import { z } from "zod";

export const env = z
  .object({
    API_PORT: z.coerce.number().int().positive(),
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    LOG_LEVELS: z
      .string()
      .transform((value) => value.split(",").map((level) => level.trim()))
      .pipe(z.array(z.enum(LOG_LEVELS)))
      .optional(),
    THROTTLER_TTL_MS: z.coerce.number().int().positive(),
    THROTTLER_LIMIT: z.coerce.number().int().positive(),
  })
  .parse(process.env);
