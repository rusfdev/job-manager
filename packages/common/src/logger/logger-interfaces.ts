import type { LogLevel } from "@nestjs/common";

export interface LoggerModuleOptions {
  logLevels?: LogLevel[] | undefined;
  prefix?: string | undefined;
}
