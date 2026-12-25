import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { DrizzleModule } from "@nestjs/drizzle";
import { HttpClientModule } from "@nestjs/http-client";
import { LoggerModule } from "@job-manager/common";
import { createDatabase } from "@job-manager/database";
import { FeedWorkerModule } from "@job-manager/feed/worker";
import { env } from "./env.js";

@Module({
  imports: [
    LoggerModule.forRoot({
      prefix: "Worker",
      logLevels: env.LOG_LEVELS,
    }),
    DrizzleModule.forRoot({
      db: createDatabase({ url: env.DATABASE_URL }),
      autoCloseConnection: true,
    }),
    HttpClientModule.forRoot({
      timeout: 10_000,
      headers: { "User-Agent": "job-manager/1.0" },
    }),
    BullModule.forRoot({
      connection: {
        url: env.REDIS_URL,
        maxRetriesPerRequest: null,
      },
    }),
    FeedWorkerModule,
  ],
})
export class AppModule {}
