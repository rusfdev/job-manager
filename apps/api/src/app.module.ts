import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { BullModule } from "@nestjs/bullmq";
import { ConfigModule } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { HttpClientModule } from "@nestjs/http-client";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { LoggerModule } from "@job-manager/common";
import { AuthApiModule } from "@job-manager/auth/api";
import { UserApiModule } from "@job-manager/user/api";
import { FeedApiModule } from "@job-manager/feed/api";
import { VacancyApiModule } from "@job-manager/vacancy/api";
import { appConfig } from "./config/app.config.js";
import { drizzleConfig } from "./config/drizzle.config.js";
import { httpClientConfig } from "./config/http-client.config.js";
import { loggerConfig } from "./config/logger.config.js";
import { orpcModule } from "./config/orpc.config.js";
import { redisConfig } from "./config/redis.config.js";
import { throttlerConfig } from "./config/throttler.config.js";
import { CatchAllFilter } from "./filters/catch-all.filter.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      cache: true,
      envFilePath: "../../.env",
      load: [appConfig],
    }),
    LoggerModule.forRootAsync(loggerConfig.asProvider()),
    DrizzleModule.forRootAsync(drizzleConfig.asProvider()),
    ThrottlerModule.forRootAsync(throttlerConfig.asProvider()),
    HttpClientModule.forRootAsync(httpClientConfig.asProvider()),
    BullModule.forRootAsync(redisConfig.asProvider()),
    orpcModule,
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
