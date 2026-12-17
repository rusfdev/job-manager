import { ConfigurableModuleBuilder } from "@nestjs/common";

export interface FeedsWorkerModuleOptions {
  concurrency: number;
  collectTimeoutMs: number;
}

export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<FeedsWorkerModuleOptions>().setClassMethodName("forRoot").build();
