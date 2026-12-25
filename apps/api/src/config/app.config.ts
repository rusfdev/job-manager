import { registerAs, type ConfigType } from "@nestjs/config";
import { z } from "zod";

const AppEnv = z.object({
  API_PORT: z.coerce.number().positive().int(),
});

export const appConfig = registerAs("app", () => {
  const env = AppEnv.parse(process.env);

  return {
    port: env.API_PORT,
  };
});

export type AppConfig = ConfigType<typeof appConfig>;
