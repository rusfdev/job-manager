import { registerAs } from "@nestjs/config";
import { z } from "zod";
import type { FeedsWorkerModuleOptions } from "@job-manager/feeds/worker";

const FeedsEnv = z.object({
  FEEDS_WORKER_CONCURRENCY: z.coerce.number().positive().int(),
  FEEDS_COLLECT_TIMEOUT_MS: z.coerce.number().positive().int(),
});

export const feedsConfig = registerAs<FeedsWorkerModuleOptions>("feeds", () => {
  const env = FeedsEnv.parse(process.env);

  return {
    concurrency: env.FEEDS_WORKER_CONCURRENCY,
    collectTimeoutMs: env.FEEDS_COLLECT_TIMEOUT_MS,
  };
});
