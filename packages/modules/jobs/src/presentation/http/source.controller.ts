import { Controller, Get } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import type { Principal } from "@job-manager/kernel";
import type { SourceDto } from "@job-manager/contracts";
import { SourceRegistry } from "../../application/source.registry.js";

@Controller("sources")
export class SourceController {
  constructor(private readonly sourceRegistry: SourceRegistry) {}

  @Get()
  list(@CurrentUser() _principal: Principal): SourceDto[] {
    return this.sourceRegistry.list().map(({ key, name }) => ({ key, name }));
  }
}
