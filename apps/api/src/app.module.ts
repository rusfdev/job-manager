import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { BullModule } from "@nestjs/bullmq";
import { DrizzleModule } from "@nestjs/drizzle";
import { HttpClientModule } from "@nestjs/http-client";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { SmartCoercionHandlerPlugin } from "@orpc/json-schema";
import { ORPCModule } from "@orpc/nest";
import { onError, toORPCError } from "@orpc/server";
import { RequestLimitHandlerPlugin } from "@orpc/server/plugins";
import { ZodToJsonSchemaConverter } from "@orpc/zod";
import { Logger, LoggerModule } from "@job-manager/common";
import { createDatabase } from "@job-manager/database";
import { AuthApiModule } from "@job-manager/auth/api";
import { UserApiModule } from "@job-manager/user/api";
import { FeedApiModule } from "@job-manager/feed/api";
import { VacancyApiModule } from "@job-manager/vacancy/api";
import { env } from "./env.js";
import { CatchAllFilter } from "./filters/catch-all.filter.js";

const MAX_BODY_SIZE = 100 * 1024;

@Module({
  imports: [
    LoggerModule.forRoot({
      prefix: "API",
      logLevels: env.LOG_LEVELS,
    }),
    DrizzleModule.forRoot({
      db: createDatabase({ url: env.DATABASE_URL }),
      autoCloseConnection: true,
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: env.THROTTLER_TTL_MS, limit: env.THROTTLER_LIMIT }],
    }),
    HttpClientModule.forRoot({
      timeout: 10_000,
      headers: { "User-Agent": "job-manager/1.0" },
    }),
    BullModule.forRoot({
      connection: {
        url: env.REDIS_URL,
        enableOfflineQueue: false,
      },
    }),
    ORPCModule.forRootAsync({
      inject: [Logger],
      useFactory: (logger: Logger) => ({
        plugins: [
          new RequestLimitHandlerPlugin({ maxBodySize: MAX_BODY_SIZE }),
          new SmartCoercionHandlerPlugin({ converters: [new ZodToJsonSchemaConverter()] }),
        ],
        interceptors: [
          onError((error) => {
            if (toORPCError(error).code === "INTERNAL_SERVER_ERROR") logger.error(error);
          }),
        ],
      }),
    }),
    AuthApiModule,
    UserApiModule,
    FeedApiModule,
    VacancyApiModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: CatchAllFilter },
  ],
})
export class AppModule {}
