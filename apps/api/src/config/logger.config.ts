import { LOG_LEVELS } from "@nestjs/common";
import { registerAs } from "@nestjs/config";
import { z } from "zod";
import type { LoggerModuleOptions } from "@job-manager/platform";

const loggerEnvSchema = z.object({
  LOG_LEVELS: z
    .string()
    .transform((value) => value.split(",").map((level) => level.trim()))
    .pipe(z.array(z.enum(LOG_LEVELS)))
    .optional(),
});

export const loggerConfig = registerAs<LoggerModuleOptions>("logger", () => {
  const env = loggerEnvSchema.parse(process.env);

  return {
    prefix: "API",
    ...(env.LOG_LEVELS ? { logLevels: env.LOG_LEVELS } : {}),
  };
});
