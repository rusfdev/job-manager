import { NestFactory } from "@nestjs/core";
import { Logger } from "@job-manager/platform";
import { AppModule } from "./app.module.js";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  const logger = await app.resolve(Logger);

  app.useLogger(logger);
  app.enableShutdownHooks();
}

await bootstrap();
