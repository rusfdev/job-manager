import type { BullRootModuleOptions } from "@nestjs/bullmq";
import { registerAs } from "@nestjs/config";
import { z } from "zod";

const RedisEnv = z.object({
  REDIS_URL: z.url(),
});

export const redisConfig = registerAs<BullRootModuleOptions>("redis", () => {
  const env = RedisEnv.parse(process.env);

  return {
    connection: {
      url: env.REDIS_URL,
      maxRetriesPerRequest: null,
    },
  };
});
