import { NestFactory } from "@nestjs/core";
import { Logger } from "@job-manager/common";
import { AppModule } from "./app.module.js";
import { env } from "./env.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = await app.resolve(Logger);

  app.useLogger(logger);
  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
}

await bootstrap();
