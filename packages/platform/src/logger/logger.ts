import { ConsoleLogger, Inject, Injectable, Scope } from "@nestjs/common";
import { INQUIRER } from "@nestjs/core";
import type { Logger as LoggerPort } from "@job-manager/common";
import type { LoggerModuleOptions } from "./logger.interfaces.js";
import { MODULE_OPTIONS_TOKEN } from "./logger.module-definition.js";

@Injectable({ scope: Scope.TRANSIENT })
export class Logger extends ConsoleLogger implements LoggerPort {
  constructor(
    @Inject(INQUIRER) parentClass: object | undefined,
    @Inject(MODULE_OPTIONS_TOKEN) options: LoggerModuleOptions,
  ) {
    const context =
      parentClass && !(parentClass instanceof Logger) ? parentClass.constructor.name : undefined;

    super({
      ...(context ? { context } : {}),
      ...(options.logLevels ? { logLevels: options.logLevels } : {}),
      ...(options.prefix ? { prefix: options.prefix } : {}),
      redact: ["password", "token", "authorization", "cookie"],
    });
  }
}
