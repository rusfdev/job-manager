import { Controller, Get } from "@nestjs/common";
import type { SourceDto } from "@job-manager/contracts";
import { SourceRegistry } from "../../application/source.registry.js";

@Controller("sources")
export class SourceController {
  constructor(private readonly sourceRegistry: SourceRegistry) {}

  @Get()
  list(): SourceDto[] {
    return this.sourceRegistry.list().map(({ key, name }) => ({ key, name }));
  }
}
