import { LOG_LEVELS } from "@nestjs/common";
import { z } from "zod";

export const env = z
  .object({
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    LOG_LEVELS: z
      .string()
      .transform((value) => value.split(",").map((level) => level.trim()))
      .pipe(z.array(z.enum(LOG_LEVELS)))
      .optional(),
  })
  .parse(process.env);
