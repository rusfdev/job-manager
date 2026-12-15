import { ConfigurableModuleBuilder } from "@nestjs/common";

export interface FeedsWorkerModuleOptions {
  concurrency: number;
  collectTimeoutMs: number;
}

export const {
  ConfigurableModuleClass: FeedsWorkerConfigurableModule,
  MODULE_OPTIONS_TOKEN: FEEDS_WORKER_OPTIONS,
} = new ConfigurableModuleBuilder<FeedsWorkerModuleOptions>().setClassMethodName("forRoot").build();
