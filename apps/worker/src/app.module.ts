import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigModule } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { HttpClientModule } from "@nestjs/http-client";
import { LoggerModule } from "@job-manager/common";
import { FeedWorkerModule } from "@job-manager/feed/worker";
import { drizzleConfig } from "./config/drizzle.config.js";
import { httpClientConfig } from "./config/http-client.config.js";
import { loggerConfig } from "./config/logger.config.js";
import { redisConfig } from "./config/redis.config.js";

@Module({
  imports: [
    ConfigModule.forRoot({ cache: true, envFilePath: "../../.env" }),
    LoggerModule.forRootAsync(loggerConfig.asProvider()),
    DrizzleModule.forRootAsync(drizzleConfig.asProvider()),
    HttpClientModule.forRootAsync(httpClientConfig.asProvider()),
    BullModule.forRootAsync(redisConfig.asProvider()),
    FeedWorkerModule,
  ],
})
export class AppModule {}
